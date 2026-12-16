"""Connecting a Drive root folder, uploading earlier snapshots, and Disconnect Google (05's page 26; UI model pages 16,
23 and 24; S012-AC03, AC04 and AC19).

Only allowlisted Google accounts connect: the consent start, the callback and setup answer not_invited otherwise and
create nothing. The consent runs through the integration component's code flow. The server-side folder browser picks
the root in My Drive. Setup lists the root's children, reuses a History folder, offers found trackers (choose-tracker)
or creates "LifeBuckets" from the starter and the browser's local tracker, never writes local work into a found file,
verifies the fingerprint, and only then switches the membership in one transaction. Snapshots go to History one at a
time, at most 10 a minute, found again by their tag on a retry. Disconnect revokes the grant and keeps the member.

SPRINT-013's flow (`gwi.flow == "constrained"`; 05's page 42) has no folder browser and never asks for full Drive. The
member shares a folder with the integration account and pastes its link; `check_link` says whether that worked; the
member approves drive.file; and setup runs the five binding checks before it makes anything, then continues as above.
"""
import hashlib
import json
import time
import xml.etree.ElementTree as ET
import zipfile
from collections import deque
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from server.gwi import FOLDER_MIME, PROOF_SCOPES, SHEET_MIME, GoogleError, GwiError
from server.gwi.drive import APP_TAG, MemberDrive, Principal
from server.gwi.folders import FOLDERS, DriveIdentity, FolderChecks, Registry
from server.gwi.sheets import MemberSheets
from server.membership import MemberError

STARTER = Path(__file__).resolve().parents[1] / "lifebuckets-master" / "lifebuckets-tracker-template-v1.xlsx"
XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
TRACKER_NAME, HISTORY_NAME = "LifeBuckets", "History"
SCHEMA_VERSION = 2
MAX_LOCAL_ROWS, MAX_LIFEBUCKETS_ROWS, MAX_CELL = 1000, 1012, 1000
SNAPSHOTS_PER_MINUTE = 10
PURPOSES = {"connect": ("local",), "reconnect": ("linked",), "folder": ("linked_no_folder",)}

ERRORS = {
    "not_invited": (403, "Google Drive isn't open to this account yet. You can keep working in this browser."),
    "grant_ended": (403, "Drive needs approval. Reconnect Google Drive to continue."),
    "outside_root": (403, "That file is outside your LifeBuckets folder."),
    "operation_not_allowed": (403, "LifeBuckets doesn't do that in your Drive."),
    "account_mismatch": (409, "That Google account isn't the one you signed in with."),
    "scope_missing": (409, "LifeBuckets needs access to Google Drive to connect a folder."),
    "consent_needed": (409, "Connect Google Drive again to finish."),
    "state_invalid": (400, "This connection expired. Start again."),
    "folder_invalid": (400, "Choose a folder in your My Drive."),
    # SPRINT-013's shared folder: one line for each check that can refuse it (server/gwi/folders.py).
    "folder_link_invalid": (400, "That isn't a Google Drive folder link. In Drive, open your folder and copy its link."),
    "folder_unreachable": (409, "LifeBuckets can't open that folder yet. Share it with the address above, then try again."),
    "not_a_folder": (422, "That link isn't a folder in My Drive. Use a folder you own, not a file or a shared drive."),
    "folder_not_editable": (409, "LifeBuckets can see that folder but can't add to it. Change its role to Editor, then try again."),
    "owner_unverified": (409, "LifeBuckets couldn't confirm who owns that folder. Try again."),
    "folder_not_owned": (403, "That folder belongs to another Google account. Use a folder you own."),
    "folder_claimed": (409, "That folder is already connected to another LifeBuckets account."),
    "folder_nested": (409, "That folder is inside one connected to another LifeBuckets account. Use a different folder."),
    "folder_contains_other": (409, "That folder holds one connected to another LifeBuckets account. Use a different folder."),
    "folder_too_large": (409, "That folder has too many folders inside it to check. Use one only for LifeBuckets."),
    "registry_unavailable": (503, "LifeBuckets is unavailable right now. Try again later."),
    "move_needed": (409, "This account was connected the old way. Close it from the account menu, then register again to "
                         "share a folder. Your files stay in Google Drive."),
    "choose_tracker": (409, "Choose a tracker, or create a new one."),
    "tracker_invalid": (422, "That spreadsheet isn't a LifeBuckets tracker."),
    "verify_failed": (502, "LifeBuckets couldn't check the new tracker, so nothing changed. Try again."),
    "not_linked": (409, "Connect a folder first."),
    "wrong_state": (409, "This step doesn't fit your account's state."),
    "rate_limited": (429, "Too many uploads. Wait a minute and try again."),
    "revoke_failed": (502, "Google didn't remove LifeBuckets' access, so nothing changed. Try again."),
    "invalid_request": (400, "Something went wrong. Reload and try again."),
    "google_unavailable": (502, "Google Drive is unavailable right now. Try again."),
    "unconfirmed": (502, "Google didn't answer in time. Try again."),
}


class SetupError(Exception):
    def __init__(self, code, **extra):
        super().__init__(code)
        self.code, self.extra = code, extra

    @classmethod
    def refused(cls, error, member):
        """A refusal of the integration component, with grant_ended's reason: disconnected after Disconnect Google,
        else ended, which is what Google's invalid_grant can tell (UI model page 23)."""
        if error.code == "grant_ended":
            return cls("grant_ended", reason=error.reason or ("disconnected" if member.get("disconnected") else "ended"))
        return cls(error.code if error.code in ERRORS else "google_unavailable")

    def body(self):
        status, message = ERRORS[self.code]
        return status, {"error": message, "code": self.code, **self.extra}


# ---- The starter, and fingerprints --------------------------------------------------------------------------------

_NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
       "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}


def _column(ref):
    letters = "".join(ch for ch in ref if ch.isalpha())
    index = 0
    for ch in letters:
        index = index * 26 + ord(ch.upper()) - 64
    return index - 1


def read_xlsx(data: bytes) -> dict:
    """Each tab's values, title to rows, from an .xlsx: shared and inline strings, numbers and booleans. Values only,
    with the standard library, so no new package is needed."""
    book = zipfile.ZipFile(BytesIO(data))
    shared = []
    if "xl/sharedStrings.xml" in book.namelist():
        for item in ET.fromstring(book.read("xl/sharedStrings.xml")).findall("m:si", _NS):
            shared.append("".join(t.text or "" for t in item.iter(f"{{{_NS['m']}}}t")))
    workbook = ET.fromstring(book.read("xl/workbook.xml"))
    targets = {rel.get("Id"): rel.get("Target") for rel in ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))}
    tabs = {}
    for sheet in workbook.find("m:sheets", _NS):
        target = targets[sheet.get(f"{{{_NS['r']}}}id")].lstrip("/")
        target = target if target.startswith("xl/") else "xl/" + target
        rows = []
        for row in ET.fromstring(book.read(target)).find("m:sheetData", _NS).findall("m:row", _NS):
            number = int(row.get("r")) - 1
            while len(rows) < number:
                rows.append([])
            cells = []
            for cell in row.findall("m:c", _NS):
                col, kind, raw = _column(cell.get("r")), cell.get("t"), cell.find("m:v", _NS)
                if kind == "s" and raw is not None:
                    value = shared[int(raw.text)]
                elif kind == "inlineStr":
                    value = "".join(t.text or "" for t in cell.iter(f"{{{_NS['m']}}}t"))
                elif kind == "b" and raw is not None:
                    value = raw.text == "1"
                elif raw is not None and raw.text not in (None, ""):
                    number_value = float(raw.text) if kind in (None, "n") else raw.text
                    value = int(number_value) if isinstance(number_value, float) and number_value.is_integer() else number_value
                else:
                    value = None
                while len(cells) < col:
                    cells.append(None)
                cells.append(value)
            while cells and cells[-1] in (None, ""):
                cells.pop()
            rows.append(cells)
        while rows and not rows[-1]:
            rows.pop()
        tabs[sheet.get("name")] = rows
    return tabs


@lru_cache(maxsize=2)
def starter_bytes(path=STARTER):
    return Path(path).read_bytes()


def starter(path=STARTER):
    """The starter's Daily rows and LifeBuckets block, which seed the browser's local store and lay out the Sheet."""
    tabs = read_xlsx(starter_bytes(path))
    return {"daily": tabs.get("Daily", [])[:MAX_LOCAL_ROWS],
            "lifebuckets": [row[:4] for row in tabs.get("LifeBuckets", [])[:MAX_LIFEBUCKETS_ROWS]]}


def _cell(value):
    if value is None:
        return ""
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, str):
        return value.strip()
    return value


def _rows(rows, width):
    found = [[_cell(v) for v in list(row)[:width]] for row in rows]
    for row in found:
        while row and row[-1] == "":
            row.pop()
    while found and not found[-1]:
        found.pop()
    return found


def fingerprint(daily, lifebuckets):
    """The values LifeBuckets relies on, Daily A:M and LifeBuckets A:D, as a SHA-256 over a canonical form."""
    canonical = json.dumps({"daily": _rows(daily, 13), "lifebuckets": _rows(lifebuckets, 4)}, sort_keys=True,
                           separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode()).hexdigest()


def valid_local(tracker):
    """The browser's local tracker as setup and snapshots carry it: Daily rows of up to 13 cells and LifeBuckets rows
    of up to 4, each cell a number, text of up to 1,000 characters, a boolean or null."""
    if not isinstance(tracker, dict) or set(tracker) != {"daily", "lifebuckets"}:
        return False
    for key, rows_max, width in (("daily", MAX_LOCAL_ROWS, 13), ("lifebuckets", MAX_LIFEBUCKETS_ROWS, 4)):
        rows = tracker[key]
        if not isinstance(rows, list) or not 0 < len(rows) <= rows_max:
            return False
        for row in rows:
            if not isinstance(row, list) or len(row) > width:
                return False
            for value in row:
                if value is not None and not isinstance(value, (bool, int, float, str)):
                    return False
                if isinstance(value, str) and len(value) > MAX_CELL:
                    return False
    return True


def copy_name(day, at):
    """The close copy's name in Pablo's brief: the day, then the UTC time, such as
    "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z"."""
    return f"{day} — LifeBuckets — {at.replace(':', '-')}"


# ---- The service --------------------------------------------------------------------------------------------------

class DriveSetup:
    """Connect Google Drive for a member. `gwi` carries the integration component: credentials, oauth, audit and the
    Drive and Sheets backends."""

    def __init__(self, membership, gwi, link_store=None, starter_path=STARTER, clock=time.time):
        self.membership, self.gwi, self.link_store, self.starter_path, self.clock = \
            membership, gwi, link_store, starter_path, clock
        self.uploads: dict[str, deque] = {}
        self.registry = Registry(membership.docs, FOLDERS)
        self.checks = FolderChecks(self.registry)

    @property
    def shares_folder(self):
        """SPRINT-013's flow: the member shares a folder and approves drive.file. Otherwise, SPRINT-012's full Drive."""
        return getattr(self.gwi, "flow", "legacy") == "constrained"

    def describe(self, answer):
        """What a registration answer adds for the page in SPRINT-013's flow: the flow, and, when Drive is open to the
        account, the address to share the folder with."""
        if not self.shares_folder:
            return answer
        return {**answer, "flow": "four_steps",
                **({"integrationAddress": self.gwi.account_address} if answer.get("driveAllowed") else {})}

    def _identities(self, uid):
        """The integration account's client and the member's own, for the binding checks."""
        return DriveIdentity(self.gwi.drive_api, self.gwi.account), \
            DriveIdentity(self.gwi.drive_api, lambda: self.gwi.credentials.access_token(uid))

    async def check_link(self, member, email, link):
        """POST /api/drive/folder: whether the pasted link names a folder LifeBuckets can open and edit, before the
        member approves anything. It answers no name and no owner, since a link doesn't prove whose folder it is."""
        await self._invited(email)
        if not self.shares_folder or member["state"] != "local":
            raise SetupError("wrong_state")
        try:
            await self.checks.shared(link, self._identities(member["uid"])[0])
        except GwiError as refused:
            raise SetupError.refused(refused, member) from None
        return {"shared": True}

    def principal(self, member, root_id=None):
        return Principal(member["uid"], member["regId"], root_id=root_id or member.get("rootId"),
                         tracker_id=member.get("trackerId") if member.get("trackerOutside") else None,
                         history_id=member.get("historyId"))

    def drive(self, principal):
        return MemberDrive(self.gwi.drive_api, self.gwi.credentials, self.gwi.audit, principal,
                           account=getattr(self.gwi, "account", None))   # SPRINT-013's routing, when constrained

    def sheets(self, drive):
        return MemberSheets(self.gwi.sheets_api, drive)

    async def _invited(self, email):
        if not await self.membership.allowed(email):
            raise SetupError("not_invited")

    async def connect_url(self, member, email, purpose, google=None):
        """Connect Google Drive's consent start: the allowlist first, then the code flow's URL."""
        if purpose not in PURPOSES:
            raise SetupError("invalid_request")
        await self._invited(email)
        if member["state"] not in PURPOSES[purpose]:
            raise SetupError("wrong_state")
        if not self.shares_folder:
            return {"url": await self.gwi.oauth.start(member["uid"], member["regId"], email, purpose=purpose)}
        if purpose == "folder" or purpose == "reconnect" and await self.registry.root_of(member["uid"]) is None:
            raise SetupError("move_needed")   # connected by SPRINT-012's flow: no shared folder to come back to
        if google is None and hasattr(self.gwi, "subject_for"):
            # Local runs sign in by password, so their token names no Google account; the stand-in consent answers as them.
            google, self.gwi.last_email = self.gwi.subject_for(email), email
        try:
            return {"url": await self.gwi.oauth.start(member["uid"], member["regId"], None, scopes=PROOF_SCOPES,
                                                      purpose=purpose, google=google)}
        except GwiError as refused:
            raise SetupError.refused(refused, member) from None

    async def callback(self, code, state, error=None):
        """Google's redirect to /api/drive/callback. Returns the outcome the page is sent back with."""
        try:
            if error is not None:
                await self.gwi.oauth.take_state(state)   # used up, and nothing stored
                return "denied"
            # By Google subject the answer carries no email to look up. The allowlist was asked when the consent started,
            # at most 10 minutes ago, and setup asks it again before anything is made.
            record = await self.gwi.oauth.callback(code, state, allow=None if self.shares_folder else self.membership.allowed)
        except GwiError as refused:
            return refused.code
        except (GoogleError, MemberError):
            return "google_unavailable"
        if record["purpose"] == "reconnect":
            try:
                await self.membership.update(record["uid"], record["regId"], disconnected=False)
            except MemberError:
                return "membership_changed"
        return "connected"

    async def folders(self, member, email, parent):
        await self._invited(email)
        if self.shares_folder:
            raise SetupError("operation_not_allowed")   # no Drive tree in SPRINT-013's flow
        try:
            found = await self.gwi_browser().folders(member["uid"], member["regId"], parent or "root")
        except GwiError as refused:
            raise SetupError.refused(refused, member) from None
        return {"parent": parent or "root", "folders": found}

    def gwi_browser(self):
        from server.gwi.drive import FolderBrowser
        return FolderBrowser(self.gwi.drive_api, self.gwi.credentials, self.gwi.audit)

    async def _root(self, member, folder_id):
        """The chosen root: a folder in the member's own My Drive, not trashed, not in a shared drive."""
        if not isinstance(folder_id, str) or not 1 <= len(folder_id) <= 200 or folder_id == "root":
            raise SetupError("folder_invalid")
        token = await self.gwi.credentials.access_token(member["uid"])
        try:
            meta = await self.gwi.drive_api.get(token, folder_id)
        except GoogleError:
            raise SetupError("folder_invalid") from None
        if meta.get("mimeType") != FOLDER_MIME or meta.get("driveId") or meta.get("trashed"):
            raise SetupError("folder_invalid")
        return meta

    async def _is_tracker(self, sheets, file):
        """A Sheet counts as a tracker when its Daily header passes S010-AC20's checks or it carries
        `lifebuckets.schema` (UI model page 24)."""
        from server.tracker import DAILY_HEADER, text
        try:
            if await sheets.schema(file["id"]) is not None:
                return True
            header, = await sheets.read_ranges(file["id"], ["Daily!A1:M1"])
        except (GoogleError, GwiError):
            return False
        cells = (header[0] if header else []) + [None] * 13
        return all(text(cells[i]) == label for i, label in DAILY_HEADER.items())

    async def _usable(self, member, file):
        """In SPRINT-013's flow, only a tracker the member's drive.file grant opens is offered: one LifeBuckets made.
        Close day copies the tracker on that grant, which another app's Sheet would refuse, so that one is left alone
        and a new tracker is made beside it, until the one-time copy of 05's page 49 is built."""
        if not self.shares_folder:
            return True
        try:
            await self.gwi.drive_api.get(await self.gwi.credentials.access_token(member["uid"]), file["id"])
            return True
        except GoogleError as error:
            if error.status in (403, 404):
                return False
            raise

    async def setup(self, member, email, folder_id=None, choice=None, local=None, link=None):
        """POST /api/drive/setup. Idempotent per regId: a retry finds its tagged History and tracker. SPRINT-013's flow
        takes the pasted link and never a folder ID, and binds the folder first: its five checks run here in full."""
        await self._invited(email)
        if member["state"] not in ("local", "linked_no_folder"):
            raise SetupError("wrong_state")
        if local is not None and not valid_local(local):
            raise SetupError("invalid_request")
        if choice is not None and not isinstance(choice, str):
            raise SetupError("invalid_request")
        if (link is not None) != self.shares_folder or (folder_id is None) != self.shares_folder:
            raise SetupError("invalid_request")
        if self.shares_folder and member["state"] != "local":
            raise SetupError("move_needed")
        try:
            if self.shares_folder:
                await self.gwi.credentials.access_token(member["uid"])   # no approval yet, or it ended: say so first
                bound = await self.checks.bind(member["uid"], member["regId"], link, *self._identities(member["uid"]))
                folder_id = bound["id"]
            return await self._setup(member, folder_id, choice, local)
        except GwiError as refused:
            raise SetupError.refused(refused, member) from None
        except GoogleError as error:
            raise SetupError("unconfirmed" if error.timed_out else "google_unavailable") from None

    async def _setup(self, member, folder_id, choice, local):
        if not self.shares_folder:
            await self._root(member, folder_id)   # the binding checks cover it in SPRINT-013's flow
        principal = self.principal({**member, "trackerOutside": False}, root_id=folder_id)
        drive = self.drive(principal)
        sheets = self.sheets(drive)
        children = await drive.children(folder_id)
        reg = member["regId"]
        ours = {(f.get("appProperties") or {}).get("role"): f for f in children
                if (f.get("appProperties") or {}).get(APP_TAG) == reg}
        history = ours.get("history") or next((f for f in children if f.get("mimeType") == FOLDER_MIME
                                               and f.get("name") == HISTORY_NAME), None)
        tracker_id, outside = None, False
        if member["state"] == "linked_no_folder":
            # D3: the tracker stays where it is, reached by its recorded ID; only History is made in the root.
            link = await self.link_store.get(member["uid"]) if self.link_store is not None else None
            if link is None:
                raise SetupError("not_linked")
            tracker_id, outside = link["sheetId"], True
        elif "tracker" in ours:
            tracker_id = ours["tracker"]["id"]
        else:
            found = [f for f in children if f.get("mimeType") == SHEET_MIME and await self._is_tracker(sheets, f)
                     and await self._usable(member, f)]
            if choice is None and found:
                raise SetupError("choose_tracker", trackers=[{"id": f["id"], "name": f.get("name", "")} for f in found])
            if choice not in (None, "new"):
                if choice not in {f["id"] for f in found}:
                    raise SetupError("tracker_invalid")
                tracker_id = choice   # the user's tap is the authorization; local work stays in the browser
            elif local is None:
                raise SetupError("invalid_request")
        if history is None:
            history = await drive.create(HISTORY_NAME, FOLDER_MIME, folder_id, {"role": "history"})
        elif (history.get("appProperties") or {}).get(APP_TAG) != reg:
            history = await drive.set_properties(history["id"], {APP_TAG: reg, "role": "history"})
        created = False
        if tracker_id is None or ("tracker" in ours and local is not None and member["state"] == "local"):
            if tracker_id is None:
                made = await drive.create(TRACKER_NAME, SHEET_MIME, folder_id, {"role": "tracker"},
                                          media=starter_bytes(self.starter_path), media_mime=XLSX_MIME)
                tracker_id, created = made["id"], True
            await self._write_local(sheets, tracker_id, local)
            if not await self._verify(sheets, tracker_id, local):
                raise SetupError("verify_failed")
        if outside:
            drive.p.tracker_id = tracker_id
        schema = await sheets.schema(tracker_id) if not outside else None
        await self.membership.update(member["uid"], reg, state="linked", rootId=folder_id, historyId=history["id"],
                                     trackerId=tracker_id, trackerOutside=outside, schema=schema or SCHEMA_VERSION,
                                     linkedAt=self.clock(), disconnected=False)
        return {"state": "linked", "rootId": folder_id, "historyId": history["id"], "trackerId": tracker_id,
                "created": created, "trackerOutside": outside}

    async def _write_local(self, sheets, sheet_id, local):
        """Lays the browser's tracker into a Sheet LifeBuckets made from the starter: Daily A:M and LifeBuckets A:D,
        extending the LifeBuckets grid to row 1012 and column D if needed, then the schema version."""
        grid = {tab["title"]: tab for tab in await sheets.sheet_grid(sheet_id)}
        if "Daily" not in grid or "LifeBuckets" not in grid:
            raise SetupError("verify_failed")
        from server.tracker import grid_rows
        daily, block = grid["Daily"], grid["LifeBuckets"]
        requests = []
        if block["rowCount"] < MAX_LIFEBUCKETS_ROWS:
            requests.append({"appendDimension": {"sheetId": block["sheetId"], "dimension": "ROWS",
                                                 "length": MAX_LIFEBUCKETS_ROWS - block["rowCount"]}})
        if block["columnCount"] < 4:
            requests.append({"appendDimension": {"sheetId": block["sheetId"], "dimension": "COLUMNS",
                                                 "length": 4 - block["columnCount"]}})
        rows = len(local["daily"])
        requests.append({"updateCells": {"range": {"sheetId": daily["sheetId"], "startRowIndex": 0,
            "endRowIndex": max(rows, 1), "startColumnIndex": 0, "endColumnIndex": 13}, "fields": "userEnteredValue",
            "rows": grid_rows([list(r) + [None] * (13 - len(r)) for r in local["daily"]])}})
        requests.append({"updateCells": {"range": {"sheetId": block["sheetId"], "startRowIndex": 0,
            "endRowIndex": MAX_LIFEBUCKETS_ROWS, "startColumnIndex": 0, "endColumnIndex": 4},
            "fields": "userEnteredValue", "rows": grid_rows([list(r) + [None] * (4 - len(r)) for r in local["lifebuckets"]])}})
        await sheets.batch_update(sheet_id, requests)
        await sheets.set_schema(sheet_id, SCHEMA_VERSION)

    async def _verify(self, sheets, sheet_id, local):
        daily, block = await sheets.read_ranges(sheet_id, ["Daily!A1:M1000", "LifeBuckets!A1:D1012"])
        return fingerprint(daily, block) == fingerprint(local["daily"], local["lifebuckets"])

    async def snapshot(self, member, email, snapshot):
        """POST /api/drive/snapshots: one earlier local day into History, at most 10 a minute, found again by its tag."""
        await self._invited(email)
        if member["state"] != "linked" or not member.get("historyId"):
            raise SetupError("not_linked")
        if not isinstance(snapshot, dict) or set(snapshot) != {"snapshotId", "day", "closedAt", "tracker"}:
            raise SetupError("invalid_request")
        sid, day, at = snapshot["snapshotId"], snapshot["day"], snapshot["closedAt"]
        if not (isinstance(sid, str) and 8 <= len(sid) <= 100 and isinstance(day, str) and len(day) == 10
                and isinstance(at, str) and len(at) <= 30) or not valid_local(snapshot["tracker"]):
            raise SetupError("invalid_request")
        now = self.clock()
        recent = self.uploads.setdefault(member["uid"], deque())
        while recent and recent[0] <= now - 60:
            recent.popleft()
        if len(recent) >= SNAPSHOTS_PER_MINUTE:
            raise SetupError("rate_limited")
        recent.append(now)
        try:
            drive = self.drive(self.principal(member))
            sheets = self.sheets(drive)
            found = await drive.children(member["historyId"], prop=("snapshot", sid))
            mine = [f for f in found if (f.get("appProperties") or {}).get(APP_TAG) == member["regId"]]
            if mine:
                file_id, created = mine[0]["id"], False
            else:
                made = await drive.create(copy_name(day, at), SHEET_MIME, member["historyId"],
                                          {"role": "snapshot", "snapshot": sid, "day": day},
                                          media=starter_bytes(self.starter_path), media_mime=XLSX_MIME)
                file_id, created = made["id"], True
                await self._write_local(sheets, file_id, snapshot["tracker"])
            verified = await self._verify(sheets, file_id, snapshot["tracker"])
            if not verified and not created:
                await self._write_local(sheets, file_id, snapshot["tracker"])   # ours: a half-written earlier try
                verified = await self._verify(sheets, file_id, snapshot["tracker"])
        except GwiError as refused:
            raise SetupError.refused(refused, member) from None
        except GoogleError as error:
            raise SetupError("unconfirmed" if error.timed_out else "google_unavailable") from None
        if not verified:
            raise SetupError("verify_failed")
        return {"snapshotId": sid, "fileId": file_id, "status": "done", "created": created}

    async def disconnect(self, member):
        """Disconnect Google (S012-AC19): revoke the grant, which ends every scope, forget the token, keep the member
        and every ID. No Drive file, folder or permission changes."""
        try:
            await self.gwi.credentials.revoke(member["uid"])
        except GwiError:
            raise SetupError("revoke_failed") from None
        await self.gwi.credentials.forget(member["uid"])
        await self.membership.update(member["uid"], member["regId"], disconnected=True)
        return {"disconnected": True, "state": member["state"]}
