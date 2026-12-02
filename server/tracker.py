"""Each user's linked tracker spreadsheet: ownership, reading, one-cell writes, the open day and Close day."""
import asyncio
import contextlib
import contextvars
import copy
import logging
import random
import re
import time
from collections import deque
from datetime import date, datetime, timedelta, timezone
from urllib.parse import quote

LOG = logging.getLogger("lifebuckets.tracker")
LINK_PATTERN = re.compile(r"https://docs\.google\.com/spreadsheets/d/([A-Za-z0-9_-]{20,100})(/.*)?")
DAY_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}")
SHEET_MIME = "application/vnd.google-apps.spreadsheet"
DAILY, LIFEBUCKETS = "Daily", "LifeBuckets"
DAILY_RANGE, LIFEBUCKETS_RANGE = "Daily!A1:M1000", "LifeBuckets!A1:B1"
DAILY_HEADER = {0: "Item ID", 1: "Category", 2: "Bucket", 3: "Sub-bucket", 4: "Status", 5: "Action Status - Day", 8: "Current Focus"}
OPEN_DAY_HEADING = "Open day"
TRACKER_COLORS = {2: "blue", 1: "green", 0: "white", -1: "yellow", -2: "red"}
COLOR_NUMBERS = {color: number for number, color in TRACKER_COLORS.items()}
FIELD_COLUMNS = {"status": "E", "actionStatusDay": "F"}
MAX_ROWS, MAX_CELL = 1000, 1000
LINKS_DATABASE = "lifebuckets-links"
SCOPES = ("https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive.metadata.readonly")
# Drive answers 403 with one of these reasons when it is throttling, not refusing; Sheets uses 429.
RATE_LIMIT_REASONS = {"userRateLimitExceeded", "rateLimitExceeded", "dailyLimitExceeded", "quotaExceeded",
                      "RATE_LIMIT_EXCEEDED", "RESOURCE_EXHAUSTED"}
# The HTTP status of the latest Google call in this request, for the log line. Kept per request, never shared.
GOOGLE_STATUS = contextvars.ContextVar("lifebuckets_google_status", default=None)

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
    "link_refused": (422, "LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, shared as Editor with the address above."),
    "setup_needed": (422, "Your tracker needs a tab named Daily."),
    "tab_missing": (422, "Your tracker's LifeBuckets tab is missing. Paste its link again to restore it."),
    "layout_changed": (422, "Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab."),
    "bad_open_day": (422, "Your tracker's open day, cell B1 of the LifeBuckets tab, is not a date. Fix or clear it."),
    "invalid_rows": (422, "Some tracker rows cannot be placed: rows <rows>."),
    "too_large": (422, "Your Daily tab is too large for LifeBuckets."),
    "not_editor": (422, "LifeBuckets can only view your tracker. Share it as Editor with <shareWith>."),
    "rate_limited": (429, "Too many requests. Wait a minute and try again."),
    "google_unavailable": (502, "Google Sheets is unavailable right now. Try again."),
    "close_incomplete": (502, "Close day did not finish, so the day is still open. Some action colors may already be cleared. Try again."),
    "unconfirmed": (502, "Google Sheets did not answer in time, so this change may not have been saved. Reload in a minute to check your tracker."),
    "not_configured": (503, "Your tracker is unavailable right now. Try again later."),
    "store_unavailable": (503, "Your tracker is unavailable right now. Try again later."),
}


class TrackerError(Exception):
    def __init__(self, code, rows=()):
        super().__init__(code)
        self.code, self.rows = code, list(rows)

    def body(self, share_with):
        status, message = ERRORS[self.code]
        message = message.replace("<shareWith>", share_with).replace("<rows>", ", ".join(map(str, self.rows[:10])))
        return status, {"error": message, "code": self.code, "shareWith": share_with}


class GoogleError(Exception):
    """A Google answer that was not a success: its HTTP status (None if there was none) and, at most, the error's
    machine-readable reason. timed_out means the call may still be running and may still change the sheet."""
    def __init__(self, status=None, reason=None, timed_out=False):
        super().__init__(f"google status {status}")
        self.status, self.reason, self.timed_out = status, reason, timed_out

    @property
    def rate_limited(self):
        return self.status == 429 or (self.status == 403 and self.reason in RATE_LIMIT_REASONS)


def error_reason(response):
    """Only the reason code of a Google error answer. Nothing else from the body is kept, logged or returned."""
    try:
        error = response.json().get("error")
    except Exception:
        return None
    if not isinstance(error, dict):
        return None
    for item in [*(error.get("errors") or []), *(error.get("details") or [])]:
        if isinstance(item, dict) and isinstance(item.get("reason"), str):
            return item["reason"][:64]
    return error["status"][:64] if isinstance(error.get("status"), str) else None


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


def parse_lifebuckets(values):
    first = list(values[0]) if values else []
    first += [None] * (2 - len(first))
    if text(first[0]) != OPEN_DAY_HEADING:
        raise TrackerError("layout_changed")
    return open_day(first[1])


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
        return await self.call(sheet_id, "PUT", self.sheets(sheet_id, "/values/" + quote(cell, safe="")),
            params={"valueInputOption": "RAW"}, json={"range": cell, "majorDimension": "ROWS", "values": [[value]]})

    async def clear_ranges(self, sheet_id, ranges):
        await self.call(sheet_id, "POST", self.sheets(sheet_id, "/values:batchClear"), json={"ranges": list(ranges)})

    async def clear_cell(self, sheet_id, cell):
        await self.call(sheet_id, "POST", self.sheets(sheet_id, "/values/" + quote(cell, safe="") + ":clear"), json={})

    async def add_lifebuckets_tab(self, sheet_id):
        tab = random.randint(10_000_000, 2_000_000_000)
        await self.call(sheet_id, "POST", self.sheets(sheet_id, ":batchUpdate"), json={"requests": [
            {"addSheet": {"properties": {"sheetId": tab, "title": LIFEBUCKETS}}},
            {"updateCells": {"start": {"sheetId": tab, "rowIndex": 0, "columnIndex": 0}, "fields": "userEnteredValue",
                             "rows": [{"values": [{"userEnteredValue": {"stringValue": OPEN_DAY_HEADING}}]}]}}]})


SIMULATED_SHARE_WITH = "lifebuckets-chat@demo-lifebuckets.iam.gserviceaccount.com"
CANARY_TOKEN = "ya29.LIFEBUCKETS-CANARY-TOKEN"
CANARY_ROW = "Canary-Row-7f3a"
SYNTHETIC_ACCOUNTS = ("owner", "other", "fresh", "unverified", "matrix")
HEADER_ROW = ["Item ID", "Category", "Bucket", "Sub-bucket", "Status", "Action Status - Day", "Description",
              "Friction", "Current Focus", "Effort Points", "Main Link", "Action Status - Week", "Action Status - Month"]


def simulated_id(name):
    return f"sim-{name}-tracker-sheet"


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
            "permissionVisible": permission_visible, "mime": mime, "editor": editor,
            "tabs": tabs if tabs is not None else {DAILY: fixture_daily(), LIFEBUCKETS: [[OPEN_DAY_HEADING]]}}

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
            tab = reference.split("!")[0]
            if tab not in file["tabs"]:
                GOOGLE_STATUS.set(400)
                raise GoogleError(400)
            width = 13 if tab == DAILY else 2
            rows = [[v for v in row[:width]] for row in file["tabs"][tab][:MAX_ROWS if tab == DAILY else 1]]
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

    async def clear_ranges(self, sheet_id, ranges):
        file = self._writable("values.batchClear", sheet_id)
        for reference in ranges:
            tab, span = reference.split("!")
            start, end = span.split(":")
            column, first, last = ord(start[0]) - 65, int(start[1:]) - 1, int(end[1:]) - 1
            for row in range(first, min(last, len(file["tabs"][tab]) - 1) + 1):
                if column < len(file["tabs"][tab][row]):
                    file["tabs"][tab][row][column] = None
        self.writes.append({"op": "batchClear", "sheet": sheet_id, "ranges": list(ranges)})

    async def clear_cell(self, sheet_id, cell):
        file = self._writable("values.clear", sheet_id)
        if self.fail == "close_partway":
            GOOGLE_STATUS.set(503)
            raise GoogleError(503)
        tab, column, row = self._cell(cell)
        if tab not in file["tabs"]:
            raise GoogleError(400)
        if row < len(file["tabs"][tab]) and column < len(file["tabs"][tab][row]):
            file["tabs"][tab][row][column] = None
        self.writes.append({"op": "clear", "sheet": sheet_id, "range": cell})

    async def add_lifebuckets_tab(self, sheet_id):
        file = self._writable("batchUpdate", sheet_id)
        if LIFEBUCKETS in file["tabs"]:
            raise GoogleError(400)
        file["tabs"][LIFEBUCKETS] = [[OPEN_DAY_HEADING]]
        self.writes.append({"op": "addSheet", "sheet": sheet_id, "title": LIFEBUCKETS, "A1": OPEN_DAY_HEADING})

    def report(self):
        """The test-only GET answer: spreadsheets, calls and writes. Never the token."""
        return {"sheets": {k: {"owner": v["owner"], "tabs": copy.deepcopy(v["tabs"])} for k, v in self.files.items()},
                "calls": copy.deepcopy(self.calls), "writes": copy.deepcopy(self.writes), "fail": self.fail}

    def control(self, body):
        """The test-only POST: replace tabs, change or remove an owner, set a failure, or reset."""
        if body == {"reset": True}:
            self.reset()
        elif set(body) == {"fail"} and body["fail"] in {"unavailable", "close_partway", None}:
            self.fail = body["fail"]
        elif set(body) == {"sheet", "tabs"} and body["sheet"] in self.files and isinstance(body["tabs"], dict) and \
                all(isinstance(rows, list) and all(isinstance(r, list) for r in rows) for rows in body["tabs"].values()):
            self.files[body["sheet"]]["tabs"] = copy.deepcopy(body["tabs"])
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


class Tracker:
    """Every route's work after sign-in, the verified email and the limits have been checked."""

    def __init__(self, google, store, share_with, today=utc_today):
        if not share_with:
            raise ValueError("Declare the address users share their tracker with")
        self.google, self.store, self.share_with, self.today = google, store, share_with, today
        self.locks: dict[str, asyncio.Lock] = {}
        self.releases: set = set()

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
            running = [t for t in getattr(self.google, "inflight", {}).get(sheet_id, ()) if not t.done()]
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
        """One batchGet of Daily and LifeBuckets, then page 25's checks. Returns (rows, open day)."""
        ranges = [DAILY_RANGE] if titles is not None and LIFEBUCKETS not in titles else [DAILY_RANGE, LIFEBUCKETS_RANGE]
        try:
            found = await self.google.read_ranges(sheet_id, ranges)
        except GoogleError as error:
            if error.status != 400:
                raise TrackerError("google_unavailable") from None
            try:
                titles = await self.google.tab_titles(sheet_id)
            except GoogleError:
                raise TrackerError("google_unavailable") from None
            raise TrackerError("setup_needed" if DAILY not in titles else "tab_missing" if LIFEBUCKETS not in titles
                               else "google_unavailable") from None
        rows = parse_daily(found[0])
        return rows, parse_lifebuckets(found[1]) if len(found) > 1 else None

    async def load(self, uid, email):
        sheet_id = await self.linked_sheet(uid, email)
        rows, day = await self.read(sheet_id)
        return {"openDay": day, "rows": public(rows), "readAt": now_iso()}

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
            answer = await self.google.write_cell(sheet_id, cell, value)
        except GoogleError as error:
            raise TrackerError(write_failure(error)) from None
        if answer.get("updatedRange") != cell or answer.get("updatedCells") != 1:
            raise TrackerError("google_unavailable")

    async def set_color(self, uid, email, item_id, field, expected, chosen, shown_day=None):
        sheet_id = await self.linked_sheet(uid, email)
        async with self.guarded(sheet_id):
            rows, day = await self.read(sheet_id)
            row = next((r for r in rows if r["itemId"] == item_id), None)
            if row is None or row[field] != expected or (field == "actionStatusDay" and (day is None or day != shown_day)):
                raise TrackerError("changed")
            cell = f"{DAILY}!{FIELD_COLUMNS[field]}{row['_row']}"
            await self._write(sheet_id, cell, COLOR_NUMBERS[chosen])
        return {"itemId": item_id, "field": field, "color": chosen, "writtenAt": now_iso()}

    async def open_day(self, uid, email, requested):
        sheet_id = await self.linked_sheet(uid, email)
        async with self.guarded(sheet_id):
            _, day = await self.read(sheet_id)
            if day is not None:
                return {"openDay": day}
            day = real_day(requested)
            if day is None or abs((date.fromisoformat(day) - self.today()).days) > 1:
                raise TrackerError("invalid_date")
            await self._write(sheet_id, f"{LIFEBUCKETS}!B1", day)
        return {"openDay": day}

    async def close_day(self, uid, email, shown_day):
        sheet_id = await self.linked_sheet(uid, email)
        async with self.guarded(sheet_id):
            _, day = await self.read(sheet_id)
            if day is None:
                return {"openDay": None}
            if day != shown_day:
                raise TrackerError("changed")
            try:
                await self.google.clear_ranges(sheet_id, [f"{DAILY}!F2:F{MAX_ROWS}"])
                await self.google.clear_cell(sheet_id, f"{LIFEBUCKETS}!B1")
            except GoogleError as error:
                raise TrackerError("unconfirmed" if error.timed_out else "close_incomplete") from None
        return {"openDay": None}


def write_failure(error):
    """A timed-out write may still land, so it is unconfirmed, not failed; a refusing 403 means view-only access."""
    if error.timed_out:
        return "unconfirmed"
    return "not_editor" if error.status == 403 and not error.rate_limited else "google_unavailable"


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
