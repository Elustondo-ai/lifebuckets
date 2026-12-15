"""Each user's linked tracker spreadsheet: ownership, reading, one-cell writes, and the daily cycle with Close day."""
import asyncio
import contextlib
import contextvars
import copy
import dataclasses
import logging
import random
import re
import time
from collections import deque
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import NamedTuple
from urllib.parse import quote

from server.gwi import GOOGLE_STATUS, RATE_LIMIT_REASONS, GoogleError, error_reason
from server.membership import CURRENT_MEMBER

LOG = logging.getLogger("lifebuckets.tracker")
LINK_PATTERN = re.compile(r"https://docs\.google\.com/spreadsheets/d/([A-Za-z0-9_-]{20,100})(/.*)?")
DAY_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}")
TIME_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z")
SHEET_MIME = "application/vnd.google-apps.spreadsheet"
DAILY, LIFEBUCKETS, HISTORY = "Daily", "LifeBuckets", "History"
# The read takes LifeBuckets rows 1 to 1012; a transition writes only the block of rows 1 to 13 (UI model page 03).
# SPRINT-012: the read covers columns C and D too, where an item's outcome and the square before it are kept (D5).
DAILY_RANGE, LIFEBUCKETS_RANGE, HISTORY_RANGE = "Daily!A1:M1000", "LifeBuckets!A1:D1012", "History!A1:T2"
BLOCK_RANGE = "LifeBuckets!A1:B13"
DAILY_HEADER = {0: "Item ID", 1: "Category", 2: "Bucket", 3: "Sub-bucket", 4: "Status", 5: "Action Status - Day", 8: "Current Focus"}
OPEN_DAY_HEADING = "Open day"
# UI model page 03 in v2.1: thirteen label-and-value rows, seven for the cycle, five for the check-in and the
# Reflections heading, then one row per reflection from row 14 to row 1012.
CYCLE_LABELS = (OPEN_DAY_HEADING, "Phase", "Revision", "Changed at", "Opened at", "Last closed day", "Closed at",
                "Energy", "Mood", "Stress", "Motivation", "Note", "Reflections")
BLOCK_ROWS = len(CYCLE_LABELS)
# Sprint 009's rows 8 to 10, still read on dev trackers until their next transition (05's page 22).
S009_LABELS = ("Energy", "Moods", "Note")
REFLECTION_FIRST, REFLECTION_LAST = 14, 1012
PHASES = ("feel", "plan", "do", "close")
NEXT_PHASE = {"feel": "plan", "plan": "do", "do": "close"}
MEASURES = ("energy", "mood", "stress", "motivation")
MEASURE_HIGH = 10
MOODS = ("Calm", "Happy", "Tired", "Anxious", "Sad", "Irritated")   # Sprint 009's labels, read only to migrate them
MAX_NOTE = 280
# The History tab's 20 columns: Day, Closed at, Daily's 13, then the check-in's five. Only these 14 headings are
# checked; the other six are copied from the user's own Daily row 1 when the header is written.
HISTORY_WIDTH = 20
HISTORY_FIXED = {0: "Day", 1: "Closed at", **{i + 2: name for i, name in DAILY_HEADER.items()},
                 15: "Energy", 16: "Mood", 17: "Stress", 18: "Motivation", 19: "Note"}
CHECK_IN_ITEM = "Check-in"
TRACKER_COLORS = {2: "blue", 1: "green", 0: "white", -1: "yellow", -2: "red"}
COLOR_NUMBERS = {color: number for number, color in TRACKER_COLORS.items()}
FIELD_COLUMNS = {"status": "E", "actionStatusDay": "F"}
# The batch route's fields (UI model page 07): the two marks by their Daily column index, and a reflection.
CHANGE_FIELDS = {"status": ("status", 4), "day": ("actionStatusDay", 5), "reflection": None, "outcome": None}
# D5 (UI model page 20): Not today is a white square with the outcome kept in column C of the item's LifeBuckets row,
# and the square it had before in column D. The API names the outcome "not today".
NOT_TODAY, NOT_TODAY_CELL = "not today", "Not today"
SCHEMA_VERSION = 2
MAX_CHANGES = 25
MAX_ROWS, MAX_CELL = 1000, 1000
LINKS_DATABASE = "lifebuckets-links"
SCOPES = ("https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive.metadata.readonly")
# RATE_LIMIT_REASONS, GOOGLE_STATUS, GoogleError and error_reason come from server.gwi, shared with the member's
# own Google calls, so one log line and one error type serve both.

# Page 23's answers, with page 27's not_linked and link_refused, which leave the address to the link screen's step 1.
# <shareWith> is replaced with the address users share their tracker with.
ERRORS = {
    "invalid_request": (400, "Something went wrong. Reload and try again."),
    "invalid_link": (400, "Paste the link of a Google Sheets spreadsheet."),
    "invalid_date": (400, "Your device's date looks wrong. Check its date and time."),
    "signed_out": (401, "Sign in again to use your tracker."),
    "email_unverified": (403, "Sign in with your Google account to use a tracker."),
    "not_linked": (409, "No tracker is linked to this account yet."),
    "link_ended": (409, "Your tracker is no longer shared with LifeBuckets, or has a new owner, so it was unlinked. Link it again."),
    "changed": (409, "Your tracker changed. The map now shows its current value."),
    "already_closed": (409, "That day is already closed."),
    "day_has_marks": (409, "This day already has marks or reflections. Close it instead."),
    "still_open": (409, "A planned lucket is still red or yellow. Resolve it, then close."),
    "reload_needed": (410, "LifeBuckets was updated. Reload to continue."),
    "link_refused": (422, "LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, shared as Editor with the address above."),
    "setup_needed": (422, "Your tracker needs a tab named Daily."),
    "tab_missing": (422, "Your tracker's LifeBuckets tab is missing. Paste its link again to restore it."),
    "layout_changed": (422, "Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab."),
    "bad_open_day": (422, "Your tracker's open day, cell B1 of the LifeBuckets tab, is not a date. Fix or clear it."),
    "bad_cycle": (422, "Your tracker's phase or revision, cells B2 and B3 of the LifeBuckets tab, cannot be read. Fix or clear them."),
    "history_layout": (422, "Your tracker's History tab already holds rows under other headings. Rename that tab, then close the day."),
    "invalid_rows": (422, "Some tracker rows cannot be placed: rows <rows>."),
    "too_large": (422, "Your Daily tab is too large for LifeBuckets."),
    "not_editor": (422, "LifeBuckets can only view your tracker. Share it as Editor with <shareWith>."),
    "rate_limited": (429, "Too many requests. Wait a minute and try again."),
    "google_unavailable": (502, "Google Sheets is unavailable right now. Try again."),
    "close_incomplete": (502, "Close day did not finish. Nothing changed, and the day is still open. Try again."),
    "unconfirmed": (502, "Google Sheets did not answer in time, so this change may not have been saved. Reload in a minute to check your tracker."),
    "not_configured": (503, "Your tracker is unavailable right now. Try again later."),
    # SPRINT-012 (UI model page 22).
    "grant_ended": (403, "Drive needs approval. Reconnect Google Drive to continue."),
    "outside_root": (403, "That file is outside your LifeBuckets folder."),
    "operation_not_allowed": (403, "LifeBuckets doesn't do that in your Drive."),
    "folder_needed": (409, "Choose a folder for LifeBuckets before closing the day."),
    "close_in_progress": (409, "Your day is being closed on another device."),
    "changed_during_close": (409, "Your tracker changed while closing, so nothing was reset. Review it and close again."),
    "copy_failed": (502, "Your day is still open. The copy couldn't be saved. Try again."),
    "tracker_too_new": (422, "This tracker was saved by a newer LifeBuckets. Reload the app."),
    "store_unavailable": (503, "Your tracker is unavailable right now. Try again later."),
}


class TrackerError(Exception):
    def __init__(self, code, rows=(), **extra):
        super().__init__(code)
        self.code, self.rows, self.extra = code, list(rows), extra

    def body(self, share_with):
        status, message = ERRORS[self.code]
        message = message.replace("<shareWith>", share_with).replace("<rows>", ", ".join(map(str, self.rows[:10])))
        return status, {"error": message, "code": self.code, "shareWith": share_with, **self.extra}


class StoreUnavailable(Exception):
    pass


class LinkConflict(Exception):
    pass


def unavailable(error):
    return TrackerError("google_unavailable") if isinstance(error, GoogleError) else error


# ---- Reading -------------------------------------------------------------------------------------------------

def blank(value):
    return value is None or (isinstance(value, str) and not value.strip())


def text(value):
    if value is None:
        return ""
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def color(value):
    """Page 25's color table: 2..-2 and blank are colors, anything else is unknown and read-only."""
    if blank(value):
        return "white"
    if isinstance(value, bool):
        return "unknown"
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    if isinstance(value, str) and re.fullmatch(r"-?\d", value.strip()):
        value = int(value.strip())
    return TRACKER_COLORS.get(value, "unknown") if isinstance(value, int) else "unknown"


def real_day(value):
    if not isinstance(value, str) or not DAY_PATTERN.fullmatch(value):
        return None
    try:
        return date.fromisoformat(value).isoformat()
    except ValueError:
        return None


def open_day(cell):
    """LifeBuckets B1: blank, YYYY-MM-DD text, or a date cell (a serial number with UNFORMATTED_VALUE)."""
    if blank(cell):
        return None
    if isinstance(cell, str):
        day = real_day(cell.strip())
        if day:
            return day
    elif isinstance(cell, (int, float)) and not isinstance(cell, bool) and 36526 <= cell < 73051:
        return (date(1899, 12, 30) + timedelta(days=int(cell))).isoformat()
    raise TrackerError("bad_open_day")


def parse_daily(values):
    """Turn Daily!A1:M1000 into rows in sheet order, or raise page 25's 422 answers."""
    if len(values) >= MAX_ROWS and any(not blank(v) for v in values[MAX_ROWS - 1]):
        raise TrackerError("too_large")
    if any(len(text(v)) > MAX_CELL for row in values for v in row):
        raise TrackerError("too_large")
    header = list(values[0]) if values else []
    header += [None] * (13 - len(header))
    if any(text(header[i]) != label for i, label in DAILY_HEADER.items()):
        raise TrackerError("layout_changed")
    rows, invalid, seen, paths = [], [], set(), {}
    for number, raw in enumerate(values[1:], start=2):
        cells = list(raw) + [None] * (13 - len(raw))
        if all(blank(v) for v in cells[:4]):
            continue
        item, category, bucket, sub = (text(v) for v in cells[:4])
        if not item or not category or (sub and not bucket) or item in seen:
            invalid.append(number)
            continue
        level = "category" if not bucket else "bucket" if not sub else "sub-bucket"
        path = (category, bucket, sub)
        if path in paths:
            invalid.append(number)
            continue
        seen.add(item)
        paths[path] = number
        rows.append({"itemId": item, "level": level, "category": category, "bucket": bucket, "subBucket": sub,
                     "name": sub or bucket or category, "status": color(cells[4]), "actionStatusDay": color(cells[5]),
                     "currentFocus": text(cells[8]), "_row": number})
    for row in rows:
        parent = None if row["level"] == "category" else (row["category"], "", "") if row["level"] == "bucket" \
            else (row["category"], row["bucket"], "")
        if parent and parent not in paths:
            invalid.append(row["_row"])
    if invalid:
        raise TrackerError("invalid_rows", sorted(invalid))
    return rows


def cell_at(values, row, column):
    return values[row][column] if row < len(values) and column < len(values[row]) else None


def whole_number(value):
    """A whole number from a cell (a number, or digits as text), or None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, str) and re.fullmatch(r"\d+", value.strip()):
        return int(value.strip())
    return value if isinstance(value, int) else None


def utc_time(value):
    return value.strip() if isinstance(value, str) and TIME_PATTERN.fullmatch(value.strip()) else None


def shown_day(value):
    """A day that is only shown (Last closed day): unreadable reads as unknown, never as an error."""
    try:
        return open_day(value)
    except TrackerError:
        return None


def measure_answer(value):
    """One of the check-in's four sliders, B8 to B11: a whole number from 0 to 10, or None when not set. Anything
    else reads as not set, never as an error, and is written back as read until a move replaces it."""
    number = whole_number(value)
    return number if number is not None and 0 <= number <= MEASURE_HIGH else None


def s009_energy(value):
    number = whole_number(value)
    return number if number is not None and 1 <= number <= 5 else None


def s009_moods(value):
    """Sprint 009's moods as stored: its fixed labels joined by ", ". Anything unreadable reads as no answer."""
    if blank(value) or not isinstance(value, str):
        return []
    chosen = [part.strip() for part in value.split(",")]
    if any(part not in MOODS for part in chosen) or len(set(chosen)) != len(chosen):
        return []
    return [mood for mood in MOODS if mood in chosen]


def carried_answers(energy, moods):
    """Sprint 009's energy and moods as words, kept before the note at the first v2.1 move (05's page 22)."""
    parts = []
    if s009_energy(energy) is not None:
        parts.append(f"Energy {s009_energy(energy)} of 5")
    if s009_moods(moods):
        parts.append(", ".join(s009_moods(moods)))
    return " · ".join(parts) or None


def with_carried(carried, note):
    if not carried:
        return note
    return f"{carried} · {note}" if not blank(note) else carried


def note_answer(value):
    """B12 as stored, even past 280 characters after the migration; None when blank."""
    return None if blank(value) else text(value)


def check_in_cells(answers):
    """The check-in as B8 to B12: the four sliders, None where not set, then the note."""
    return [*(answers[name] for name in MEASURES), answers["note"] or None]


@dataclass
class Cycle:
    """LifeBuckets!A1:B1012 as read. `raw` keeps B1 to B13 as stored, in v2.1's rows, so cells a move doesn't change
    are written back as they were; Sprint 009's note sits in B12's place and its other answers in `carried`. On an
    old A1:B1 tab, no day reads as open and `legacy_day` holds the day B1 still names. `reflections` maps each Item
    ID to its text and `reflection_rows` to its sheet row, the first row winning; `used_rows` are rows whose A holds
    anything."""
    day: str | None
    phase: str
    revision: int
    raw: list = field(default_factory=lambda: [None] * BLOCK_ROWS)
    legacy_day: str | None = None
    carried: str | None = None
    reflections: dict = field(default_factory=dict)
    reflection_rows: dict = field(default_factory=dict)
    used_rows: set = field(default_factory=set)
    outcomes: dict = field(default_factory=dict)   # Item ID -> the Day value kept in D when Not today was chosen

    @property
    def last_closed(self):
        return shown_day(self.raw[5])

    def kept_reflections(self):
        """The open day's reflections that hold text, by Item ID."""
        return {} if self.day is None else {item: words for item, words in self.reflections.items() if words}

    def kept_outcomes(self):
        """GET /api/tracker's `outcomes`: each Not today kept for the open day, with the color it replaced."""
        if self.day is None:
            return {}
        return {item: {"outcome": NOT_TODAY, "previous": None if blank(before) else color(before)}
                for item, before in self.outcomes.items()}

    def public(self):
        return {"phase": self.phase, "revision": self.revision, "changedAt": utc_time(self.raw[3]),
                "openedAt": utc_time(self.raw[4]), "lastClosedDay": self.last_closed, "closedAt": utc_time(self.raw[6]),
                "checkIn": None if self.day is None else {**{name: measure_answer(self.raw[7 + i])
                    for i, name in enumerate(MEASURES)}, "note": note_answer(self.raw[11])}}


def parse_lifebuckets(values):
    """UI model page 03's reading rules for LifeBuckets!A1:B1012. Rows 2 to 13 hold v2.1's labels, Sprint 009's
    (Energy, Moods and Note in rows 8 to 10, with 11 to 13 blank), only the seven cycle labels, or nothing at all,
    the old A1:B1 layout. Raises layout_changed, bad_open_day or bad_cycle."""
    labels = [text(cell_at(values, row, 0)) for row in range(BLOCK_ROWS)]
    if labels[0] != OPEN_DAY_HEADING:
        raise TrackerError("layout_changed")
    old = not any(labels[1:])
    tail = labels[7:]
    s009 = tail == [*S009_LABELS, "", "", ""]
    if not old and (labels[1:7] != list(CYCLE_LABELS[1:7]) or (any(tail) and tail != list(CYCLE_LABELS[7:]) and not s009)):
        raise TrackerError("layout_changed")
    stored = [cell_at(values, row, 1) for row in range(BLOCK_ROWS)]
    day = open_day(stored[0])
    if old:
        return Cycle(None, "new-day", 0, [stored[0]] + [None] * (BLOCK_ROWS - 1), legacy_day=day)
    raw, carried = list(stored), None
    if s009:
        raw[7:] = [None, None, None, None, stored[9], None]
        carried = carried_answers(stored[7], stored[8])
    elif not any(tail):
        raw[7:] = [None] * (BLOCK_ROWS - 7)
    raw[12] = None   # the Reflections heading holds no value
    phase = "new-day"
    if day is not None:
        phase = text(raw[1]).lower() or "plan"
        if phase not in PHASES:
            raise TrackerError("bad_cycle")
    revision = 0 if blank(raw[2]) else whole_number(raw[2])
    if revision is None or revision < 0:
        raise TrackerError("bad_cycle")
    reflections, rows, used, outcomes = {}, {}, set(), {}
    for index in range(REFLECTION_FIRST - 1, min(len(values), REFLECTION_LAST)):
        item = text(cell_at(values, index, 0))
        if not item:
            continue
        used.add(index + 1)
        if item not in rows:
            rows[item], reflections[item] = index + 1, text(cell_at(values, index, 1))
            if text(cell_at(values, index, 2)).casefold() == NOT_TODAY:
                outcomes[item] = cell_at(values, index, 3)
    return Cycle(day, phase, revision, raw, carried=carried, reflections=reflections, reflection_rows=rows, used_rows=used,
                 outcomes=outcomes)


def cycle_block(values):
    """The whole block for LifeBuckets!A1:B13, labels included. A blank value is "", which clears its cell."""
    return [[label, "" if blank(value) else value] for label, value in zip(CYCLE_LABELS, values)]


def history_header(daily_header):
    names = [text(v) or None for v in list(daily_header[:13]) + [None] * (13 - len(daily_header))]
    return ["Day", "Closed at", *names, "Energy", "Mood", "Stress", "Motivation", "Note"]


def history_rows(daily, rows, day, closed_at, check_in=None, reflections=None):
    """One History row per Daily row with an Item ID, holding Daily's A to M as stored and its reflection in Note;
    a row with only Day, Closed at, Item ID and Note for each reflection whose Item ID has left Daily; then the
    check-in row."""
    found, reflections = [], dict(reflections or {})
    for row in rows:
        cells = list(daily[row["_row"] - 1]) + [None] * 13
        found.append([day, closed_at, *cells[:13], None, None, None, None, reflections.pop(row["itemId"], None) or None])
    for item, words in reflections.items():
        if words:
            found.append([day, closed_at, item, *[None] * 16, words])
    if check_in is not None:
        found.append([day, closed_at, CHECK_IN_ITEM, *[None] * 12, *check_in])
    return found


def cell_value(value):
    """A cell for updateCells and appendCells. Text is always a string value, never parsed as a formula."""
    if blank(value):
        return {}
    if isinstance(value, bool):
        return {"userEnteredValue": {"boolValue": value}}
    if isinstance(value, (int, float)):
        return {"userEnteredValue": {"numberValue": value}}
    return {"userEnteredValue": {"stringValue": str(value)}}


def grid_rows(rows):
    return [{"values": [cell_value(v) for v in row]} for row in rows]


def simulated_value(cell):
    """The value a cell from cell_value() stores, for the simulation. A formula is not accepted."""
    value = cell.get("userEnteredValue")
    if not value:
        return None
    if "stringValue" in value:
        return value["stringValue"]
    if "boolValue" in value:
        return value["boolValue"]
    number = value["numberValue"]
    return int(number) if isinstance(number, float) and number.is_integer() else number


def public(rows):
    return [{k: v for k, v in row.items() if not k.startswith("_")} for row in rows]


# ---- Google: the runtime identity in production, a simulation everywhere else -----------------------------------

class GoogleSheets:
    """Sheets and Drive as the Cloud Run runtime identity. No retries, no cache, a 10-second limit per call."""
    mode = "google"

    def __init__(self, timeout=10):
        self.timeout, self._session = timeout, None
        self.inflight: dict[str, set] = {}   # sheet ID -> calls whose thread has not ended

    def _request(self, method, url, **kwargs):
        if self._session is None:
            import google.auth
            from google.auth.transport.requests import AuthorizedSession
            credentials, _ = google.auth.default(scopes=list(SCOPES))
            self._session = AuthorizedSession(credentials)
        response = self._session.request(method, url, timeout=self.timeout, **kwargs)
        if response.status_code >= 300:
            raise GoogleError(response.status_code, error_reason(response))
        try:
            return response.status_code, response.json()
        except ValueError:
            raise GoogleError(response.status_code) from None

    async def call(self, sheet_id, method, url, **kwargs):
        """One call in a thread. After the time limit the caller gets a timed-out GoogleError, but the thread cannot
        be stopped, so it stays in `inflight` until it ends; Tracker keeps the sheet's lock until then."""
        task = asyncio.ensure_future(asyncio.to_thread(self._request, method, url, **kwargs))
        running = self.inflight.setdefault(sheet_id, set())
        running.add(task)

        def ended(finished):
            running.discard(finished)
            if not running and self.inflight.get(sheet_id) is running:
                del self.inflight[sheet_id]
            if not finished.cancelled():
                finished.exception()   # retrieved here, so a late failure is never logged with its details
        task.add_done_callback(ended)
        try:
            status, body = await asyncio.wait_for(asyncio.shield(task), self.timeout)
        except GoogleError as error:
            GOOGLE_STATUS.set(error.status)
            raise
        except TimeoutError:
            GOOGLE_STATUS.set(None)
            raise GoogleError(None, timed_out=not task.done()) from None
        except Exception:
            # Never let a transport error carry Google's answer, a token or a URL into a log.
            GOOGLE_STATUS.set(None)
            raise GoogleError(None) from None
        GOOGLE_STATUS.set(status)
        return body

    @staticmethod
    def sheets(sheet_id, suffix=""):
        return f"https://sheets.googleapis.com/v4/spreadsheets/{quote(sheet_id, safe='')}{suffix}"

    async def file_meta(self, sheet_id):
        return await self.call(sheet_id, "GET", f"https://www.googleapis.com/drive/v3/files/{quote(sheet_id, safe='')}",
            params={"fields": "mimeType,owners(emailAddress)", "supportsAllDrives": "true"})

    async def owner_permissions(self, sheet_id):
        answer = await self.call(sheet_id, "GET", f"https://www.googleapis.com/drive/v3/files/{quote(sheet_id, safe='')}/permissions",
            params={"fields": "permissions(role,emailAddress)", "supportsAllDrives": "true"})
        return answer.get("permissions", [])

    async def tab_titles(self, sheet_id):
        answer = await self.call(sheet_id, "GET", self.sheets(sheet_id), params={"fields": "sheets.properties.title"})
        return [s.get("properties", {}).get("title") for s in answer.get("sheets", [])]

    async def read_ranges(self, sheet_id, ranges):
        answer = await self.call(sheet_id, "GET", self.sheets(sheet_id, "/values:batchGet"),
            params=[*(("ranges", r) for r in ranges), ("valueRenderOption", "UNFORMATTED_VALUE")])
        found = answer.get("valueRanges", [])
        if len(found) != len(ranges):
            raise GoogleError(None)
        return [r.get("values", []) for r in found]

    async def write_cell(self, sheet_id, cell, value):
        return await self.write_range(sheet_id, cell, [[value]])

    async def write_range(self, sheet_id, cells, rows):
        return await self.call(sheet_id, "PUT", self.sheets(sheet_id, "/values/" + quote(cells, safe="")),
            params={"valueInputOption": "RAW"}, json={"range": cells, "majorDimension": "ROWS", "values": rows})

    async def sheet_grid(self, sheet_id):
        """Every tab's ID, title and grid size. Reads no cell."""
        answer = await self.call(sheet_id, "GET", self.sheets(sheet_id),
            params={"fields": "sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))"})
        found = []
        for sheet in answer.get("sheets", []):
            properties = sheet.get("properties", {})
            grid = properties.get("gridProperties", {})
            found.append({"sheetId": properties.get("sheetId", 0), "title": properties.get("title"),
                          "rowCount": grid.get("rowCount", 0), "columnCount": grid.get("columnCount", 0)})
        return found

    async def batch_update(self, sheet_id, requests):
        """One spreadsheets.batchUpdate, which Google applies together atomically or not at all."""
        return await self.call(sheet_id, "POST", self.sheets(sheet_id, ":batchUpdate"), json={"requests": requests})

    async def add_lifebuckets_tab(self, sheet_id):
        tab = random.randint(10_000_000, 2_000_000_000)
        await self.batch_update(sheet_id, [
            {"addSheet": {"properties": {"sheetId": tab, "title": LIFEBUCKETS}}},
            {"updateCells": {"start": {"sheetId": tab, "rowIndex": 0, "columnIndex": 0}, "fields": "userEnteredValue",
                             "rows": grid_rows(fixture_lifebuckets())}}])


SIMULATED_SHARE_WITH = "lifebuckets-chat@demo-lifebuckets.iam.gserviceaccount.com"
CANARY_TOKEN = "ya29.LIFEBUCKETS-CANARY-TOKEN"
CANARY_ROW = "Canary-Row-7f3a"
SYNTHETIC_ACCOUNTS = ("owner", "other", "fresh", "unverified", "matrix")
HEADER_ROW = ["Item ID", "Category", "Bucket", "Sub-bucket", "Status", "Action Status - Day", "Description",
              "Friction", "Current Focus", "Effort Points", "Main Link", "Action Status - Week", "Action Status - Month"]


def simulated_id(name):
    return f"sim-{name}-tracker-sheet"


def fixture_lifebuckets():
    """A new LifeBuckets tab: the ten labels, no day open, revision 0 (S009-AC20)."""
    return [[label, 0] if label == "Revision" else [label] for label in CYCLE_LABELS]


def fixture_daily():
    """A small Daily tab: buckets, sub-buckets, a blank row, an unknown value, Current Focus and the canary row."""
    def row(item, category, bucket="", sub="", status=None, day=None, focus=""):
        return [item, category, bucket, sub, status, day, "Not read", "Not read", focus, 3, "https://example.test", 1, 1]
    return [list(HEADER_ROW),
            row("A", "Life"), row("A1", "Life", "Mind", status=2, day=1, focus="Read before bed"),
            row("A1a", "Life", "Mind", "Morning pages", status=-1), row("A1b", "Life", "Mind", CANARY_ROW, status=0),
            row("A2", "Life", "Body", status=None, day=None), [], row("A3", "Life", "We", status="maybe", day=-2),
            row("B", "Things"), row("B1", "Things", "Home", status=-2, day=0, focus="Fix the door")]


class SimulatedTracker:
    """Replaces only the Sheets and Drive calls, so the same tracker code runs. Records every call and write."""
    mode = "simulated"

    def __init__(self, share_with=SIMULATED_SHARE_WITH):
        self.share_with, self.token = share_with, CANARY_TOKEN
        self.reset()

    def reset(self):
        self.calls, self.writes, self.fail = [], [], None
        self.files = {}
        for name in SYNTHETIC_ACCOUNTS:
            self.add(simulated_id(name), f"{name}@example.test")
        self.add(simulated_id("unshared"), None)
        self.add(simulated_id("shareddrive"), "fresh@example.test", shared_drive=True)
        self.add(simulated_id("notab"), "fresh@example.test", tabs={DAILY: fixture_daily()})
        self.add(simulated_id("hidden-visible"), "fresh@example.test", owner_visible=False)
        self.add(simulated_id("hidden-private"), "fresh@example.test", owner_visible=False, permission_visible=False)
        self.add(simulated_id("document"), "fresh@example.test", mime="application/vnd.google-apps.document")

    def add(self, sheet_id, owner, *, tabs=None, shared_drive=False, owner_visible=True, permission_visible=True,
            mime=SHEET_MIME, editor=True):
        self.files[sheet_id] = {"owner": owner, "sharedDrive": shared_drive, "ownerVisible": owner_visible,
            "permissionVisible": permission_visible, "mime": mime, "editor": editor, "grid": {},
            "tabs": tabs if tabs is not None else {DAILY: fixture_daily(), LIFEBUCKETS: fixture_lifebuckets()}}

    def _open(self, op, sheet_id):
        # The simulated credential stands in for the runtime identity's token; it never leaves this object.
        assert self.token == CANARY_TOKEN
        self.calls.append({"op": op, "sheet": sheet_id})
        if self.fail == "unavailable":
            GOOGLE_STATUS.set(503)
            raise GoogleError(503)
        file = self.files.get(sheet_id)
        if file is None or file["owner"] is None:
            GOOGLE_STATUS.set(404)
            raise GoogleError(404)
        GOOGLE_STATUS.set(200)
        return file

    @staticmethod
    def _cell(reference):
        tab, cell = reference.split("!")
        match = re.fullmatch(r"([A-Z])(\d+)", cell)
        return tab, ord(match.group(1)) - 65, int(match.group(2)) - 1

    async def file_meta(self, sheet_id):
        file = self._open("drive.files.get", sheet_id)
        answer = {"mimeType": file["mime"]}
        if not file["sharedDrive"]:
            answer["owners"] = [{"emailAddress": file["owner"]} if file["ownerVisible"] else {"displayName": "Owner"}]
        return answer

    async def owner_permissions(self, sheet_id):
        file = self._open("drive.permissions.list", sheet_id)
        if not file["permissionVisible"]:
            GOOGLE_STATUS.set(403)
            raise GoogleError(403)
        return [{"role": "owner", "emailAddress": file["owner"]}, {"role": "writer", "emailAddress": self.share_with}]

    async def tab_titles(self, sheet_id):
        return list(self._open("sheets.get", sheet_id)["tabs"])

    async def read_ranges(self, sheet_id, ranges):
        file, found = self._open("values.batchGet", sheet_id), []
        for reference in ranges:
            tab, span = reference.split("!")
            if tab not in file["tabs"]:
                GOOGLE_STATUS.set(400)
                raise GoogleError(400)
            start, end = span.split(":")   # every range here starts at A1
            width, height = ord(end[0]) - ord(start[0]) + 1, int(end[1:])
            rows = [[v for v in row[:width]] for row in file["tabs"][tab][:height]]
            for row in rows:
                while row and (row[-1] is None or row[-1] == ""):
                    row.pop()
            while rows and not rows[-1]:
                rows.pop()
            found.append(copy.deepcopy(rows))
        return found

    def _writable(self, op, sheet_id):
        file = self._open(op, sheet_id)
        if not file["editor"]:
            GOOGLE_STATUS.set(403)
            raise GoogleError(403)
        return file

    def _set(self, file, tab, column, row, value):
        rows = file["tabs"][tab]
        while len(rows) <= row:
            rows.append([])
        rows[row] = list(rows[row]) + [None] * max(0, column + 1 - len(rows[row]))
        rows[row][column] = value

    async def write_cell(self, sheet_id, cell, value):
        file = self._writable("values.update", sheet_id)
        tab, column, row = self._cell(cell)
        if tab not in file["tabs"]:
            raise GoogleError(400)
        self._set(file, tab, column, row, value)
        self.writes.append({"op": "update", "sheet": sheet_id, "range": cell, "value": value})
        return {"updatedRange": cell, "updatedCells": 1}

    async def write_range(self, sheet_id, cells, rows):
        """values.update with RAW: "" clears a cell, any other value is stored as sent."""
        file = self._writable("values.update", sheet_id)
        tab, span = cells.split("!")
        if tab not in file["tabs"]:
            raise GoogleError(400)
        _, column, row = self._cell(f"{tab}!{span.split(':')[0]}")
        for i, values in enumerate(rows):
            for j, value in enumerate(values):
                self._set(file, tab, column + j, row + i, None if value == "" else value)
        self.writes.append({"op": "update", "sheet": sheet_id, "range": cells, "values": copy.deepcopy(rows)})
        if self.fail == "write_late":
            # The write landed, but its answer never came: the caller sees a timeout.
            GOOGLE_STATUS.set(None)
            raise GoogleError(None, timed_out=True)
        return {"updatedRange": cells, "updatedCells": sum(len(values) for values in rows)}

    @staticmethod
    def _grid(file):
        """Each tab's sheet ID and grid size, made up the first time a tab is seen: at least 1000 rows and 26 columns."""
        grid = file.setdefault("grid", {})
        for title in [t for t in grid if t not in file["tabs"]]:
            del grid[title]
        for title, rows in file["tabs"].items():
            if title not in grid:
                taken = {meta["sheetId"] for meta in grid.values()}
                grid[title] = {"sheetId": next(n for n in range(len(grid) + 1) if n not in taken),
                               "rows": max(1000, len(rows)), "cols": max([26, *(len(r) for r in rows)])}
        return grid

    async def sheet_grid(self, sheet_id):
        file = self._open("sheets.get", sheet_id)
        return [{"sheetId": meta["sheetId"], "title": title, "rowCount": meta["rows"], "columnCount": meta["cols"]}
                for title, meta in self._grid(file).items()]

    async def batch_update(self, sheet_id, requests):
        """Applies addSheet, appendDimension, updateCells and appendCells to a copy, then keeps the copy: all or
        nothing, as Google does. A request outside a tab's grid rejects the whole batch."""
        file = self._writable("batchUpdate", sheet_id)
        if self.fail == "batch_rejected":
            GOOGLE_STATUS.set(400)
            raise GoogleError(400)
        tabs, grid = copy.deepcopy(file["tabs"]), copy.deepcopy(self._grid(file))
        try:
            for request in requests:
                (kind, body), = request.items()
                titles = {meta["sheetId"]: title for title, meta in grid.items()}
                if kind == "addSheet":
                    properties = body["properties"]
                    size = properties.get("gridProperties", {})
                    if properties["title"] in tabs or properties["sheetId"] in titles:
                        raise ValueError("tab exists")
                    tabs[properties["title"]] = []
                    grid[properties["title"]] = {"sheetId": properties["sheetId"],
                                                 "rows": size.get("rowCount", 1000), "cols": size.get("columnCount", 26)}
                elif kind == "appendDimension":
                    grid[titles[body["sheetId"]]]["cols" if body["dimension"] == "COLUMNS" else "rows"] += body["length"]
                elif kind == "updateCells":
                    self._update_cells(tabs, grid, titles, body)
                elif kind == "appendCells":
                    title = titles[body["sheetId"]]
                    rows = tabs[title]
                    last = max((i + 1 for i, r in enumerate(rows) if any(not blank(v) for v in r)), default=0)
                    values = [[simulated_value(c) for c in row.get("values", [])] for row in body["rows"]]
                    if any(len(row) > grid[title]["cols"] for row in values):
                        raise ValueError("outside the grid")
                    del rows[last:]
                    rows.extend(values)
                    grid[title]["rows"] = max(grid[title]["rows"], len(rows))
                else:
                    raise ValueError("unknown request")
        except (KeyError, ValueError, TypeError):
            GOOGLE_STATUS.set(400)
            raise GoogleError(400) from None
        file["tabs"], file["grid"] = tabs, grid
        self.writes.append({"op": "batchUpdate", "sheet": sheet_id, "requests": [next(iter(r)) for r in requests]})
        if self.fail == "batch_late":
            GOOGLE_STATUS.set(None)
            raise GoogleError(None, timed_out=True)
        return {"replies": [{} for _ in requests]}

    @staticmethod
    def _update_cells(tabs, grid, titles, body):
        rows = [[simulated_value(c) for c in row.get("values", [])] for row in body.get("rows", [])]
        if "range" in body:
            # Cells of the range that the rows leave out are cleared, as Google does for the fields named.
            span = body["range"]
            title = titles[span["sheetId"]]
            top, bottom, left, right = span["startRowIndex"], span["endRowIndex"], span["startColumnIndex"], span["endColumnIndex"]
            cells = {(top + i, left + j): rows[i][j] if i < len(rows) and j < len(rows[i]) else None
                     for i in range(bottom - top) for j in range(right - left)}
        else:
            title = titles[body["start"]["sheetId"]]
            top, left = body["start"]["rowIndex"], body["start"]["columnIndex"]
            cells = {(top + i, left + j): value for i, row in enumerate(rows) for j, value in enumerate(row)}
        if any(r >= grid[title]["rows"] or c >= grid[title]["cols"] for r, c in cells):
            raise ValueError("outside the grid")
        sheet = tabs[title]
        for (r, c), value in sorted(cells.items()):
            if value is None and (r >= len(sheet) or c >= len(sheet[r])):
                continue
            while len(sheet) <= r:
                sheet.append([])
            sheet[r] = list(sheet[r]) + [None] * max(0, c + 1 - len(sheet[r]))
            sheet[r][c] = value

    async def add_lifebuckets_tab(self, sheet_id):
        file = self._writable("batchUpdate", sheet_id)
        if LIFEBUCKETS in file["tabs"]:
            raise GoogleError(400)
        file["tabs"][LIFEBUCKETS] = fixture_lifebuckets()
        self.writes.append({"op": "addSheet", "sheet": sheet_id, "title": LIFEBUCKETS, "values": fixture_lifebuckets()})

    def report(self):
        """The test-only GET answer: spreadsheets, their grid sizes, calls and writes. Never the token."""
        return {"sheets": {k: {"owner": v["owner"], "tabs": copy.deepcopy(v["tabs"]),
                               "grid": {t: [g["rows"], g["cols"]] for t, g in self._grid(v).items()}}
                           for k, v in self.files.items()},
                "calls": copy.deepcopy(self.calls), "writes": copy.deepcopy(self.writes), "fail": self.fail}

    def control(self, body):
        """The test-only POST: replace tabs (and set grid sizes), change or remove an owner, set a failure, or reset."""
        if body == {"reset": True}:
            self.reset()
        elif set(body) == {"fail"} and body["fail"] in {"unavailable", "write_late", "batch_rejected", "batch_late", None}:
            self.fail = body["fail"]
        elif set(body) in ({"sheet", "tabs"}, {"sheet", "tabs", "grid"}) and body["sheet"] in self.files and \
                isinstance(body["tabs"], dict) and isinstance(body.get("grid", {}), dict) and \
                all(isinstance(rows, list) and all(isinstance(r, list) for r in rows) for rows in body["tabs"].values()) and \
                all(t in body["tabs"] and isinstance(s, list) and len(s) == 2 and all(isinstance(n, int) and n > 0 for n in s)
                    for t, s in body.get("grid", {}).items()):
            file = self.files[body["sheet"]]
            file["tabs"], file["grid"] = copy.deepcopy(body["tabs"]), {}
            for title, (rows, cols) in body.get("grid", {}).items():
                self._grid(file)[title].update(rows=rows, cols=cols)
        elif set(body) == {"sheet", "owner"} and body["sheet"] in self.files and \
                (body["owner"] is None or isinstance(body["owner"], str)):
            self.files[body["sheet"]]["owner"] = body["owner"]
        else:
            raise TrackerError("invalid_request")
        return self.report()


# ---- The link store: its own Firestore database in production and local runs, memory in Python tests -----------

class MemoryLinkStore:
    mode = "memory"

    def __init__(self):
        self.links, self.sheets = {}, {}

    async def get(self, uid):
        return dict(self.links[uid]) if uid in self.links else None

    async def sheet_uid(self, sheet_id):
        return self.sheets.get(sheet_id)

    async def link(self, uid, sheet_id, email, linked_at):
        if self.sheets.get(sheet_id, uid) != uid:
            raise LinkConflict()
        old = self.links.get(uid)
        if old and old["sheetId"] != sheet_id and self.sheets.get(old["sheetId"]) == uid:
            del self.sheets[old["sheetId"]]
        self.links[uid] = {"sheetId": sheet_id, "email": email, "linkedAt": linked_at}
        self.sheets[sheet_id] = uid

    async def unlink(self, uid, sheet_id):
        if self.links.get(uid, {}).get("sheetId") == sheet_id:
            del self.links[uid]
        if self.sheets.get(sheet_id) == uid:
            del self.sheets[sheet_id]


class FirestoreLinkStore:
    """links/{uid} and sheets/{sheetId}, written together, in the lifebuckets-links database only."""
    mode = "firestore"

    def __init__(self, project, database=LINKS_DATABASE):
        if database != LINKS_DATABASE:
            raise ValueError("Links live only in the lifebuckets-links database")
        self.project, self.database, self._client = project, database, None

    def client(self):
        if self._client is None:
            # google-cloud-firestore is the client firebase-admin wraps; it uses the emulator when its host is set.
            from google.cloud import firestore
            self._client = firestore.Client(project=self.project, database=self.database)
        return self._client

    async def _run(self, work):
        try:
            return await asyncio.to_thread(work)
        except LinkConflict:
            raise
        except Exception:
            raise StoreUnavailable() from None

    async def get(self, uid):
        def work():
            snapshot = self.client().document("links", uid).get()
            data = snapshot.to_dict() if snapshot.exists else None
            return data if data and isinstance(data.get("sheetId"), str) else None
        return await self._run(work)

    async def sheet_uid(self, sheet_id):
        def work():
            snapshot = self.client().document("sheets", sheet_id).get()
            return (snapshot.to_dict() or {}).get("uid") if snapshot.exists else None
        return await self._run(work)

    async def link(self, uid, sheet_id, email, linked_at):
        def work():
            from google.cloud import firestore
            client = self.client()
            transaction = client.transaction()

            @firestore.transactional
            def write(transaction):
                link_ref, sheet_ref = client.document("links", uid), client.document("sheets", sheet_id)
                current, owner = link_ref.get(transaction=transaction), sheet_ref.get(transaction=transaction)
                if owner.exists and (owner.to_dict() or {}).get("uid") != uid:
                    raise LinkConflict()
                old = (current.to_dict() or {}).get("sheetId") if current.exists else None
                if old and old != sheet_id:
                    old_ref = client.document("sheets", old)
                    if (old_ref.get(transaction=transaction).to_dict() or {}).get("uid") == uid:
                        transaction.delete(old_ref)
                transaction.set(link_ref, {"sheetId": sheet_id, "email": email, "linkedAt": linked_at})
                transaction.set(sheet_ref, {"uid": uid})
            write(transaction)
        await self._run(work)

    async def unlink(self, uid, sheet_id):
        def work():
            from google.cloud import firestore
            client = self.client()

            @firestore.transactional
            def remove(transaction):
                link_ref, sheet_ref = client.document("links", uid), client.document("sheets", sheet_id)
                current, owner = link_ref.get(transaction=transaction), sheet_ref.get(transaction=transaction)
                if current.exists and (current.to_dict() or {}).get("sheetId") == sheet_id:
                    transaction.delete(link_ref)
                if owner.exists and (owner.to_dict() or {}).get("uid") == uid:
                    transaction.delete(sheet_ref)
            remove(client.transaction())
        await self._run(work)


# ---- Limits ---------------------------------------------------------------------------------------------------

class RateLimiter:
    """In memory, which is safe because Cloud Run stays at one instance: 30 requests a minute, 5 links in 10 minutes."""
    def __init__(self, clock=time.monotonic):
        self.clock, self.requests, self.links = clock, {}, {}

    @staticmethod
    def _room(buckets, uid, limit, window, now):
        recent = buckets.setdefault(uid, deque())
        while recent and recent[0] <= now - window:
            recent.popleft()
        return len(recent) < limit

    def allow(self, uid, linking=False):
        now = self.clock()
        for buckets in (self.requests, self.links):
            for key in [k for k, v in buckets.items() if not v or v[-1] <= now - 600]:
                del buckets[key]
        if linking and not self._room(self.links, uid, 5, 600, now):
            return False
        if not self._room(self.requests, uid, 30, 60, now):
            return False
        self.requests[uid].append(now)
        if linking:
            self.links[uid].append(now)
        return True


# ---- The service ----------------------------------------------------------------------------------------------

def utc_today():
    return datetime.now(timezone.utc).date()


# The client this request's tracker is reached with: a linked member's own grant, or None for the runtime identity.
# Kept per request, never shared.
_GOOGLE = contextvars.ContextVar("lifebuckets_tracker_google", default=None)


class Snapshot(NamedTuple):
    """One fresh read: Daily as stored, its parsed rows, and the cycle (None while the LifeBuckets tab is missing)."""
    daily: list
    rows: list
    cycle: Cycle | None


class Tracker:
    """Every route's work after sign-in, the verified email and the limits have been checked."""

    def __init__(self, google, store, share_with, today=utc_today, now=None):
        if not share_with:
            raise ValueError("Declare the address users share their tracker with")
        self.google, self.store, self.share_with, self.today = google, store, share_with, today
        self.now = now or now_iso
        self.locks: dict[str, asyncio.Lock] = {}
        self.releases: set = set()
        # Each sheet's tab IDs and grid sizes, which the batch route needs for its one batchUpdate. Kept in memory,
        # safe on Cloud Run's single instance, and read again when missing, too small, or after Google refuses.
        self.grids: dict[str, dict] = {}
        # SPRINT-012: the membership and the integration component, so a linked member's tracker is reached under
        # the member's own grant (05's page 24). Without them, every tracker goes through the runtime identity.
        self.membership, self.gwi = None, None

    def attach(self, membership, gwi):
        self.membership, self.gwi = membership, gwi
        self.schemas: dict[str, tuple[int | None, float]] = {}
        if gwi is not None:
            from server.day_copy import DayCopy
            self.day_copy = DayCopy(membership.docs, self)

    @property
    def g(self):
        """The Google client for this request's tracker."""
        return _GOOGLE.get() or self.google

    def member(self):
        return CURRENT_MEMBER.get() if self.membership is not None else None

    async def resolve(self, uid, email):
        """The tracker this request works on, and the client that reaches it (05's page 24). A linked member's tracker
        is their recorded one, under their own grant, inside their root or as the D3 exception; a member linked before
        folders, or no membership at all, goes through the link and the runtime identity as before."""
        _GOOGLE.set(None)
        member = self.member()
        if member is None or member["state"] == "linked_no_folder":
            return await self.linked_sheet(uid, email)
        if member["state"] != "linked" or not member.get("trackerId"):
            raise TrackerError("not_linked")
        if member.get("disconnected"):
            raise TrackerError("grant_ended", reason="disconnected")
        if self.gwi is None:
            raise TrackerError("not_configured")
        from server.gwi.drive import MemberDrive, Principal
        from server.gwi.sheets import MemberSheets
        principal = Principal(uid, member["regId"], root_id=member.get("rootId"), history_id=member.get("historyId"),
                              tracker_id=member["trackerId"] if member.get("trackerOutside") else None)
        sheets = MemberSheets(self.gwi.sheets_api, MemberDrive(self.gwi.drive_api, self.gwi.credentials, self.gwi.audit,
                                                               principal, account=getattr(self.gwi, "account", None)))
        _GOOGLE.set(sheets)
        await self._check_schema(member["trackerId"], sheets)
        return member["trackerId"]

    async def _check_schema(self, sheet_id, sheets):
        """A tracker newer than this code answers tracker_too_new, so a rolled-back release never writes an unknown
        layout. Read at most every 10 minutes per tracker; one without a version gets this code's."""
        cached = self.schemas.get(sheet_id)
        if cached is None or cached[1] < time.monotonic():
            version = await sheets.schema(sheet_id)
            if version is None:
                await sheets.set_schema(sheet_id, SCHEMA_VERSION)
                version = SCHEMA_VERSION
            self.schemas[sheet_id] = cached = (version, time.monotonic() + 600)
        if cached[0] is not None and cached[0] > SCHEMA_VERSION:
            raise TrackerError("tracker_too_new")

    def lock(self, sheet_id):
        return self.locks.setdefault(sheet_id, asyncio.Lock())

    @contextlib.asynccontextmanager
    async def guarded(self, sheet_id):
        """The sheet's write lock. A timed-out Google call may still change the sheet, so the lock is released
        only once every call still running for this sheet has ended, even after the request has answered."""
        lock = self.lock(sheet_id)
        await lock.acquire()
        try:
            yield
        finally:
            running = [t for t in getattr(self.g, "inflight", {}).get(sheet_id, ()) if not t.done()]
            if not running:
                lock.release()
            else:
                async def release():
                    try:
                        await asyncio.wait(running)
                    finally:
                        lock.release()
                task = asyncio.ensure_future(release())
                self.releases.add(task)
                task.add_done_callback(self.releases.discard)

    async def _store(self, work):
        try:
            return await work
        except (LinkConflict, TrackerError):
            raise
        except StoreUnavailable:
            raise TrackerError("store_unavailable") from None

    async def owns(self, sheet_id, email):
        """Page 26: a Sheets file with exactly one owner, whose email is the caller's, compared without case."""
        meta = await self.google.file_meta(sheet_id)
        owners = meta.get("owners") or []
        if meta.get("mimeType") != SHEET_MIME or len(owners) != 1:
            return False
        shown = owners[0].get("emailAddress")
        if isinstance(shown, str):
            return shown.casefold() == email.casefold()
        try:
            permissions = await self.google.owner_permissions(sheet_id)
        except GoogleError as error:
            # Google lists permissions only to an identity that may share the file; any other 403 or a 404 is a
            # refusal. A throttled call proves nothing, so it is raised and answers 502, keeping the link.
            if error.status == 404 or (error.status == 403 and not error.rate_limited):
                return False
            raise
        return any(p.get("role") == "owner" and isinstance(p.get("emailAddress"), str)
                   and p["emailAddress"].casefold() == email.casefold() for p in permissions)

    async def linked_sheet(self, uid, email):
        """The caller's stored sheet, after a passing ownership check; a failed check ends the link."""
        link = await self._store(self.store.get(uid))
        if not link:
            raise TrackerError("not_linked")
        sheet_id = link["sheetId"]
        try:
            owned = await self.owns(sheet_id, email)
        except GoogleError as error:
            if error.status != 404:
                raise TrackerError("google_unavailable") from None
            owned = False
        if not owned:
            await self._store(self.store.unlink(uid, sheet_id))
            raise TrackerError("link_ended")
        return sheet_id

    async def read(self, sheet_id, titles=None):
        """One batchGet of Daily and LifeBuckets!A1:B1012, then page 25's and UI model page 03's checks."""
        ranges = [DAILY_RANGE] if titles is not None and LIFEBUCKETS not in titles else [DAILY_RANGE, LIFEBUCKETS_RANGE]
        try:
            found = await self.g.read_ranges(sheet_id, ranges)
        except GoogleError as error:
            if error.status != 400:
                raise TrackerError("google_unavailable") from None
            try:
                titles = await self.g.tab_titles(sheet_id)
            except GoogleError:
                raise TrackerError("google_unavailable") from None
            raise TrackerError("setup_needed" if DAILY not in titles else "tab_missing" if LIFEBUCKETS not in titles
                               else "google_unavailable") from None
        rows = parse_daily(found[0])
        return Snapshot(found[0], rows, parse_lifebuckets(found[1]) if len(found) > 1 else None)

    async def load(self, uid, email):
        sheet_id = await self.resolve(uid, email)
        state = await self.read(sheet_id)
        return answer_body(state.cycle, state.rows)

    async def link(self, uid, email, link):
        match = LINK_PATTERN.fullmatch(link)
        if not match:
            raise TrackerError("invalid_link")
        sheet_id = match.group(1)
        try:
            owned = await self.owns(sheet_id, email)
        except GoogleError as error:
            if error.status not in (403, 404) or error.rate_limited:
                raise TrackerError("google_unavailable") from None
            owned = False
        holder = await self._store(self.store.sheet_uid(sheet_id)) if owned else None
        if not owned or holder not in (None, uid):
            raise TrackerError("link_refused")
        async with self.guarded(sheet_id):
            try:
                titles = await self.google.tab_titles(sheet_id)
            except GoogleError:
                raise TrackerError("google_unavailable") from None
            if DAILY not in titles:
                raise TrackerError("setup_needed")
            await self.read(sheet_id, titles)
            if LIFEBUCKETS not in titles:
                try:
                    await self.google.add_lifebuckets_tab(sheet_id)
                except GoogleError as error:
                    raise TrackerError(write_failure(error)) from None
            linked_at = now_iso()
            try:
                await self._store(self.store.link(uid, sheet_id, email, linked_at))
            except LinkConflict:
                raise TrackerError("link_refused") from None
        return {"linkedAt": linked_at}

    async def _write(self, sheet_id, cell, value):
        try:
            answer = await self.g.write_cell(sheet_id, cell, value)
        except GoogleError as error:
            raise TrackerError(write_failure(error)) from None
        if answer.get("updatedRange") != cell or answer.get("updatedCells") != 1:
            raise TrackerError("google_unavailable")

    async def set_color(self, uid, email, item_id, field, expected, chosen, shown_day=None):
        sheet_id = await self.resolve(uid, email)
        async with self.guarded(sheet_id):
            state = await self.read(sheet_id)
            day = state.cycle.day
            row = next((r for r in state.rows if r["itemId"] == item_id), None)
            if row is None or row[field] != expected or (field == "actionStatusDay" and (day is None or day != shown_day)):
                raise TrackerError("changed")
            cell = f"{DAILY}!{FIELD_COLUMNS[field]}{row['_row']}"
            await self._write(sheet_id, cell, COLOR_NUMBERS[chosen])
        return {"itemId": item_id, "field": field, "color": chosen, "writtenAt": now_iso()}

    async def cycle(self, uid, email, event, shown, day=None, to=None, check_in=None):
        """One transition of UI model page 02, written as page 04 says: under the sheet's lock, a fresh read, the
        shown state, the pair, the guard, then one write. Close day, and the first open on an old tab still holding
        a day, append that day to History in the same atomic request that blanks the Day column; for a member, they
        make a verified copy in the History folder instead (day_copy.py)."""
        sheet_id = await self.resolve(uid, email)
        async with self.guarded(sheet_id):
            state = await self.read(sheet_id)
            stored = state.cycle
            if (shown["openDay"], shown["phase"], shown["revision"]) != (stored.day, stored.phase, stored.revision):
                raise TrackerError("changed")
            now, phase, ended = self.now(), stored.phase, None
            values = list(stored.raw)
            values[:4] = [stored.day, phase if stored.day else None, stored.revision + 1, now]
            # Sprint 009's energy and moods go before the note at the first v2.1 move, so nothing is lost.
            values[11] = with_carried(stored.carried, values[11])
            day_cells = [cell_at(state.daily, row, 5) for row in range(1, MAX_ROWS)]
            if event == "open" and phase == "new-day":
                day = real_day(day)
                if day is None:
                    raise TrackerError("invalid_date")
                if stored.last_closed is not None and day <= stored.last_closed:
                    raise TrackerError("already_closed")
                if not -1 <= (date.fromisoformat(day) - self.today()).days <= 2:
                    raise TrackerError("invalid_date")
                values[0], values[1], values[4], values[7:12] = day, "feel", now, [None] * 5
                if stored.legacy_day is not None:
                    # The switchover (S009-AC12): the old tab's day ends silently, with no checks and no check-in row.
                    ended = (stored.legacy_day, None, "google_unavailable", {})
                    if stored.legacy_day != day:
                        values[5], values[6] = stored.legacy_day, now
            elif event == "next" and phase in NEXT_PHASE and (check_in is not None) == (phase == "feel"):
                values[1] = NEXT_PHASE[phase]
                if check_in is not None:
                    # A note over 280 characters passes only unchanged from B12, such as a migrated one (05's page 22).
                    note = check_in["note"]
                    if note and len(note) > MAX_NOTE and note != note_answer(stored.raw[11]):
                        raise TrackerError("invalid_request")
                    values[7:12] = check_in_cells(check_in)
                    values[11] = with_carried(stored.carried, values[11])
            elif event == "back" and phase in PHASES and to in PHASES and PHASES.index(to) < PHASES.index(phase):
                values[1] = to
            elif event == "cancel" and phase == "feel":
                if any(color(v) != "white" for v in day_cells) or stored.kept_reflections() or stored.kept_outcomes():
                    raise TrackerError("day_has_marks")
                values[0], values[1], values[4], values[7:12] = None, None, None, [None] * 5
            elif event == "review" and phase in ("feel", "plan", "do"):
                values[1] = "close"
            elif event == "close" and phase == "close":
                if any(color(v) in ("red", "yellow") for v in day_cells):
                    raise TrackerError("still_open")
                ended = (stored.day, values[7:12], "close_incomplete", stored.kept_reflections())
                values[0], values[1], values[4], values[5], values[6], values[7:12] = \
                    None, None, None, stored.day, now, [None] * 5
            else:
                raise TrackerError("invalid_request")
            values[12] = None
            block = cycle_block(values)
            member, saved_copy = self.member(), None
            if ended is not None and member is not None and member["state"] == "linked_no_folder":
                # D3: a member linked before folders picks a root before their next close (05's page 26).
                raise TrackerError("folder_needed")
            if ended is None:
                await self._write_block(sheet_id, block)
            elif member is not None and member["state"] == "linked":
                # A member's day goes into a verified copy in the History folder, never into History rows.
                saved_copy = await self.day_copy.close(member, sheet_id, state, block, ended[0], now)
            else:
                await self._end_day(sheet_id, state, block, *ended, now)
        result = parse_lifebuckets(block)
        answer = {"openDay": result.day, "cycle": result.public(), "writtenAt": now}
        if saved_copy is not None:
            answer["copy"] = saved_copy
        return answer

    async def changes(self, uid, email, changes):
        """UI model page 04's batch of changes (page 07's POST /api/tracker/changes): under the sheet's lock one
        fresh read, today's /status check for each change, a reflection's text checked the same way, then one atomic
        batchUpdate for the accepted ones. Neither the phase nor the revision is checked or changed. The answer
        carries a result per change and GET's body as read plus these writes, so no second read follows."""
        sheet_id = await self.resolve(uid, email)
        async with self.guarded(sheet_id):
            state = await self.read(sheet_id)
            cycle, rows = state.cycle, copy.deepcopy(state.rows)
            by_id = {row["itemId"]: row for row in rows}
            # Each item's LifeBuckets row, as read: its reflection, its kept outcome and the square before it. A row is
            # freed only when the reflection, C and D are all blank (UI model page 20).
            reflections, places, used = dict(cycle.reflections), dict(cycle.reflection_rows), set(cycle.used_rows)
            outcomes = dict(cycle.outcomes)
            marks, notes = {}, {}   # (row, column) -> number; row -> [Item ID, text, C, D] or None
            results = []

            def place(item):
                row = places.get(item)
                if row is None:
                    row = next((r for r in range(REFLECTION_FIRST, REFLECTION_LAST + 1) if r not in used), None)
                return row

            def keep(item, row):
                """Writes the item's row as it now stands, or frees it when nothing is left in it."""
                words, kept = reflections.get(item, ""), item in outcomes
                if words or kept:
                    used.add(row)
                    places[item] = row
                    notes[row] = [item, words or None, NOT_TODAY_CELL if kept else None, outcomes[item] if kept else None]
                else:
                    used.discard(row)
                    places.pop(item, None)
                    reflections.pop(item, None)
                    notes[row] = None

            def set_day(row_data, chosen):
                marks[(row_data["_row"], 5)] = COLOR_NUMBERS[chosen]
                row_data["actionStatusDay"] = chosen

            for change in changes:
                item, kind, saved = change["itemId"], change["field"], False
                if kind != "status" and (cycle.day is None or change.get("openDay") != cycle.day):
                    pass   # a Day color, a reflection or an outcome for a day that is no longer open
                elif kind == "reflection":
                    current, chosen = reflections.get(item, ""), change["to"].strip()
                    row = place(item) if (item in by_id or item in places) else None
                    if current == chosen:
                        saved = True
                    elif current == change["from"].strip() and row is not None:
                        reflections[item] = chosen
                        keep(item, row)
                        saved = True
                elif kind == "outcome":
                    data = by_id.get(item)
                    current = NOT_TODAY if item in outcomes else None
                    if data is not None and current == change["to"]:
                        saved = True
                    elif data is not None and current == change["from"] and data["actionStatusDay"] == change["day"]:
                        row = place(item)
                        if row is not None and change["to"] == NOT_TODAY:
                            # Not today: the square turns white and remembers what it was (D5).
                            outcomes[item] = COLOR_NUMBERS[data["actionStatusDay"]]
                            set_day(data, "white")
                            keep(item, row)
                            saved = True
                        elif row is not None:
                            # Still to do today: the red or yellow it had, else yellow, and the outcome goes.
                            before = color(outcomes.pop(item, None))
                            set_day(data, before if before in ("red", "yellow") else "yellow")
                            keep(item, row)
                            saved = True
                else:
                    key, column = CHANGE_FIELDS[kind]
                    data = by_id.get(item)
                    if data is not None and data[key] == change["to"]:
                        saved = True
                    elif data is not None and data[key] == change["from"]:
                        marks[(data["_row"], column)] = COLOR_NUMBERS[change["to"]]
                        data[key], saved = change["to"], True
                        if kind == "day" and item in outcomes:
                            # Any other change to the square clears its outcome, in the same write.
                            del outcomes[item]
                            keep(item, places[item])
                results.append({"itemId": item, "field": kind, "outcome": "saved" if saved else "refused",
                                "code": None if saved else "changed"})
            if marks or notes:
                await self._write_changes(sheet_id, [(r, c, n) for (r, c), n in marks.items()], list(notes.items()))
        after = dataclasses.replace(cycle, reflections=reflections, reflection_rows=places, used_rows=used, outcomes=outcomes)
        return {"results": results, **answer_body(after, rows)}

    async def _grid(self, sheet_id, refresh=False):
        """The sheet's tab IDs and grid sizes, from memory or one metadata read."""
        if refresh or sheet_id not in self.grids:
            try:
                self.grids[sheet_id] = {tab["title"]: tab for tab in await self.g.sheet_grid(sheet_id)}
            except GoogleError:
                raise TrackerError("google_unavailable") from None
            refresh = True
        grid = self.grids[sheet_id]
        if DAILY in grid and LIFEBUCKETS in grid:
            return grid
        if not refresh:
            return await self._grid(sheet_id, refresh=True)
        raise TrackerError("google_unavailable")

    async def _write_changes(self, sheet_id, marks, notes):
        grid = await self._grid(sheet_id)
        deepest = max((row for row, _ in notes), default=0)
        if deepest > grid[LIFEBUCKETS]["rowCount"]:
            grid = await self._grid(sheet_id, refresh=True)
        requests = []
        if deepest > grid[LIFEBUCKETS]["rowCount"]:
            # A tab of fewer than 1012 rows grows only as far as a new reflection needs, in the same request.
            requests.append({"appendDimension": {"sheetId": grid[LIFEBUCKETS]["sheetId"], "dimension": "ROWS",
                                                 "length": deepest - grid[LIFEBUCKETS]["rowCount"]}})
        widen = 4 - grid[LIFEBUCKETS]["columnCount"] if notes else 0
        if widen > 0:
            # The LifeBuckets grid may grow only to column D, where outcomes are kept (S012-AC08).
            requests.append({"appendDimension": {"sheetId": grid[LIFEBUCKETS]["sheetId"], "dimension": "COLUMNS",
                                                 "length": widen}})
        for row, column, number in marks:
            requests.append({"updateCells": {"range": {"sheetId": grid[DAILY]["sheetId"], "startRowIndex": row - 1,
                "endRowIndex": row, "startColumnIndex": column, "endColumnIndex": column + 1},
                "fields": "userEnteredValue", "rows": grid_rows([[number]])}})
        for row, cells in notes:
            requests.append({"updateCells": {"range": {"sheetId": grid[LIFEBUCKETS]["sheetId"], "startRowIndex": row - 1,
                "endRowIndex": row, "startColumnIndex": 0, "endColumnIndex": 4},
                "fields": "userEnteredValue", "rows": grid_rows([cells]) if cells else []}})
        try:
            await self.g.batch_update(sheet_id, requests)
        except GoogleError as error:
            if error.status == 400:
                self.grids.pop(sheet_id, None)   # a tab may have been replaced: its ID is read again next time
            raise TrackerError(write_failure(error)) from None
        if deepest > grid[LIFEBUCKETS]["rowCount"]:
            grid[LIFEBUCKETS]["rowCount"] = deepest
        if widen > 0:
            grid[LIFEBUCKETS]["columnCount"] = 4

    async def _write_block(self, sheet_id, block):
        try:
            answer = await self.g.write_range(sheet_id, BLOCK_RANGE, block)
        except GoogleError as error:
            raise TrackerError(write_failure(error)) from None
        # Only updatedRange is checked (05's A2); the labels make Google name the whole block.
        if answer.get("updatedRange") != BLOCK_RANGE:
            raise TrackerError("google_unavailable")

    async def _end_day(self, sheet_id, state, block, day, check_in, failure, reflections, closed_at, history=True):
        """UI model page 04, step 6: read the tab IDs and grid sizes, and History's rows 1 and 2 if it exists, then
        one batchUpdate: create or fix History, append the day with its reflections, blank Daily F2:F1000 and
        LifeBuckets A14:B1012, and write A1:B13."""
        try:
            grid = {tab["title"]: tab for tab in await self.g.sheet_grid(sheet_id)}
            top = (await self.g.read_ranges(sheet_id, [HISTORY_RANGE]))[0] if history and HISTORY in grid else None
        except GoogleError:
            raise TrackerError("google_unavailable") from None
        if DAILY not in grid or LIFEBUCKETS not in grid:
            raise TrackerError("google_unavailable")
        self.grids[sheet_id] = grid
        header = history_header(state.daily[0] if state.daily else [])
        rows = history_rows(state.daily, state.rows, day, closed_at, check_in, reflections)
        requests = []
        if not history:
            pass   # a member's close: the verified copy keeps the day; History and History-Legacy are never written
        elif HISTORY not in grid:
            taken = {tab["sheetId"] for tab in grid.values()}
            history_id = next(n for n in iter(lambda: random.randint(10_000_000, 2_000_000_000), None) if n not in taken)
            requests += [
                {"addSheet": {"properties": {"sheetId": history_id, "title": HISTORY, "gridProperties":
                    {"rowCount": max(1000, len(rows) + 1), "columnCount": HISTORY_WIDTH}}}},
                {"updateCells": {"start": {"sheetId": history_id, "rowIndex": 0, "columnIndex": 0},
                                 "fields": "userEnteredValue", "rows": grid_rows([header, *rows])}}]
        else:
            history = grid[HISTORY]
            first = list(top[0]) if top else []
            first += [None] * (HISTORY_WIDTH - len(first))
            matches = all(text(first[i]) == name for i, name in HISTORY_FIXED.items())
            if not matches and len(top) > 1 and any(not blank(v) for v in top[1]):
                raise TrackerError("history_layout")
            if history["columnCount"] < HISTORY_WIDTH:
                requests.append({"appendDimension": {"sheetId": history["sheetId"], "dimension": "COLUMNS",
                                                     "length": HISTORY_WIDTH - history["columnCount"]}})
            if not matches:
                # Row 1 is rewritten in full: any other heading to the right of R is cleared too.
                requests.append({"updateCells": {"range": {"sheetId": history["sheetId"], "startRowIndex": 0,
                    "endRowIndex": 1, "startColumnIndex": 0, "endColumnIndex": max(HISTORY_WIDTH, history["columnCount"])},
                    "fields": "userEnteredValue", "rows": grid_rows([header])}})
            if rows:
                requests.append({"appendCells": {"sheetId": history["sheetId"], "rows": grid_rows(rows),
                                                 "fields": "userEnteredValue"}})
        end = min(MAX_ROWS, grid[DAILY]["rowCount"])
        if end > 1:
            requests.append({"updateCells": {"range": {"sheetId": grid[DAILY]["sheetId"], "startRowIndex": 1,
                "endRowIndex": end, "startColumnIndex": 5, "endColumnIndex": 6}, "fields": "userEnteredValue"}})
        reflections_end = min(REFLECTION_LAST, grid[LIFEBUCKETS]["rowCount"])
        if reflections_end >= REFLECTION_FIRST:
            requests.append({"updateCells": {"range": {"sheetId": grid[LIFEBUCKETS]["sheetId"],
                "startRowIndex": REFLECTION_FIRST - 1, "endRowIndex": reflections_end, "startColumnIndex": 0,
                "endColumnIndex": min(4, grid[LIFEBUCKETS].get("columnCount", 4) or 4)}, "fields": "userEnteredValue"}})
        requests.append({"updateCells": {"range": {"sheetId": grid[LIFEBUCKETS]["sheetId"], "startRowIndex": 0,
            "endRowIndex": BLOCK_ROWS, "startColumnIndex": 0, "endColumnIndex": 2}, "fields": "userEnteredValue",
            "rows": grid_rows(block)}})
        try:
            await self.g.batch_update(sheet_id, requests)
        except GoogleError as error:
            if error.status == 400:
                self.grids.pop(sheet_id, None)
            code = write_failure(error)
            raise TrackerError(failure if code == "google_unavailable" else code) from None


def answer_body(cycle, rows):
    """GET /api/tracker's body (UI model page 07): the open day, the cycle, the open day's reflections and the rows."""
    return {"openDay": cycle.day, "cycle": cycle.public(), "reflections": cycle.kept_reflections(),
            "outcomes": cycle.kept_outcomes(), "rows": public(rows), "readAt": now_iso()}


def write_failure(error):
    """A timed-out write may still land, so it is unconfirmed, not failed; a refusing 403 means view-only access."""
    if error.timed_out:
        return "unconfirmed"
    return "not_editor" if error.status == 403 and not error.rate_limited else "google_unavailable"


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
