"""The Drive adapter (05's page 30): every Drive call a member's grant makes, held to the member's root folder.

A file is inside when its parent chain reaches the root, walked up to 20 levels, with folders already known to be
inside cached, failing closed on any error. The tracker recorded for a D3 member is the one file allowed outside, by
its ID. A shortcut is followed only when both it and its target are inside. Create and copy need a destination inside.
Only the closed list of operations runs; anything else answers operation_not_allowed, and there is no code path for
deletion, trash, permissions, ownership, revisions or a Drive-wide search: every listing names a parent folder.

SPRINT-013 (05's page 41, the routing table; S013-AC05): given the integration account's token source, every boundary
walk, read of metadata and listing runs as the account, which reaches what the member shared. Creates and copies always
run on the member's own drive.file grant, so the member owns what LifeBuckets makes and the account owns nothing. The
tracker LifeBuckets made, and any file it made (tagged with the member's regId), is read and written on the member's
grant; every other existing file in the root is read and changed as the account. Each audit record names the identity.
Without an account, SPRINT-012's flow uses the member's grant for everything.
"""
import hashlib
import json
from dataclasses import dataclass, field

from server.gwi import FOLDER_MIME, SHORTCUT_MIME, GoogleError, GwiError

# 05's page 30, the closed list. The Sheets and Docs adapters use the same gate for their operations.
OPERATIONS = frozenset({
    "drive.get", "drive.list", "drive.browse", "drive.create", "drive.copy", "drive.properties",
    "sheets.read", "sheets.write", "sheets.metadata", "docs.read", "docs.append",
})
MEMBER_OPERATIONS = frozenset({"drive.create", "drive.copy"})   # always the member's grant: the account makes nothing
ACCOUNT_OPERATIONS = frozenset({"drive.get", "drive.list"})       # discovery and metadata: always the account
MAX_DEPTH = 20
FILE_FIELDS = "id,name,mimeType,parents,driveId,trashed,appProperties,shortcutDetails(targetId,targetMimeType)"
APP_TAG = "lifebuckets"   # appProperties key on every file LifeBuckets makes, holding the regId


@dataclass
class Principal:
    """The member a call is made for: their uid and regId, the root folder, and the tracker that may sit outside it."""
    uid: str
    reg_id: str
    root_id: str | None = None
    tracker_id: str | None = None
    history_id: str | None = None
    inside: set = field(default_factory=set)


class GoogleDriveApi:
    """Drive v3 over REST with the member's access token. My Drive only: no call asks for shared drives."""
    BASE = "https://www.googleapis.com/drive/v3/files"

    def __init__(self, http):
        self.http = http

    @staticmethod
    def _quote(value):
        return "'" + str(value).replace("\\", "\\\\").replace("'", "\\'") + "'"

    async def get(self, token, file_id):
        return await self.fetch(token, file_id, FILE_FIELDS)

    async def fetch(self, token, file_id, fields):
        return await self.http.request("GET", f"{self.BASE}/{file_id}", token=token, params={"fields": fields})

    async def about(self, token):
        """Who the token belongs to, as Drive's permission ID only."""
        return await self.http.request("GET", "https://www.googleapis.com/drive/v3/about", token=token,
                                       params={"fields": "user(permissionId)"})

    async def list(self, token, parent_id, mime=None, name=None, prop=None, folders_only=False):
        terms = [f"{self._quote(parent_id)} in parents", "trashed = false"]
        if folders_only or mime:
            terms.append(f"mimeType = {self._quote(FOLDER_MIME if folders_only else mime)}")
        if name is not None:
            terms.append(f"name = {self._quote(name)}")
        if prop is not None:
            terms.append(f"appProperties has {{ key={self._quote(prop[0])} and value={self._quote(prop[1])} }}")
        found, page = [], None
        while True:
            params = {"q": " and ".join(terms), "fields": f"nextPageToken,files({FILE_FIELDS})", "spaces": "drive",
                      "corpora": "user", "pageSize": 1000}
            if page:
                params["pageToken"] = page
            answer = await self.http.request("GET", self.BASE, token=token, params=params)
            found.extend(answer.get("files", []))
            page = answer.get("nextPageToken")
            if not page or len(found) >= 5000:
                return found

    async def create(self, token, name, mime, parent_id, props, media=None, media_mime=None):
        metadata = {"name": name, "mimeType": mime, "parents": [parent_id], "appProperties": props}
        if media is None:
            return await self.http.request("POST", self.BASE, token=token, params={"fields": FILE_FIELDS}, json=metadata)
        # A multipart upload that Drive converts to `mime`, such as the starter .xlsx to a Google Sheet, keeping its
        # tabs and formatting.
        boundary = "lifebuckets-" + hashlib.sha256(media).hexdigest()[:24]
        body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(metadata)}\r\n"
                f"--{boundary}\r\nContent-Type: {media_mime}\r\n\r\n").encode() + media + f"\r\n--{boundary}--".encode()
        return await self.http.request("POST", "https://www.googleapis.com/upload/drive/v3/files", token=token,
            params={"uploadType": "multipart", "fields": FILE_FIELDS}, data=body,
            headers={"Content-Type": f"multipart/related; boundary={boundary}"})

    async def copy(self, token, file_id, name, parent_id, props):
        return await self.http.request("POST", f"{self.BASE}/{file_id}/copy", token=token,
            params={"fields": FILE_FIELDS}, json={"name": name, "parents": [parent_id], "appProperties": props})

    async def update(self, token, file_id, name=None, props=None):
        body = {k: v for k, v in (("name", name), ("appProperties", props)) if v is not None}
        return await self.http.request("PATCH", f"{self.BASE}/{file_id}", token=token, params={"fields": FILE_FIELDS},
                                       json=body)


class MemberDrive:
    """Drive for one member, bound to their principal. Every method gates its operation, checks the boundary, then
    calls Google with the member's own access token, and records the call in the audit."""

    def __init__(self, api, credentials, audit, principal: Principal, account=None):
        self.api, self.credentials, self.audit, self.p = api, credentials, audit, principal
        self.account = account   # async () -> the integration account's token (SPRINT-013), or None (SPRINT-012)
        if principal.root_id:
            principal.inside.add(principal.root_id)

    async def token(self):
        """The member's own grant."""
        return await self.credentials.access_token(self.p.uid)

    async def token_for(self, identity):
        return await self.account() if identity == "account" else await self.token()

    def _walker(self):
        return "account" if self.account is not None else "member"

    def _made_by_lifebuckets(self, meta):
        return isinstance(meta, dict) and (meta.get("id") in (self.p.tracker_id, self.p.history_id) or
                                           (meta.get("appProperties") or {}).get(APP_TAG) == self.p.reg_id)

    def route(self, op, meta):
        """The identity page 41's table gives `op` on the file `meta` describes."""
        if self.account is None or op in MEMBER_OPERATIONS:
            return "member"
        if op in ACCOUNT_OPERATIONS:
            return "account"
        return "member" if self._made_by_lifebuckets(meta) else "account"

    async def gate(self, op, file_id=None):
        if op not in OPERATIONS:
            await self.audit.record(self.p.reg_id, op, file_id, "operation_not_allowed")
            raise GwiError("operation_not_allowed")

    async def _refuse(self, op, file_id):
        await self.audit.record(self.p.reg_id, op, file_id, "outside_root")
        raise GwiError("outside_root")

    async def _meta(self, token, file_id):
        try:
            return await self.api.get(token, file_id)
        except GoogleError as error:
            if error.status in (403, 404):
                return None
            raise

    async def _reaches_root(self, token, meta):
        """Walks the parent chain from `meta`; True only when it reaches the root within 20 levels."""
        seen, current = [], meta
        for _ in range(MAX_DEPTH):
            if current is None or current.get("driveId") or current.get("trashed"):
                return False
            if current["id"] in self.p.inside:
                self.p.inside.update(seen)
                return True
            seen.append(current["id"])
            parents = current.get("parents") or []
            if len(parents) != 1:
                return False
            if parents[0] in self.p.inside:
                self.p.inside.update(seen)   # every item on a chain that reaches the root is inside
                return True
            current = await self._meta(token, parents[0])
        return False

    async def check(self, op, file_id, allow_tracker=True):
        """The file's metadata when it is inside the root, or the recorded tracker; else outside_root. Returns the
        token of the identity the routing gives `op` on that file."""
        token, meta, _ = await self.check_as(op, file_id, allow_tracker)
        return token, meta

    async def check_as(self, op, file_id, allow_tracker=True):
        """`check`, with the identity: the walk runs as the walker (the account, when there is one), then the token is
        the routed identity's."""
        token, meta = await self._checked(op, file_id, allow_tracker)
        identity = self.route(op, meta)
        if identity != self._walker():
            token = await self.token_for(identity)
        return token, meta, identity

    async def _checked(self, op, file_id, allow_tracker):
        await self.gate(op, file_id)
        if not isinstance(file_id, str) or not file_id:
            await self._refuse(op, file_id)
        token = await self.token_for(self._walker())
        if allow_tracker and self.p.tracker_id and file_id == self.p.tracker_id:
            meta = await self._meta(token, file_id)
            if meta is None or meta.get("trashed"):
                await self._refuse(op, file_id)
            return token, meta
        if not self.p.root_id:
            await self._refuse(op, file_id)
        try:
            meta = await self._meta(token, file_id)
            inside = meta is not None and await self._reaches_root(token, meta)
            if inside and meta.get("mimeType") == SHORTCUT_MIME:
                target = await self._meta(token, (meta.get("shortcutDetails") or {}).get("targetId", ""))
                inside = target is not None and await self._reaches_root(token, target)
        except GoogleError:
            inside = False   # fail closed
        if not inside:
            await self._refuse(op, file_id)
        return token, meta

    async def get(self, file_id):
        _, meta, identity = await self.check_as("drive.get", file_id)
        await self.audit.record(self.p.reg_id, "drive.get", file_id, "ok", identity=identity)
        return meta

    async def children(self, parent_id, mime=None, name=None, prop=None):
        token, meta, identity = await self.check_as("drive.list", parent_id, allow_tracker=False)
        if meta.get("mimeType") != FOLDER_MIME:
            await self._refuse("drive.list", parent_id)
        found = await self.api.list(token, parent_id, mime=mime, name=name, prop=prop)
        if meta["id"] in self.p.inside:
            self.p.inside.update(f["id"] for f in found if f.get("mimeType") == FOLDER_MIME and not f.get("driveId"))
        await self.audit.record(self.p.reg_id, "drive.list", parent_id, "ok", identity=identity)
        return [f for f in found if not f.get("driveId") and not f.get("trashed")]

    async def find(self, name=None, mime=None, max_depth=8, limit=500):
        """Files anywhere inside the root matching name and type, found by walking folders by parent: never a
        Drive-wide search (05's page 26)."""
        if not self.p.root_id:
            await self._refuse("drive.list", None)
        found, queue, visited = [], [(self.p.root_id, 0)], set()
        while queue and len(visited) < limit:
            folder, depth = queue.pop(0)
            if folder in visited:
                continue
            visited.add(folder)
            for item in await self.children(folder):
                if (name is None or item.get("name") == name) and (mime is None or item.get("mimeType") == mime):
                    found.append(item)
                if item.get("mimeType") == FOLDER_MIME and depth + 1 < max_depth:
                    queue.append((item["id"], depth + 1))
        return found

    async def create(self, name, mime, parent_id, props, media=None, media_mime=None):
        token, parent, identity = await self.check_as("drive.create", parent_id, allow_tracker=False)
        if parent.get("mimeType") != FOLDER_MIME:
            await self._refuse("drive.create", parent_id)
        extra = {"media": media, "media_mime": media_mime} if media is not None else {}
        made = await self.api.create(token, name, mime, parent_id, {APP_TAG: self.p.reg_id, **props}, **extra)
        if mime == FOLDER_MIME:
            self.p.inside.add(made["id"])
        await self.audit.record(self.p.reg_id, "drive.create", made.get("id"), "ok", identity=identity)
        return made

    async def copy(self, file_id, name, parent_id, props):
        token, _, identity = await self.check_as("drive.copy", file_id)
        _, parent = await self.check("drive.copy", parent_id, allow_tracker=False)
        if parent.get("mimeType") != FOLDER_MIME:
            await self._refuse("drive.copy", parent_id)
        made = await self.api.copy(token, file_id, name, parent_id, {APP_TAG: self.p.reg_id, **props})
        await self.audit.record(self.p.reg_id, "drive.copy", made.get("id"), "ok", identity=identity)
        return made

    async def set_properties(self, file_id, props, name=None):
        """LifeBuckets' own appProperties, and a new name only for a file it made (a copy marked "(not verified)")."""
        token, meta, identity = await self.check_as("drive.properties", file_id)
        if name is not None and (meta.get("appProperties") or {}).get(APP_TAG) != self.p.reg_id:
            await self.gate("drive.rename")
        updated = await self.api.update(token, file_id, name=name, props=props)
        await self.audit.record(self.p.reg_id, "drive.properties", file_id, "ok", identity=identity)
        return updated

    async def perform(self, op, file_id=None):
        """For any operation outside the closed list, such as delete, trash or a sharing change: refused and recorded.
        No code path exists to carry one out."""
        await self.gate(op, file_id)
        raise GwiError("operation_not_allowed")


class FolderBrowser:
    """The server-side folder browser that picks the root (05's page 30): My Drive folders only, by parent, names
    only. The one listing allowed before a root exists; no Google token reaches the browser."""

    def __init__(self, api, credentials, audit):
        self.api, self.credentials, self.audit = api, credentials, audit

    async def folders(self, uid, reg_id, parent_id="root"):
        token = await self.credentials.access_token(uid)
        if parent_id != "root":
            meta = await self.api.get(token, parent_id)
            if meta.get("driveId") or meta.get("trashed") or meta.get("mimeType") != FOLDER_MIME:
                await self.audit.record(reg_id, "drive.browse", parent_id, "outside_root")
                raise GwiError("outside_root")
        found = await self.api.list(token, parent_id, folders_only=True)
        await self.audit.record(reg_id, "drive.browse", parent_id, "ok")
        return sorted(({"id": f["id"], "name": f.get("name", "")} for f in found if not f.get("driveId")),
                      key=lambda f: f["name"].casefold())
