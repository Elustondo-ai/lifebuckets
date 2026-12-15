"""SPRINT-013 phase 1: the experiment endpoint on deployed lifebuckets-dev (06's pages 18 to 26; 09's page 19).

It exists only while `LIFEBUCKETS_PROOF=on`, which the server accepts on lifebuckets-dev and in local runs only, and
it answers only the test accounts whose Firebase uids `LIFEBUCKETS_PROOF_UIDS` lists. Today's registration, Connect and
Close flows don't use it.

Two identities reach Drive, as Pablo decided on 13 December 2026: the dedicated integration account, through
impersonation, and the test account's own `drive.file` grant from a separate OAuth client that asks for `openid` and
`drive.file` only. Its consent returns to the static page `/proof-callback.html`, which posts the code here, so no code
reaches a request log. The callback ties the grant to the Firebase user by Google's subject ID, never by email: the
start reads it from the Firebase ID token's `google.com` identity claim, and the state keeps it (05's page 43).

Each run executes one scripted step and returns one row per Google call, which is also written as one log line: the
step, the identity, the call, the item's name, the status, Google's reason and a few capability fields. No token,
secret, code, email or file ID is logged or returned; `proof_items` keeps the names-to-IDs map on the server only.
"""
import hashlib
import json
import logging
import time
from collections import deque
from datetime import datetime, timezone
from urllib.parse import quote, urlencode

from server.gwi import (DOC_MIME, DRIVE_FILE_SCOPE, DRIVE_SCOPE, FOLDER_MIME, GOOGLE_STATUS, PROOF_SCOPES, SHEET_MIME,
                        GoogleError, GwiError)
from server.gwi.folders import EVIDENCE, FolderChecks, FolderRefused, Registry, RootGuard, parse_folder_link
from server.gwi.placement import CreateThenPlace

LOG = logging.getLogger("lifebuckets.proof")
FLAG = "LIFEBUCKETS_PROOF"
LIVE_PROJECT = "lifebuckets-dev"
SETTINGS = ("LIFEBUCKETS_PROOF_UIDS", "LIFEBUCKETS_INTEGRATION_ACCOUNT", "LIFEBUCKETS_PROOF_CLIENT_ID",
            "LIFEBUCKETS_PROOF_CLIENT_SECRET", "LIFEBUCKETS_PROOF_REDIRECT_URI", "LIFEBUCKETS_KMS_KEY")
REDIRECT = "https://lifebuckets-dev.web.app/proof-callback.html"
ITEMS = "proof_items"
CREDENTIALS = "proof_credentials"
EXPECTED_A = ("Existing Doc", "Existing Sheet", "Independent file", "Shortcut out", "Nested", "Nested Doc",
              "Later file", "Deep", "Deep Sheet")
CAP_FIELDS = ("canEdit", "canAddChildren", "canMoveItemWithinDrive", "canAddMyDriveParent", "canRemoveMyDriveParent")
MAX_BODY = 8192
DRIVE = "https://www.googleapis.com/drive/v3/files"
SHEETS = "https://sheets.googleapis.com/v4/spreadsheets"


def short_hash(value):
    return hashlib.sha256(str(value).encode()).hexdigest()[:8] if value else None


# ---- Google over REST, for the deployed run ----------------------------------------------------------------------

class GoogleRest:
    """The calls the experiments make, with a token from one identity. Built on the integration component's
    HttpClient, which keeps only the status and reason of a failure."""
    FIELDS = ("id,name,mimeType,trashed,driveId,parents,ownedByMe,isAppAuthorized,owners(permissionId),inheritedPermissionsDisabled,"
              "capabilities(" + ",".join(CAP_FIELDS) + "),shortcutDetails(targetId),permissions(id,role,type)")

    def __init__(self, http):
        self.http = http

    async def get(self, token, file_id, fields=None):
        return await self.http.request("GET", f"{DRIVE}/{quote(file_id, safe='')}", token=token,
                                       params={"fields": fields or self.FIELDS})

    async def children(self, token, parent_id, folders_only=False):
        q = f"'{parent_id}' in parents and trashed = false"
        if folders_only:
            q += f" and mimeType = '{FOLDER_MIME}'"
        found, page = [], None
        while True:
            params = {"q": q, "fields": f"nextPageToken,files({self.FIELDS})", "pageSize": 1000, "spaces": "drive"}
            if page:
                params["pageToken"] = page
            answer = await self.http.request("GET", DRIVE, token=token, params=params)
            found.extend(answer.get("files", []))
            page = answer.get("nextPageToken")
            if not page or len(found) >= 5000:
                return found

    async def list_all(self, token):
        answer = await self.http.request("GET", DRIVE, token=token,
                                         params={"fields": "files(mimeType)", "pageSize": 1000, "spaces": "drive"})
        files = answer.get("files", [])
        return {"files": len(files), "folders": sum(f.get("mimeType") == FOLDER_MIME for f in files)}

    async def about(self, token):
        return await self.http.request("GET", "https://www.googleapis.com/drive/v3/about", token=token,
                                       params={"fields": "user(permissionId)"})

    async def create(self, token, name, mime, parent_id):
        body = {"name": name, "mimeType": mime, **({"parents": [parent_id]} if parent_id else {})}
        return await self.http.request("POST", DRIVE, token=token, params={"fields": self.FIELDS}, json=body)

    async def copy(self, token, file_id, name, parent_id):
        return await self.http.request("POST", f"{DRIVE}/{quote(file_id, safe='')}/copy", token=token,
                                       params={"fields": self.FIELDS}, json={"name": name, "parents": [parent_id]})

    async def move(self, token, file_id, add_parent, remove_parents):
        return await self.http.request("PATCH", f"{DRIVE}/{quote(file_id, safe='')}", token=token, json={},
                                       params={"addParents": add_parent, "removeParents": ",".join(remove_parents),
                                               "fields": "id,parents"})

    async def share(self, token, file_id, address):
        return await self.http.request("POST", f"{DRIVE}/{quote(file_id, safe='')}/permissions", token=token,
                                       params={"sendNotificationEmail": "false", "fields": "id"},
                                       json={"type": "user", "role": "writer", "emailAddress": address})

    async def unshare(self, token, file_id, permission_id):
        return await self.http.request("DELETE", f"{DRIVE}/{quote(file_id, safe='')}/permissions/"
                                       f"{quote(permission_id, safe='')}", token=token)

    async def update_props(self, token, file_id, app=None, public=None):
        body = {k: v for k, v in (("appProperties", app), ("properties", public)) if v}
        return await self.http.request("PATCH", f"{DRIVE}/{quote(file_id, safe='')}", token=token,
                                       params={"fields": "id"}, json=body)

    async def read_props(self, token, file_id):
        return await self.get(token, file_id, "id,name,appProperties,properties")

    async def query_props(self, token, parent_id, key, value, public=False):
        bag = "properties" if public else "appProperties"
        q = f"'{parent_id}' in parents and {bag} has {{ key='{key}' and value='{value}' }}"
        answer = await self.http.request("GET", DRIVE, token=token, params={"q": q, "fields": "files(id)"})
        return len(answer.get("files", []))

    async def revisions(self, token, file_id):
        answer = await self.http.request("GET", f"{DRIVE}/{quote(file_id, safe='')}/revisions", token=token,
                                         params={"fields": "revisions(id)"})
        return len(answer.get("revisions", []))

    async def doc_append(self, token, file_id, text):
        return await self.http.request("POST", f"https://docs.googleapis.com/v1/documents/{quote(file_id, safe='')}"
                                       ":batchUpdate", token=token,
                                       json={"requests": [{"insertText": {"endOfSegmentLocation": {}, "text": text}}]})

    async def doc_text(self, token, file_id):
        doc = await self.http.request("GET", f"https://docs.googleapis.com/v1/documents/{quote(file_id, safe='')}",
                                      token=token, params={"fields": "body(content(paragraph(elements(textRun(content)))))"})
        return sum(len((e.get("textRun") or {}).get("content", "")) for b in doc.get("body", {}).get("content", [])
                   for e in (b.get("paragraph") or {}).get("elements", []))

    async def sheet_write(self, token, file_id, cell, value):
        return await self.http.request("PUT", f"https://sheets.googleapis.com/v4/spreadsheets/{quote(file_id, safe='')}"
                                       f"/values/{quote(cell, safe='')}", token=token, params={"valueInputOption": "RAW"},
                                       json={"range": cell, "majorDimension": "ROWS", "values": [[value]]})

    async def sheet_read(self, token, file_id, cells):
        answer = await self.http.request("GET", f"https://sheets.googleapis.com/v4/spreadsheets/"
                                         f"{quote(file_id, safe='')}/values/{quote(cells, safe='')}", token=token)
        return len(answer.get("values", []))


    # C4 (05's page 49): the tracker copy's calls. Grid reads name their paths in `fields`; exports stay in memory.

    async def sheets_get(self, token, file_id, fields):
        return await self.http.request("GET", f"{SHEETS}/{quote(file_id, safe='')}", token=token, params={"fields": fields})

    async def sheets_copy_to(self, token, source_id, sheet_id, target_id):
        return await self.http.request("POST", f"{SHEETS}/{quote(source_id, safe='')}/sheets/{int(sheet_id)}:copyTo",
                                       token=token, json={"destinationSpreadsheetId": target_id})

    async def sheets_batch(self, token, file_id, requests):
        return await self.http.request("POST", f"{SHEETS}/{quote(file_id, safe='')}:batchUpdate", token=token,
                                       json={"requests": requests})

    async def sheets_values(self, token, file_id, cells, rows):
        return await self.http.request("PUT", f"{SHEETS}/{quote(file_id, safe='')}/values/{quote(cells, safe='')}",
                                       token=token, params={"valueInputOption": "RAW"},
                                       json={"range": cells, "majorDimension": "ROWS", "values": rows})

    async def file_meta(self, token, file_id):
        return await self.get(token, file_id, "id,modifiedTime,size")

    async def comments_count(self, token, file_id):
        answer = await self.http.request("GET", f"{DRIVE}/{quote(file_id, safe='')}/comments", token=token,
                                         params={"fields": "comments(id)", "pageSize": 100})
        return len(answer.get("comments", []))

    async def import_formats(self, token):
        answer = await self.http.request("GET", "https://www.googleapis.com/drive/v3/about", token=token,
                                         params={"fields": "importFormats"})
        return answer.get("importFormats", {})

    async def export_xlsx(self, token, file_id):
        from server.gwi.sheet_copy import XLSX
        return await self.http.request("GET", f"{DRIVE}/{quote(file_id, safe='')}/export", token=token,
                                       params={"mimeType": XLSX}, raw=True)

    async def upload_sheet(self, token, name, parent_id, data):
        from server.gwi.sheet_copy import XLSX
        boundary = "lifebuckets-" + hashlib.sha256(data).hexdigest()[:24]
        metadata = {"name": name, "mimeType": SHEET_MIME, "parents": [parent_id]}
        body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(metadata)}\r\n"
                f"--{boundary}\r\nContent-Type: {XLSX}\r\n\r\n").encode() + data + f"\r\n--{boundary}--".encode()
        return await self.http.request("POST", "https://www.googleapis.com/upload/drive/v3/files", token=token,
                                       params={"uploadType": "multipart", "fields": self.FIELDS}, data=body,
                                       headers={"Content-Type": f"multipart/related; boundary={boundary}"})

    async def rename(self, token, file_id, name):
        return await self.http.request("PATCH", f"{DRIVE}/{quote(file_id, safe='')}", token=token,
                                       params={"fields": "id"}, json={"name": name})


class RestIdentity:
    """One identity over `GoogleRest`: every call takes a fresh token from `token`, the integration account's or the
    member's, and offers the same calls as the simulated identity."""

    def __init__(self, rest, token):
        self.rest, self.token = rest, token

    def __getattr__(self, name):
        method = getattr(self.rest, name)

        async def call(*args, item=None, **kwargs):
            return await method(await self.token(), *args, **kwargs)
        return call


# ---- rows and log lines -------------------------------------------------------------------------------------------

class GrantBound:
    """A simulated member identity that, like `RestIdentity`, first takes a token from the stored grant, so a local run
    refuses the member once the grant has ended (G3, G5, G6), as Google does (page 54, step 1b)."""

    def __init__(self, identity, token):
        self.identity, self.token = identity, token

    def __getattr__(self, name):
        method = getattr(self.identity, name)

        async def call(*args, **kwargs):
            await self.token()
            return await method(*args, **kwargs)
        return call


class Recorder:
    """The rows of one run, each also one log line. `history` is shared across runs, for the peak calls a minute
    per identity (06's F7, 11's Sheets quota finding)."""

    def __init__(self, step, history, clock):
        self.step, self.history, self.clock, self.rows = step, history, clock, []

    def row(self, who, api, item, status, reason=None, meta=None, note=None):
        found = {"at": datetime.fromtimestamp(self.clock(), timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                 "step": self.step, "identity": who, "api": api, "item": item, "status": status, "reason": reason}
        if isinstance(meta, dict):
            for key in ("ownedByMe", "isAppAuthorized"):
                if key in meta:
                    found[key] = meta[key]
            caps = meta.get("capabilities")
            if isinstance(caps, dict):
                found["capabilities"] = {k: caps[k] for k in CAP_FIELDS if k in caps}
        if note is not None:
            found["note"] = note
        LOG.info("proof step=%s identity=%s api=%s item=%s status=%s reason=%s fields=%s", self.step, who, api,
                 json.dumps(item), status, reason or "-",
                 json.dumps({k: found[k] for k in ("ownedByMe", "isAppAuthorized", "capabilities", "note") if k in found}))
        self.rows.append(found)
        self.history.append((self.clock(), who, api))

    def note(self, text, **facts):
        self.row("endpoint", "note", None, None, note={"text": text, **facts})


class Recorded:
    """An identity whose every call is recorded as a row, its failures included."""

    def __init__(self, client, who, recorder):
        self.client, self.who, self.recorder = client, who, recorder

    def __getattr__(self, name):
        method = getattr(self.client, name)

        async def call(*args, item=None, **kwargs):
            GOOGLE_STATUS.set(None)
            try:
                result = await method(*args, item=item, **kwargs)
            except GoogleError as error:
                self.recorder.row(self.who, name, item, error.status, error.reason)
                raise
            except GwiError as refused:   # the grant's token refused before any call, e.g. grant_ended after G3
                self.recorder.row(self.who, name, item, None, refused.code)
                raise
            self.recorder.row(self.who, name, item, GOOGLE_STATUS.get() or 200, None,
                              result if isinstance(result, dict) else None,
                              result if isinstance(result, int) and not isinstance(result, bool) else None)
            return result
        return call


def peak_per_minute(history, who, prefix=""):
    times = sorted(t for t, w, api in history if w == who and api.startswith(prefix))
    best, start = 0, 0
    for end, t in enumerate(times):
        while t - times[start] > 60:
            start += 1
        best = max(best, end - start + 1)
    return best


# ---- the experiments ----------------------------------------------------------------------------------------------

class ProofError(Exception):
    def __init__(self, code, status=409):
        super().__init__(code)
        self.code, self.status = code, status


STEPS = {
    "bind": "Register a folder by its link (F4, F6)", "aside": "Set my registration aside or restore it (F6)",
    "root": "Check my root again (F6, G1)", "discover": "Discover my folder (A, F6)",
    "A": "Discovery", "B": "Edit existing files", "C1": "Create in the folder", "C5": "Properties across identities",
    "D1": "Create in Nested", "D3": "Make a subfolder with a Sheet", "D4": "Account makes a folder",
    "D4b": "Account makes a Sheet (expects storageQuotaExceeded)",
    "D5": "Move into Nested", "D6": "List what D made", "E1": "Account works offline", "E2": "Mint a member token",
    "E3": "Create with it", "F1": "Ask for an outside file", "F2": "Follow the shortcut out", "F3": "Ask for the moved file",
    "F5": "Five requests to the check", "G1": "Account after unsharing", "G2": "Account removes its own share",
    "G3": "Revoke the first grant", "G4": "New grant reaches old files", "G5": "Refresh after removal in Google",
    "G6": "Both paths after removal", "C6": "Create, then place", "C3": "LifeBuckets makes the folder",
    "C3-list": "List the app folder", "C3-create": "Create in dragged folders", "name": "Name an outside item by its link",
    "C4b": "Copy the adopted tracker tab by tab", "C4c": "Copy it through xlsx (only if C4b fails)",
    "C4d": "Rebuild it (only if both fail)",
    "T19": "Limited-access folder: listed, opened, inherited access, in my items",
}


class Proof:
    """The runner: identities, the per-member items map and every step. `simulated` is a `SimulatedProofDrive` for
    local runs; the deployed run passes `rest` and the integration account instead."""

    def __init__(self, docs, credentials, second, oauth, oauth_second, testers, account=None, rest=None,
                 simulated=None, clock=time.time, sim_emails=None):
        self.sim_emails = sim_emails if sim_emails is not None else {}
        self.docs, self.credentials, self.second = docs, credentials, second
        self.oauth, self.oauth_second, self.testers = oauth, oauth_second, frozenset(testers)
        self.account_tokens, self.rest, self.simulated, self.clock = account, rest, simulated, clock
        self.registry = Registry(docs)
        self.checks, self.guard = FolderChecks(self.registry), RootGuard(self.registry)
        self.history = deque(maxlen=10000)
        self.subject_checks = {}   # uid -> {grant: {"claimSub": bool, "claimRecorded": bool | None}}, never values
        for manager in (oauth, oauth_second):
            manager.observe = self.observe_subject
        address = simulated.account if simulated is not None else account.account
        self.placement = CreateThenPlace(docs, address, clock=clock)

    # identities

    def _account(self):
        if self.simulated is not None:
            return self.simulated.identity("account")
        return RestIdentity(self.rest, self.account_tokens.access_token)

    def _member(self, uid, email, store=None):
        store = store or self.credentials

        async def token():
            return await store.access_token(uid)
        if self.simulated is not None:   # a local run needs the stored grant too, as the deployed run does (step 1b)
            return GrantBound(self.simulated.identity(email), token)
        return RestIdentity(self.rest, token)

    # the items map, on the server only

    def _key(self, uid):
        return hashlib.sha256(f"items:{uid}".encode()).hexdigest()

    async def _items(self, uid):
        return await self.docs.get(ITEMS, self._key(uid)) or {"uid": uid, "known": {}, "named": {}, "marks": {}}

    async def _save(self, uid, items):
        await self.docs.put(ITEMS, self._key(uid), items)

    @staticmethod
    def _id(items, name):
        for file_id, info in items["known"].items():
            if info["name"] == name:
                return file_id
        return items["named"].get(name)

    def _need(self, items, name):
        found = self._id(items, name)
        if found is None:
            raise ProofError("item_unknown", 409)
        return found

    # routes' work

    async def status(self, uid):
        items = await self._items(uid)
        return {"enabled": True, "consented": await self.credentials.has(uid), "second": await self.second.has(uid),
                "root": items.get("rootName"), "items": sorted({v["name"] for v in items["known"].values()}),
                "named": sorted(items["named"]), "steps": [{"id": k, "label": v} for k, v in STEPS.items()],
                "evidence": list(EVIDENCE), "subjectCheck": self.subject_checks.get(uid, {}),
                "peaks": {"accountSheetsPerMinute": peak_per_minute(self.history, "account", "sheet"),
                          "accountCallsPerMinute": peak_per_minute(self.history, "account")}}

    async def start(self, uid, reg_id, email, second=False, google=None):
        """`google` is the start token's single Google identity claim (05's page 43). A local run signs in by email and
        password, so its token has none: it uses the simulated subject of the account that starts instead."""
        manager = self.oauth_second if second else self.oauth
        # A local run's stand-in consent needs to know who consents; the deployed run sends no email to Google.
        if self.simulated is not None:
            from server.gwi.simulated import subject_for
            self.sim_emails[uid] = email
            google = subject_for(email) if email else None
        return await manager.start(uid, reg_id, email if self.simulated is not None else None, scopes=PROOF_SCOPES,
                                   purpose="proof2" if second else "proof", google=google)

    def observe_subject(self, uid, purpose, facts):
        """06's open item from finding 1: whether the start's claim equals the OAuth `sub` and the recorded subject.
        Booleans only, in a log line and the status; the values are never kept."""
        grant = "2" if purpose == "proof2" else "1"
        self.subject_checks.setdefault(uid, {})[grant] = dict(facts)
        word = {True: "true", False: "false", None: "none"}
        LOG.info("proof step=subject grant=%s claim_sub=%s claim_recorded=%s", grant, word[facts["claimSub"]],
                 word[facts["claimRecorded"]])

    async def sweep(self, uid):
        """Deletes the member's expired consent states at their next request (05's page 43)."""
        from server.gwi.oauth import sweep_states
        await sweep_states(self.docs, uid, self.clock())

    async def callback(self, code, state, error=None):
        from server.gwi.oauth import STATES, state_key
        if not isinstance(state, str) or not 16 <= len(state) <= 128:
            return "state_invalid"
        record = await self.docs.get(STATES, state_key(state))
        manager = self.oauth_second if (record or {}).get("purpose") == "proof2" else self.oauth
        try:
            if error is not None:
                await manager.take_state(state)
                return "denied"
            await manager.callback(code, state)
        except GwiError as refused:
            return refused.code
        except GoogleError:
            return "google_unavailable"
        return "connected"

    async def disconnect(self, uid, which=1):
        store = self.second if which == 2 else self.credentials
        try:
            outcome = await store.revoke(uid)
        except GwiError as refused:
            raise ProofError(refused.code, 502) from None
        await store.forget(uid)
        return {"revoked": outcome}

    async def run(self, uid, reg_id, email, step, given=None, switches=None):
        if step not in STEPS:
            raise ProofError("step_unknown", 400)
        given, switches = given or {}, switches or {}
        rec = Recorder(step, self.history, self.clock)
        ctx = {"uid": uid, "reg": reg_id, "email": email, "rec": rec, "given": given, "switches": switches,
               "account": Recorded(self._account(), "account", rec),
               "member": Recorded(self._member(uid, email), "member", rec),
               "member2": Recorded(self._member(uid, email, self.second), "member-2", rec),
               "items": await self._items(uid)}
        handler = getattr(self, "_step_" + step.replace("-", "_"))
        try:
            extra = await handler(ctx) or {}
        except ProofError:
            raise
        except FolderRefused as refused:
            extra = {"verdict": refused.code, "checks": refused.checks}
        except GwiError as refused:
            extra = {"verdict": refused.code}
        except GoogleError as error:
            extra = {"verdict": "google_refused", "status": error.status, "reason": error.reason}
        await self._save(uid, ctx["items"])
        return {"step": step, "rows": rec.rows, **extra}

    async def _root(self, ctx):
        return await self.guard.root(ctx["uid"], ctx["account"])

    async def _try(self, coro):
        try:
            return await coro
        except GoogleError as error:
            return error

    async def _reach(self, coro):
        """`_try` that also keeps a grant refusal (grant_ended after G3), for the G steps that run after a revoke: the
        step records that identity as not reached instead of losing its map (06's page 27, day 2)."""
        try:
            return await coro
        except (GoogleError, GwiError) as error:
            return error

    @staticmethod
    def _why(result):
        """The reason a `_reach` failed: Google's reason (or status), or the grant refusal's code; None on success."""
        if isinstance(result, GwiError):
            return result.code
        if isinstance(result, GoogleError):
            return result.reason or (str(result.status) if result.status else None)
        return None

    # registration and the check (F4, F6)

    async def _step_bind(self, ctx):
        limit = ctx["switches"].get("scanLimit")
        withhold = ctx["switches"].get("withhold")
        if withhold is not None and withhold not in EVIDENCE:
            raise ProofError("invalid_request", 400)
        bound = await self.checks.bind(ctx["uid"], ctx["reg"], ctx["given"].get("link"), ctx["account"], ctx["member"],
                                       withhold=withhold, scan_limit=limit if isinstance(limit, int) and limit > 0 else None)
        ctx["items"]["rootName"] = bound["name"]
        ctx["items"]["known"] = await self.guard.discover(ctx["uid"], await self._root(ctx), ctx["account"])
        return {"verdict": "registered", "checks": bound["checks"], "found": len(ctx["items"]["known"])}

    async def _step_aside(self, ctx):
        await self.registry.set_aside(ctx["uid"], bool(ctx["switches"].get("aside")))
        return {"verdict": "aside" if ctx["switches"].get("aside") else "restored"}

    async def _step_root(self, ctx):
        await self._root(ctx)
        return {"verdict": "root_ok"}

    async def _step_discover(self, ctx):
        ctx["items"]["known"] = await self.guard.discover(ctx["uid"], await self._root(ctx), ctx["account"])
        return {"verdict": "discovered", "found": len(ctx["items"]["known"])}

    async def _step_name(self, ctx):
        """Records an item outside the root by its pasted link, under a name, for F1, F5 and the like. It never
        enters the tenant map."""
        from server.gwi.folders import _ID
        import re
        text, name = ctx["given"].get("link"), ctx["given"].get("name")
        found = parse_folder_link(text) or (re.search(rf"/d/({_ID})", text or "") or [None, None])[1]
        if not found or not isinstance(name, str) or not 1 <= len(name) <= 60:
            raise ProofError("invalid_request", 400)
        ctx["items"]["named"][name] = found
        return {"verdict": "named"}

    # A to D (06's page 19)

    async def _step_A(self, ctx):
        acc, root = ctx["account"], await self._root(ctx)
        known = ctx["items"]["known"] = await self.guard.discover(ctx["uid"], root, acc)
        names = {v["name"] for v in known.values()}
        for name, call in (("Existing Doc", "doc_text"), ("Existing Sheet", "sheet_read"), ("Independent file", "get")):
            file_id = self._id(ctx["items"], name)
            if file_id:
                await self._try(getattr(acc, call)(file_id, *(("A1:Z50",) if call == "sheet_read" else ()), item=name))
        owner = await acc.get(root, "owners(permissionId,emailAddress)", item="root owner")
        visible = await self._try(acc.list_all(item="unfiltered list"))
        return {"verdict": "pass" if set(EXPECTED_A) <= names and "Private Doc" not in names else "fail",
                "missing": sorted(set(EXPECTED_A) - names),
                "ownerEmailVisible": any("emailAddress" in o for o in owner.get("owners", [])),
                "unfilteredList": visible if isinstance(visible, dict) else None}

    async def _step_B(self, ctx):
        acc, items = ctx["account"], ctx["items"]
        doc, sheet = self._need(items, "Existing Doc"), self._need(items, "Existing Sheet")
        before = {n: (await acc.get(i, "owners(permissionId)", item=n), await self._try(acc.revisions(i, item=n)))
                  for n, i in (("Existing Doc", doc), ("Existing Sheet", sheet))}
        await acc.doc_append(doc, "\nLifeBuckets proof B\n", item="Existing Doc")
        await acc.sheet_write(sheet, "Z1", "LifeBuckets proof B", item="Existing Sheet")
        result = {}
        for name, file_id in (("Existing Doc", doc), ("Existing Sheet", sheet)):
            after = await acc.get(file_id, "owners(permissionId)", item=name)
            owner_before = [o.get("permissionId") for o in before[name][0].get("owners", [])]
            owner_after = [o.get("permissionId") for o in after.get("owners", [])]
            result[name] = {"ownerBefore": short_hash(owner_before), "ownerAfter": short_hash(owner_after),
                            "ownerUnchanged": owner_before == owner_after,
                            "revisionsBefore": before[name][1] if isinstance(before[name][1], int) else None,
                            "revisionsAfter": await self._try(acc.revisions(file_id, item=name))}
        return {"verdict": "pass" if all(r["ownerUnchanged"] for r in result.values()) else "fail", "files": result}

    async def _create(self, ctx, who, name, mime, parent_id):
        made = await ctx[who].create(name, mime, parent_id, item=name)
        ctx["items"]["known"][made["id"]] = {"name": name, "mimeType": mime, "parent": parent_id, "shortcut": None}
        return made

    async def _step_C1(self, ctx):
        root, acc, member = await self._root(ctx), ctx["account"], ctx["member"]
        await self._try(member.get(root, item="root, as the grant sees it"))
        made = {}
        for name, mime in (("C1 Doc", DOC_MIME), ("C1 Sheet", SHEET_MIME), ("Moved Doc", DOC_MIME)):
            result = await self._try(self._create(ctx, "member", name, mime, root))
            made[name] = result if isinstance(result, dict) else None
        if not made["C1 Doc"] or not made["C1 Sheet"]:
            return {"verdict": "fail", "note": "drive.file could not create in the registered folder (C1)"}
        listed = {c.get("name") for c in await acc.children(root, item="root")}
        await acc.doc_append(made["C1 Doc"]["id"], "\nedited by the account\n", item="C1 Doc")
        await acc.sheet_write(made["C1 Sheet"]["id"], "A1", "edited by the account", item="C1 Sheet")
        owned = all(made[n].get("ownedByMe") is True for n in ("C1 Doc", "C1 Sheet"))
        return {"verdict": "pass" if owned and {"C1 Doc", "C1 Sheet"} <= listed else "fail", "ownedByMember": owned}

    async def _step_C5(self, ctx):
        acc, member, items = ctx["account"], ctx["member"], ctx["items"]
        root, doc, sheet = await self._root(ctx), self._need(items, "C1 Doc"), self._need(items, "C1 Sheet")
        seen = {}
        for public in (False, True):
            label = "properties" if public else "appProperties"
            bag = {"public": {"lbProof": "member"}} if public else {"app": {"lbProof": "member"}}
            await member.update_props(doc, item="C1 Doc", **bag)
            read = await self._try(acc.read_props(doc, item="C1 Doc"))
            queried = await self._try(acc.query_props(root, "lbProof", "member", public=public, item="root"))
            bag = {"public": {"lbProof": "account"}} if public else {"app": {"lbProof": "account"}}
            await self._try(acc.update_props(sheet, item="C1 Sheet", **bag))
            read_back = await self._try(member.read_props(sheet, item="C1 Sheet"))
            seen[label] = {
                "accountSeesMembers": isinstance(read, dict) and (read.get(label) or {}).get("lbProof") == "member",
                "accountQueryFinds": isinstance(queried, int) and queried > 0,
                "memberSeesAccounts": isinstance(read_back, dict) and (read_back.get(label) or {}).get("lbProof") == "account"}
        return {"verdict": "recorded", "crossing": seen}

    async def _step_D1(self, ctx):
        made = await self._try(self._create(ctx, "member", "D1 Doc", DOC_MIME, self._need(ctx["items"], "Nested")))
        return {"verdict": "recorded", "created": isinstance(made, dict)}

    async def _step_D3(self, ctx):
        root = await self._root(ctx)
        folder = await self._try(self._create(ctx, "member", "D3 folder", FOLDER_MIME, root))
        if not isinstance(folder, dict):
            return {"verdict": "fail"}
        sheet = await self._try(self._create(ctx, "member", "D3 Sheet", SHEET_MIME, folder["id"]))
        reached = isinstance(sheet, dict) and isinstance(await self._try(ctx["account"].get(sheet["id"], item="D3 Sheet")),
                                                          dict)
        return {"verdict": "pass" if reached and folder.get("ownedByMe") and sheet.get("ownedByMe") else "fail"}

    async def _step_D4(self, ctx):
        made = await self._try(ctx["account"].create("D4 folder", FOLDER_MIME, await self._root(ctx), item="D4 folder"))
        return {"verdict": "recorded", "accountCreated": isinstance(made, dict)}

    async def _step_D4b(self, ctx):
        """06's D4b (00, 15 Dec): one files.create of a Sheet by the account in the root, to test that it can own no file.
        Any refusal passes, with its status and reason. A success is a finding: the Sheet is recorded and kept, and is
        trashed only once 00 confirms Pablo's yes, never by this step."""
        made = await self._try(ctx["account"].create("D4b Sheet", SHEET_MIME, await self._root(ctx), item="D4b Sheet"))
        if isinstance(made, GoogleError):
            return {"verdict": "pass", "status": made.status, "reason": made.reason}
        ctx["items"]["known"][made["id"]] = {"name": "D4b Sheet", "mimeType": SHEET_MIME,
                                             "parent": await self._root(ctx), "shortcut": None}
        return {"verdict": "finding", "accountCreated": True, "ownedByMe": made.get("ownedByMe"), "trashed": False,
                "note": "The account owns a file in the root. Trashing it needs Pablo's yes, through 00."}

    async def _step_D5(self, ctx):
        items, nested = ctx["items"], self._need(ctx["items"], "Nested")
        root = await self._root(ctx)
        outcome = {}
        for who, name in (("account", "Existing Doc"), ("member", "C1 Doc")):
            file_id = self._need(items, name)
            await self._try(ctx[who].get(file_id, item=name))
            moved = await self._try(ctx[who].move(file_id, nested, [root], item=name))
            outcome[who] = isinstance(moved, dict)
            if outcome[who]:
                items["known"][file_id]["parent"] = nested
                outcome[who + "StillReaches"] = isinstance(await self._try(ctx["account"].get(file_id, item=name)), dict)
        return {"verdict": "recorded", "moved": outcome}

    async def _step_D6(self, ctx):
        known = await self.guard.discover(ctx["uid"], await self._root(ctx), ctx["account"])
        ctx["items"]["known"].update(known)
        names = {v["name"] for v in known.values()}
        return {"verdict": "recorded", "found": sorted(names & {"D1 Doc", "D3 folder", "D3 Sheet", "D4 folder"})}

    # E (06's page 20)

    async def _step_E1(self, ctx):
        root = await self._root(ctx)
        await ctx["account"].children(root, item="root")
        await ctx["account"].sheet_write(self._need(ctx["items"], "Existing Sheet"), "Z2", "LifeBuckets proof E1",
                                         item="Existing Sheet")
        return {"verdict": "pass"}

    async def _step_E2(self, ctx):
        self.credentials.forget_cached(ctx["uid"])   # the instance's memory never answers E2: Google must mint
        try:
            await self.credentials.access_token(ctx["uid"])
        except GwiError as refused:
            return {"verdict": "fail", "reason": refused.reason or refused.code}
        facts = dict(self.credentials.evidence.get(ctx["uid"], {}))
        ctx["rec"].note("token minted on the server from the stored grant", minted=facts.get("minted"),
                        scopes=facts.get("scopes"))
        await ctx["member"].about(item="token check")
        record = await self.docs.get(CREDENTIALS, self._grant_id(ctx["uid"]))
        since = round(self.clock() - record["savedAt"]) if record else None
        return {"verdict": "pass" if facts.get("minted") and facts.get("scopes") == sorted(PROOF_SCOPES) else "fail",
                "mintedOnServer": facts.get("minted"), "earlierExpired": facts.get("previousExpired"),
                "secondsSinceConsent": since, "scopes": facts.get("scopes")}

    def _grant_id(self, uid):
        from server.gwi.credentials import record_id
        return record_id(uid, self.credentials.kind)

    async def _step_E3(self, ctx):
        made = await self._try(self._create(ctx, "member", "E3 Sheet", SHEET_MIME, await self._root(ctx)))
        return {"verdict": "pass" if isinstance(made, dict) and made.get("ownedByMe") else "fail"}

    # F (06's page 20)

    async def _step_F1(self, ctx):
        private = self._need(ctx["items"], "Private Doc")
        results = {who: isinstance(await self._try(ctx[who].get(private, item="Private Doc")), dict)
                   for who in ("account", "member")}
        return {"verdict": "pass" if not any(results.values()) else "fail", "reached": results}

    async def _step_F2(self, ctx):
        shortcut = await ctx["account"].get(self._need(ctx["items"], "Shortcut out"), item="Shortcut out")
        target = (shortcut.get("shortcutDetails") or {}).get("targetId")
        reached = {}
        for who in ("account", "member"):
            reached[who] = bool(target) and isinstance(await self._try(ctx[who].get(target, item="shortcut target")), dict)
        if target:
            ctx["items"]["named"]["Shortcut target"] = target
        return {"verdict": "pass" if not any(reached.values()) else "fail", "reached": reached}

    async def _mark(self, ctx, name):
        marks = ctx["items"].setdefault("marks", {})
        marks.setdefault(name, self.clock())
        return round(self.clock() - marks[name])

    async def _step_F3(self, ctx):
        moved = self._id(ctx["items"], "Moved Doc")
        if moved is None:
            raise ProofError("item_unknown")
        seconds = await self._mark(ctx, "F3")
        # Pablo's Q9b: nothing is read outside the registered folder, so the member's grant doesn't try the moved file.
        account = isinstance(await self._try(ctx["account"].get(moved, item="Moved Doc")), dict)
        try:
            await self.guard.inside(ctx["uid"], await self._root(ctx), moved, ctx["account"], ctx["items"]["known"],
                                    item="Moved Doc")
            check = "accepted"
        except GwiError:
            check = "refused"
            ctx["items"]["known"].pop(moved, None)
            ctx["items"]["named"]["Moved Doc"] = moved
        return {"verdict": "refused" if check == "refused" and not account else "still_reached",
                "secondsSinceFirstTry": seconds, "accountReaches": account, "check": check}

    async def _step_F5(self, ctx):
        root = await self._root(ctx)
        verdicts = {}
        names = ("Private Doc", "LB013-private", "Shortcut target", "Moved Doc", "T2 Sheet")
        for name in names:
            file_id = self._id(ctx["items"], name)
            before = len(ctx["rec"].rows)
            try:
                if name == "LB013-private":
                    if file_id not in ctx["items"]["known"]:
                        raise GwiError("outside_root")
                else:
                    await self.guard.inside(ctx["uid"], root, file_id, ctx["account"], ctx["items"]["known"], item=name)
                verdicts[name] = {"verdict": "accepted"}
            except GwiError as refused:
                verdicts[name] = {"verdict": refused.code, "googleCalls": len(ctx["rec"].rows) - before}
        refused_all = all(v["verdict"] == "outside_root" and v.get("googleCalls") == 0 for v in verdicts.values())
        return {"verdict": "pass" if refused_all else "fail", "requests": verdicts}

    # G (06's page 23)

    async def _step_G1(self, ctx):
        seconds = await self._mark(ctx, "G1")
        root_id = await self.registry.root_of(ctx["uid"])
        reached = {name: isinstance(await self._try(ctx["account"].get(file_id, item=name)), dict)
                   for name, file_id in (("root", root_id), ("Existing Doc", self._id(ctx["items"], "Existing Doc")))
                   if file_id}
        try:
            await self._root(ctx)
            state = "shared"
        except GwiError as refused:
            state = refused.code
        return {"verdict": "stopped" if not any(reached.values()) else "still_reached", "secondsSinceFirstTry": seconds,
                "reached": reached, "rootState": state}

    async def _step_G2(self, ctx):
        root_id = await self.registry.root_of(ctx["uid"])
        me = await ctx["account"].about(item="account")
        mine = (me.get("user") or {}).get("permissionId")
        meta = await ctx["account"].get(root_id, "permissions(id,role,type)", item="root sharing")
        own = [p["id"] for p in meta.get("permissions") or [] if p.get("id") == mine or
               (isinstance(p.get("id"), str) and mine and p["id"].startswith(mine))]
        if not own:
            return {"verdict": "recorded", "removed": False, "note": "the account's own entry wasn't listed"}
        removed = await self._try(ctx["account"].unshare(root_id, own[0], item="root sharing"))
        return {"verdict": "recorded", "removed": not isinstance(removed, GoogleError)}

    async def _refresh_with(self, ctx, store, label):
        store.forget_cached(ctx["uid"])
        try:
            await store.access_token(ctx["uid"])
            ctx["rec"].note("refresh", grant=label, outcome="ok")
            return "ok"
        except GwiError as refused:
            ctx["rec"].note("refresh", grant=label, outcome=refused.reason or refused.code)
            return refused.reason or refused.code

    async def _step_G3(self, ctx):
        revoked = await self._try(self.credentials.revoke(ctx["uid"]))
        first = await self._refresh_with(ctx, self.credentials, "first")
        second = await self._refresh_with(ctx, self.second, "second") if await self.second.has(ctx["uid"]) else None
        # After G1 unshares the root, `_root` itself may refuse; the revoke has already happened, so keep the result.
        made = await self._reach(self._created_in_root(ctx, "G3 Doc", DOC_MIME))
        return {"verdict": "pass" if first != "ok" else "fail", "revoked": revoked if isinstance(revoked, str) else None,
                "firstRefresh": first, "secondRefresh": second, "createdAfterRevoke": isinstance(made, dict),
                "createdAfterRevokeReason": self._why(made)}   # folder_unshared after G1, grant_ended otherwise

    async def _created_in_root(self, ctx, name, mime):
        try:
            root = await self._root(ctx)
        except (GwiError, ProofError) as refused:
            raise GoogleError(None, getattr(refused, "code", "root_unreachable")) from None
        return await self._create(ctx, "member", name, mime, root)

    async def _step_G4(self, ctx):
        found = {name: isinstance(await self._reach(ctx["member"].get(self._need(ctx["items"], name), item=name)), dict)
                 for name in ("C1 Doc", "C1 Sheet") if self._id(ctx["items"], name)}
        return {"verdict": "recorded", "reached": found}

    async def _step_G5(self, ctx):
        outcome = await self._refresh_with(ctx, self.credentials, "first")
        return {"verdict": "pass" if outcome != "ok" else "fail", "refresh": outcome}

    async def _step_G6(self, ctx):
        reached = {}
        for who in ("account", "member"):
            for name in ("Existing Doc", "C1 Doc"):
                file_id = self._id(ctx["items"], name)
                if file_id:
                    reached[f"{who}:{name}"] = isinstance(await self._reach(ctx[who].get(file_id, item=name)), dict)
        return {"verdict": "pass" if not any(reached.values()) else "fail", "reached": reached}

    # T19 (06's page 29; 05's pages 44 and 45): a limited-access folder another person makes in the member's root

    async def _step_T19(self, ctx):
        """Booleans only, for the items named "T19 folder" and "T19 Doc": whether the account's listing of the root
        shows the folder, whether the account opens each, whether its inherited access reads off (None if unreadable),
        and whether it is in the member's discovered items. Pass: neither is in the member's items."""
        listed = await self._reach(ctx["account"].children(await self._root(ctx), item="T19 listing"))
        listed_ids = {c.get("id") for c in listed} if isinstance(listed, list) else None
        known, items = ctx["items"].get("known") or {}, {}
        for name in ("T19 folder", "T19 Doc"):
            file_id = self._id(ctx["items"], name)
            if not file_id:
                items[name] = {"named": False}
                continue
            meta = await self._reach(ctx["account"].get(file_id, "id,inheritedPermissionsDisabled", item=name))
            off = meta.get("inheritedPermissionsDisabled") if isinstance(meta, dict) else None
            items[name] = {"named": True, "opens": isinstance(meta, dict),
                           "inheritedOff": off if isinstance(off, bool) else None, "inMemberItems": file_id in known}
            if name == "T19 folder":
                items[name]["listedInRoot"] = None if listed_ids is None else file_id in listed_ids
        found = any(entry.get("inMemberItems") for entry in items.values())
        return {"verdict": "fail" if found else "pass", "items": items, "listingRead": listed_ids is not None}

    # C4: the adopted tracker's copy (05's page 49; 06's page 26). The proof never switches a member's tracker.

    async def _copy(self, ctx, method):
        from server.gwi.sheet_copy import SheetCopy
        if self.simulated is not None:
            return {"verdict": "not_simulated", "note": "C4 runs against Google on dev"}
        root, source = await self._root(ctx), self._need(ctx["items"], "Adopted tracker")
        await self.guard.inside(ctx["uid"], root, source, ctx["account"], ctx["items"]["known"], item="Adopted tracker")
        copier = SheetCopy(ctx["account"], ctx["member"])
        doc, before = await copier.snapshot(source)
        name = f"Adopted tracker ({method})"
        facts = {}
        if method == "C4b":
            made = await self._create(ctx, "member", name, SHEET_MIME, root)
            facts = await copier.copy_tabs(doc, source, made["id"])
        else:
            made, facts = await copier.export_import(source, name, root)
            if made is None:
                return {"verdict": "fail", **facts}
            ctx["items"]["known"][made["id"]] = {"name": name, "mimeType": SHEET_MIME, "parent": root, "shortcut": None}
        if ctx["switches"].get("mismatch"):
            first = (doc.get("sheets") or [{}])[0].get("properties", {}).get("title", "Sheet1")
            await ctx["member"].sheets_values(made["id"], f"'{first}'!B2", [["proof mismatch"]], item=name)
        result = await copier.validate(doc, made["id"], before, source)
        # The mark never depends on the About tab: a failed write is reported, and the copy is still marked (finding 6).
        about = await self._try(copier.write_about(made["id"], "https://docs.google.com/spreadsheets/d/" + source,
                                                   result["verdict"]))
        marked = None
        if result["verdict"] != "pass":
            marked = await self._try(ctx["member"].rename(made["id"], "(not verified) " + name, item=name))
        return {**result, **facts, "switched": False, "oldTrackerActive": True,
                "aboutWritten": not isinstance(about, GoogleError), "aboutAdded": about is True,
                "marked": result["verdict"] != "pass" and not isinstance(marked, GoogleError), "deleted": False}

    async def _step_C4b(self, ctx):
        return await self._copy(ctx, "C4b")

    async def _step_C4c(self, ctx):
        return await self._copy(ctx, "C4c")

    async def _step_C4d(self, ctx):
        return {"verdict": "not_built", "note": "05's rebuild runs only if C4b and C4c both fail; 09 builds it then"}

    # page 22's follow-up steps, only if C1 fails

    async def _step_C6(self, ctx):
        root = await self._root(ctx)
        target_name = ctx["given"].get("target") or "root"
        target = root if target_name == "root" else self._need(ctx["items"], target_name)
        me = await ctx["member"].about(item="member")
        mine = (me.get("user") or {}).get("permissionId")

        async def verify(file_id):
            ctx["items"]["known"][file_id] = {"name": label, "mimeType": mime, "parent": target, "shortcut": None}
            try:
                await self.guard.inside(ctx["uid"], root, file_id, ctx["account"], ctx["items"]["known"], item=label)
                return True
            except GwiError:
                ctx["items"]["known"].pop(file_id, None)
                return False
        results = {}
        for label, mime in ((f"C6 Doc ({target_name})", DOC_MIME), (f"C6 Sheet ({target_name})", SHEET_MIME)):
            results[label] = await self.placement.run(ctx["uid"], label, label, mime, target, ctx["member"],
                                                      ctx["account"], mine, verify,
                                                      cut_after_create=bool(ctx["switches"].get("cutAfterCreate")))
        return {"verdict": "placed" if all(r["status"] == "placed" for r in results.values()) else "recorded",
                "placements": results}

    async def _step_C3(self, ctx):
        address = self.simulated.account if self.simulated is not None else self.account_tokens.account
        folder = await self._try(ctx["member"].create("LB013-app-root", FOLDER_MIME, None, item="LB013-app-root"))
        if not isinstance(folder, dict):
            return {"verdict": "fail"}
        ctx["items"]["named"]["LB013-app-root"] = folder["id"]
        shared = await self._try(ctx["member"].share(folder["id"], address, item="LB013-app-root"))
        made = {}
        for name, mime in (("C3 Doc", DOC_MIME), ("C3 Sheet", SHEET_MIME)):
            made[name] = isinstance(await self._try(ctx["member"].create(name, mime, folder["id"], item=name)), dict)
        return {"verdict": "recorded", "folderMade": True, "shareByGrant": not isinstance(shared, GoogleError),
                "created": made}

    async def _app_root(self, ctx):
        return self._need(ctx["items"], "LB013-app-root")

    async def _step_C3_list(self, ctx):
        app_root, names, queue = await self._app_root(ctx), [], []
        queue.append(app_root)
        while queue and len(names) < 200:
            for child in await ctx["account"].children(queue.pop(0), item="app folder"):
                names.append(child.get("name"))
                ctx["items"]["named"]["app:" + (child.get("name") or "")] = child["id"]
                if child.get("mimeType") == FOLDER_MIME:
                    queue.append(child["id"])
        return {"verdict": "recorded", "found": sorted(n for n in names if n)}

    async def _step_C3_create(self, ctx):
        outcome = {}
        for name in ("Drag folder", "Made sub"):
            parent = ctx["items"]["named"].get("app:" + name)
            if parent:
                outcome[name] = isinstance(await self._try(ctx["member"].create(f"C3 in {name}", DOC_MIME, parent,
                                                                                 item=f"C3 in {name}")), dict)
        sub = await self._try(ctx["member"].create("C3 sub", FOLDER_MIME, await self._app_root(ctx), item="C3 sub"))
        if isinstance(sub, dict):
            outcome["C3 sub Sheet"] = isinstance(await self._try(ctx["member"].create(
                "C3 sub Sheet", SHEET_MIME, sub["id"], item="C3 sub Sheet")), dict)
        return {"verdict": "recorded", "created": outcome}


# ---- wiring -------------------------------------------------------------------------------------------------------

def seed_world(drive, owner):
    """06's page 18 test folders for `owner` in a SimulatedProofDrive, with LB013-root shared with the account."""
    from server.gwi import SHORTCUT_MIME
    root = drive.add(owner, "LB013-root")
    drive.share(root, drive.account)
    for name, mime in (("Existing Doc", DOC_MIME), ("Existing Sheet", SHEET_MIME), ("Independent file", SHEET_MIME)):
        drive.add(owner, name, mime, root)
    nested = drive.add(owner, "Nested", FOLDER_MIME, root)
    drive.add(owner, "Nested Doc", DOC_MIME, nested)
    drive.add(owner, "Later file", DOC_MIME, nested)
    drive.add(owner, "Deep Sheet", SHEET_MIME, drive.add(owner, "Deep", FOLDER_MIME, nested))
    private = drive.add(owner, "LB013-private")
    private_doc = drive.add(owner, "Private Doc", DOC_MIME, private)
    drive.add(owner, "Shortcut out", SHORTCUT_MIME, root, shortcutDetails={"targetId": private_doc})
    folder = "https://drive.google.com/drive/folders/"
    return {"root": folder + root, "private": folder + private,
            "privateDoc": f"https://docs.google.com/document/d/{private_doc}/edit"}


def proof_enabled(environ):
    return environ.get(FLAG, "").strip() == "on"


def proof_component(environ, docs, project, simulated_google=None, recorded=None, http=None):
    """The runner, or None while the flag is off. The flag is refused anywhere but lifebuckets-dev and local runs, so
    production never serves these routes; the deployed run needs every proof setting."""
    if not proof_enabled(environ):
        return None
    from server.gwi.credentials import CredentialManager
    from server.gwi.oauth import OAuthManager
    testers = {uid.strip() for uid in environ.get("LIFEBUCKETS_PROOF_UIDS", "").replace(";", ",").split(",")
               if uid.strip()}
    if project == LIVE_PROJECT:
        values = {key: environ.get(key, "").strip() for key in SETTINGS}
        missing = [key for key, value in values.items() if not value]
        if missing:
            raise ValueError("The proof needs " + ", ".join(missing))
        if values["LIFEBUCKETS_PROOF_REDIRECT_URI"] != REDIRECT:
            raise ValueError("The proof's redirect must be " + REDIRECT)
        from server.gwi import HttpClient
        from server.gwi.credentials import GoogleTokens, KmsCipher
        from server.gwi.integration import IntegrationAccount
        http = http or HttpClient()
        tokens = GoogleTokens(http, values["LIFEBUCKETS_PROOF_CLIENT_ID"], values["LIFEBUCKETS_PROOF_CLIENT_SECRET"])
        cipher = KmsCipher(http, values["LIFEBUCKETS_KMS_KEY"])
        account, rest, simulated, authorize = IntegrationAccount(http, values["LIFEBUCKETS_INTEGRATION_ACCOUNT"]), \
            GoogleRest(http), None, None
        client_id, redirect = values["LIFEBUCKETS_PROOF_CLIENT_ID"], REDIRECT
    elif project and project.startswith("demo-") and simulated_google is not None:
        from server.gwi.simulated import SimulatedProofDrive, subject_for
        tokens = cipher = simulated_google
        account, rest, simulated = None, None, SimulatedProofDrive()
        authorize, client_id = "/api/proof/simulated/consent", "sim-client"
        redirect = environ.get("LIFEBUCKETS_PROOF_REDIRECT_URI") or "http://127.0.0.1:4173/proof-callback.html"
        sim_emails = {}

        async def recorded(uid):   # a local run has no Google sign-in: the subject of the account that started
            return subject_for(sim_emails[uid]) if sim_emails.get(uid) else None
    else:
        raise ValueError("The proof runs only on lifebuckets-dev or in a local run")
    stores = [CredentialManager(docs, cipher, tokens, project or "demo-lifebuckets", collection=CREDENTIALS, kind=kind,
                                default_scope=DRIVE_FILE_SCOPE) for kind in ("google-proof", "google-proof-2")]
    managers = [OAuthManager(docs, tokens, store, client_id, redirect, required_scope=DRIVE_FILE_SCOPE,
                             refused_scopes=(DRIVE_SCOPE,), include_granted_scopes=False, by_subject=True,
                             recorded=recorded,
                             **({"authorize_url": authorize} if authorize else {})) for store in stores]
    return Proof(docs, stores[0], stores[1], managers[0], managers[1], testers, account=account, rest=rest,
                 simulated=simulated, sim_emails=sim_emails if simulated is not None else None)


def add_proof_routes(app, verifier, proof, simulated_google=None):
    """The proof's routes. Each, but the callback, needs a Firebase ID token from a listed test account."""
    from fastapi import Request
    from fastapi.responses import JSONResponse, RedirectResponse

    def fail(status, code):
        return JSONResponse({"code": code}, status_code=status, headers={"Cache-Control": "no-store"})

    async def body_of(request):
        raw = await request.body()
        if len(raw) > MAX_BODY:
            raise ProofError("too_large", 413)
        try:
            body = json.loads(raw or b"{}")
        except ValueError:
            raise ProofError("invalid_request", 400) from None
        if not isinstance(body, dict):
            raise ProofError("invalid_request", 400)
        return body

    async def tester(request):
        header = request.headers.get("authorization", "")
        if not header.startswith("Bearer "):
            raise ProofError("sign_in_required", 401)
        from server.auth import AuthenticationError
        try:
            claims = await verifier.claims(header[7:])
        except AuthenticationError:
            raise ProofError("sign_in_required", 401) from None
        if proof.testers and claims["uid"] not in proof.testers or (not proof.testers and proof.simulated is None):
            raise ProofError("proof_not_allowed", 403)
        try:
            await proof.sweep(claims["uid"])
        except Exception:
            LOG.warning("proof step=sweep outcome=store_unavailable")   # retried at the member's next request
        return claims

    def route(work):
        async def handler(request: Request):
            try:
                return JSONResponse(await work(request), headers={"Cache-Control": "no-store"})
            except ProofError as error:
                return fail(error.status, error.code)
        return handler

    async def status(request):
        return await proof.status((await tester(request))["uid"])

    async def start(request):
        claims, body = await tester(request), await body_of(request)
        reg = hashlib.sha256(("proof:" + claims["uid"]).encode()).hexdigest()[:18]
        try:
            url = await proof.start(claims["uid"], reg, claims.get("email"), second=body.get("second") is True,
                                    google=claims.get("google"))
        except GwiError as refused:   # no single Google identity: refused before any state or any trip to Google
            LOG.info("proof step=start outcome=%s", refused.code)
            raise ProofError(refused.code, 403) from None
        return {"url": url}

    async def callback(request):
        body = await body_of(request)
        code, state, error = body.get("code"), body.get("state"), body.get("error")
        if error is not None and not isinstance(error, str) or code is not None and not isinstance(code, str):
            raise ProofError("invalid_request", 400)
        outcome = await proof.callback(code, state, error)
        LOG.info("proof step=callback outcome=%s", outcome)
        return {"outcome": outcome}

    async def run(request):
        claims, body = await tester(request), await body_of(request)
        given, switches = body.get("input") or {}, body.get("switches") or {}
        if not isinstance(body.get("step"), str) or not isinstance(given, dict) or not isinstance(switches, dict):
            raise ProofError("invalid_request", 400)
        reg = hashlib.sha256(("proof:" + claims["uid"]).encode()).hexdigest()[:18]
        return await proof.run(claims["uid"], reg, claims.get("email"), body["step"], given, switches)

    async def disconnect(request):
        claims, body = await tester(request), await body_of(request)
        return await proof.disconnect(claims["uid"], 2 if body.get("grant") == 2 else 1)

    app.get("/api/proof/status")(route(status))
    app.post("/api/proof/start")(route(start))
    app.post("/api/proof/callback")(route(callback))
    app.post("/api/proof/run")(route(run))
    app.post("/api/proof/disconnect")(route(disconnect))

    if simulated_google is not None:
        @app.post("/api/proof/simulated")
        async def simulated_world(request: Request):
            """Test-only, local runs only: builds 06's page 18 folders in the simulated Drive for one account and
            returns their links, so a browser test can register and run steps."""
            try:
                owner = (await body_of(request)).get("owner")
            except ProofError as error:
                return fail(error.status, error.code)
            if not isinstance(owner, str) or "@" not in owner or len(owner) > 200:
                return fail(400, "invalid_request")
            return JSONResponse(seed_world(proof.simulated, owner))

        @app.get("/api/proof/simulated/consent")
        async def simulated_consent(request: Request):
            """A local stand-in for Google's consent page: it answers for the account named, and returns to the static
            callback page as Google would."""
            params = request.query_params
            state = params.get("state", "")
            if params.get("deny"):
                return RedirectResponse("/proof-callback.html?" + urlencode({"error": "access_denied", "state": state}),
                                        status_code=302)
            code = simulated_google.issue_code(params.get("account") or params.get("login_hint", ""),
                                               params.get("scopes", params.get("scope", "")).split())
            return RedirectResponse("/proof-callback.html?" + urlencode({"code": code, "state": state}), status_code=302)
