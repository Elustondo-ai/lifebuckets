"""Test doubles for the integration component: an in-memory document store and a simulated Google.

`MemoryDocs` stands in for the links database (get, put, add, delete, a query by field, and an all-or-nothing
transaction). `SimulatedGoogle` stands in for Google's token endpoints, Drive, Sheets, Docs and Cloud KMS, so the same
adapters run with no live call. Its spreadsheets live in a `SimulatedTracker`, so the tracker code, the test-only
report and its controls see a member's files too. It records every call by kind and file ID, never content.
"""
import asyncio
import base64
import copy
import hashlib
import itertools

from server.gwi import CONNECT_SCOPES, DOC_MIME, DRIVE_FILE_SCOPE, DRIVE_SCOPE, FOLDER_MIME, GOOGLE_STATUS, SHEET_MIME, SHORTCUT_MIME, GoogleError


INTEGRATION_ADDRESS = "lifebuckets-drive@demo-lifebuckets.iam.gserviceaccount.com"


class _Tx:
    def __init__(self, data):
        self.data = data

    def get(self, col, key):
        return copy.deepcopy(self.data.get(col, {}).get(key))

    def put(self, col, key, value):
        self.data.setdefault(col, {})[key] = copy.deepcopy(value)

    def create(self, col, key, value):
        if key in self.data.get(col, {}):
            raise KeyError("exists")
        self.put(col, key, value)

    def delete(self, col, key):
        self.data.get(col, {}).pop(key, None)

    def where(self, col, field, value):
        return [(k, copy.deepcopy(v)) for k, v in self.data.get(col, {}).items() if v.get(field) == value]


def subject_for(email):
    """The simulated Google subject ID of an account: stable, and never the email itself."""
    return "sim-sub-" + hashlib.sha256(email.casefold().encode()).hexdigest()[:16]


class MemoryDocs:
    """The links database in memory: one process, a lock for transactions, and a copy restored on any failure."""
    mode = "memory"

    def __init__(self):
        self.data: dict[str, dict] = {}
        self.lock = asyncio.Lock()
        self.counter = itertools.count(1)

    async def get(self, col, key):
        return _Tx(self.data).get(col, key)

    async def put(self, col, key, value):
        _Tx(self.data).put(col, key, value)

    async def add(self, col, value):
        key = f"{next(self.counter):08d}"
        _Tx(self.data).put(col, key, value)
        return key

    async def delete(self, col, key):
        _Tx(self.data).delete(col, key)

    async def where(self, col, field, value):
        return _Tx(self.data).where(col, field, value)

    async def transact(self, work):
        async with self.lock:
            saved = copy.deepcopy(self.data)
            try:
                return work(_Tx(self.data))
            except BaseException:
                self.data = saved
                raise


class SimulatedGoogle:
    """Google for one test world. Accounts are emails; each has a My Drive root, `root:{email}`, which Drive's `root`
    alias names. A token reaches only its account's own files, as a member's grant does under the drive scope."""
    mode = "simulated"

    def __init__(self, sheets=None):
        from server.tracker import SimulatedTracker
        self.sheets_world = sheets or SimulatedTracker()
        self.reset()

    def reset(self):
        self.files: dict[str, dict] = {}
        self.texts: dict[str, str] = {}
        self.codes, self.refresh_tokens, self.access_tokens, self.id_tokens = {}, {}, {}, {}
        self.calls: list[dict] = []
        self.fail: set[str] = set()
        self.ids = itertools.count(1)

    # ---- the world, for tests -----------------------------------------------------------------------------------

    def _new_id(self, kind):
        return f"sim-{kind}-{next(self.ids)}"

    def root(self, email):
        key = "root:" + email
        if key not in self.files:
            self.files[key] = {"id": key, "name": "My Drive", "mimeType": FOLDER_MIME, "parents": [], "owner": email,
                               "appProperties": {}}
        return key

    def _put(self, owner, name, mime, parent, props=None, **extra):
        file_id = extra.pop("file_id", None) or self._new_id({FOLDER_MIME: "folder", SHEET_MIME: "sheet",
            DOC_MIME: "doc", SHORTCUT_MIME: "shortcut"}.get(mime, "file"))
        self.files[file_id] = {"id": file_id, "name": name, "mimeType": mime, "parents": [parent or self.root(owner)],
                               "owner": owner, "appProperties": dict(props or {}), **extra}
        return file_id

    def add_folder(self, owner, name, parent=None, **extra):
        return self._put(owner, name, FOLDER_MIME, parent, **extra)

    def add_sheet(self, owner, name, parent=None, tabs=None, props=None, file_id=None):
        file_id = self._put(owner, name, SHEET_MIME, parent, props, file_id=file_id)
        self.sheets_world.add(file_id, owner, tabs=copy.deepcopy(tabs) if tabs is not None else {"Sheet1": []})
        return file_id

    def add_doc(self, owner, name, parent=None, text=""):
        file_id = self._put(owner, name, DOC_MIME, parent)
        self.texts[file_id] = text
        return file_id

    def add_shortcut(self, owner, name, target, parent=None):
        return self._put(owner, name, SHORTCUT_MIME, parent,
                         shortcutDetails={"targetId": target, "targetMimeType": self.files[target]["mimeType"]})

    def add_shared_drive_folder(self, owner, name):
        return self._put(owner, name, FOLDER_MIME, "shared-drive-root", driveId="shared-drive-1")

    def issue_code(self, email, scopes=CONNECT_SCOPES, refresh=True, verified=True):
        """What Google's consent screen would hand back for this account and these scopes."""
        code = "sim-code-" + self._new_id("c")
        self.codes[code] = {"email": email, "scopes": list(scopes), "refresh": refresh, "verified": verified}
        return code

    def _log(self, op, file_id=None):
        self.calls.append({"op": op, "file": file_id})

    # ---- token endpoints (GoogleTokens) ---------------------------------------------------------------------------

    def _access(self, email, scopes):
        token = "sim-access-" + self._new_id("a")
        self.access_tokens[token] = {"email": email, "scopes": set(scopes)}
        return token

    async def exchange(self, code, redirect_uri):
        self._log("oauth.exchange")
        grant = self.codes.pop(code, None)
        if grant is None:
            raise GoogleError(400, "invalid_grant")
        id_token = "sim-id-" + self._new_id("i")
        self.id_tokens[id_token] = {"email": grant["email"], "email_verified": grant["verified"],
                                    "sub": subject_for(grant["email"]), "aud": "sim-client",
                                    "iss": "https://accounts.google.com"}
        answer = {"access_token": self._access(grant["email"], grant["scopes"]), "expires_in": 3599,
                  "scope": " ".join(grant["scopes"]), "id_token": id_token, "token_type": "Bearer"}
        if grant["refresh"]:
            refresh = "sim-refresh-" + self._new_id("r")
            self.refresh_tokens[refresh] = {"email": grant["email"], "scopes": grant["scopes"], "revoked": False}
            answer["refresh_token"] = refresh
        return answer

    async def refresh(self, refresh_token):
        self._log("oauth.refresh")
        grant = self.refresh_tokens.get(refresh_token)
        if grant is None or grant["revoked"] or "invalid_grant" in self.fail:
            raise GoogleError(400, "invalid_grant")
        return {"access_token": self._access(grant["email"], grant["scopes"]), "expires_in": 3599,
                "scope": " ".join(grant["scopes"])}

    async def revoke(self, token):
        self._log("oauth.revoke")
        if "revoke_refused" in self.fail:
            raise GoogleError(503)
        grant = self.refresh_tokens.get(token)
        if grant is None or grant["revoked"]:
            raise GoogleError(400, "invalid_token")
        grant["revoked"] = True
        for access, info in list(self.access_tokens.items()):
            if info["email"] == grant["email"]:
                del self.access_tokens[access]

    async def verify_id_token(self, id_token):
        claims = self.id_tokens.get(id_token)
        if claims is None:
            from server.gwi import GwiError
            raise GwiError("account_mismatch")
        return dict(claims)

    # ---- Drive ------------------------------------------------------------------------------------------------------

    def owner_shares(self, file_id, address=INTEGRATION_ADDRESS, role="writer"):
        """The owner shares a file or folder in Google Drive, as they would by hand; a role of None stops sharing it."""
        shares = self.files[file_id].setdefault("shares", {})
        shares.pop(address, None)
        if role:
            shares[address] = role

    def account_token(self):
        """The integration account's own token, which IAM mints on the real server."""
        return self._access(INTEGRATION_ADDRESS, [DRIVE_SCOPE])

    def _role(self, token, meta):
        """What this token may do with the file, as 06 saw on real Google (its pages 24 and 27): the integration account
        has the role shared on the file or a folder above it; a drive.file grant owns only what LifeBuckets made on it."""
        email = self._account(token)
        if email == INTEGRATION_ADDRESS:
            current = meta
            for _ in range(40):
                if current is None or current.get("trashed"):
                    return None
                role = current.get("shares", {}).get(email)
                if role:
                    return role
                current = self.files.get((current.get("parents") or [None])[0])
            return None
        scopes = self.access_tokens[token]["scopes"]
        if meta["owner"] == email and (DRIVE_SCOPE in scopes or DRIVE_FILE_SCOPE in scopes and meta.get("app")):
            return "owner"
        return None

    def _account(self, token):
        info = self.access_tokens.get(token)
        if info is None:
            GOOGLE_STATUS.set(401)
            raise GoogleError(401, "authError")
        GOOGLE_STATUS.set(200)
        return info["email"]

    def _meta(self, file_id):
        if file_id not in self.files and file_id in self.sheets_world.files:
            owner = self.sheets_world.files[file_id]["owner"]
            if owner:   # a tracker made before folders existed: a Sheet at the top of its owner's My Drive
                self.files[file_id] = {"id": file_id, "name": "LifeBuckets tracker", "mimeType": SHEET_MIME,
                                       "parents": [self.root(owner)], "owner": owner, "appProperties": {}}
        return self.files.get(file_id)

    def _file(self, token, file_id):
        email = self._account(token)
        meta = self._meta(self.root(email) if file_id == "root" else file_id)
        if meta is None or not self._role(token, meta):
            GOOGLE_STATUS.set(404)
            raise GoogleError(404, "notFound")
        return meta

    def _writable(self, token, file_id):
        meta = self._file(token, file_id)
        if self._role(token, meta) == "reader":
            GOOGLE_STATUS.set(403)
            raise GoogleError(403, "insufficientFilePermissions")
        return meta

    def _parent(self, token, parent_id):
        """Where a create or copy may go. A drive.file grant may also create in the member's own folder that it can't
        open, as 06's experiment C1 showed on real Google."""
        email, meta = self._account(token), self._meta(parent_id)
        if meta is not None and meta["owner"] == email and DRIVE_FILE_SCOPE in self.access_tokens[token]["scopes"]:
            return meta
        return self._writable(token, parent_id)

    @staticmethod
    def _public(meta):
        return {k: copy.deepcopy(v) for k, v in meta.items() if k not in ("owner", "shares", "app")}

    async def fetch(self, token, file_id, fields):
        """`get` with the owner's permission ID and what this token may do, for the binding checks."""
        meta = self._file(token, file_id)
        self._log("drive.get", meta["id"])
        edit = self._role(token, meta) != "reader"
        return {**self._public(meta), "owners": [{"permissionId": "perm-" + subject_for(meta["owner"])}],
                "capabilities": {"canEdit": edit, "canAddChildren": edit and meta["mimeType"] == FOLDER_MIME}}

    async def about(self, token):
        self._log("drive.about")
        return {"user": {"permissionId": "perm-" + subject_for(self._account(token))}}

    async def get(self, token, file_id):
        meta = self._file(token, file_id)
        self._log("drive.get", meta["id"])
        return self._public(meta)

    async def list(self, token, parent_id, mime=None, name=None, prop=None, folders_only=False):
        parent = self._file(token, parent_id)
        self._log("drive.list", parent["id"])
        found = []
        for meta in self.files.values():
            if parent["id"] not in meta.get("parents", []) or meta.get("trashed"):
                continue
            if folders_only and meta["mimeType"] != FOLDER_MIME or mime and meta["mimeType"] != mime:
                continue
            if name is not None and meta["name"] != name:
                continue
            if prop is not None and meta.get("appProperties", {}).get(prop[0]) != prop[1]:
                continue
            found.append(self._public(meta))
        return found

    async def create(self, token, name, mime, parent_id, props, media=None, media_mime=None):
        email = self._account(token)
        parent = self._parent(token, parent_id)
        if email == INTEGRATION_ADDRESS and mime != FOLDER_MIME:
            raise GoogleError(403, "storageQuotaExceeded")
        if "create_refused" in self.fail:
            raise GoogleError(500)
        if mime == SHEET_MIME:
            tabs = None
            if media is not None:   # Drive converts the uploaded .xlsx into a Sheet with the same tabs and values
                from server.drive_setup import read_xlsx
                tabs = read_xlsx(media)
            file_id = self.add_sheet(email, name, parent["id"], tabs=tabs, props=props)
        elif mime == DOC_MIME:
            file_id = self.add_doc(email, name, parent["id"])
            self.files[file_id]["appProperties"] = dict(props)
        else:
            file_id = self._put(email, name, mime, parent["id"], props)
        self.files[file_id]["app"] = True
        self._log("drive.create", file_id)
        return self._public(self.files[file_id])

    async def copy(self, token, file_id, name, parent_id, props):
        email = self._account(token)
        source, parent = self._file(token, file_id), self._parent(token, parent_id)
        if "copy_refused" in self.fail:
            raise GoogleError(500)
        new_id = self._put(email, name, source["mimeType"], parent["id"], {**source.get("appProperties", {}), **props})
        if source["mimeType"] == SHEET_MIME:
            original = self.sheets_world.files[source["id"]]
            self.sheets_world.add(new_id, email, tabs=copy.deepcopy(original["tabs"]))
            self.sheets_world.files[new_id]["metadata"] = copy.deepcopy(original.get("metadata", {}))
            if "copy_differs" in self.fail:
                daily = self.sheets_world.files[new_id]["tabs"].get("Daily")
                if daily and len(daily) > 1:
                    daily[1] = list(daily[1]) + [None] * 13
                    daily[1][4] = 99   # the copy no longer matches its source
        self.files[new_id]["app"] = True
        self._log("drive.copy", new_id)
        return self._public(self.files[new_id])

    async def update(self, token, file_id, name=None, props=None):
        meta = self._writable(token, file_id)
        if name is not None:
            meta["name"] = name
        if props is not None:
            meta.setdefault("appProperties", {}).update(props)
        self._log("drive.update", file_id)
        return self._public(meta)

    # ---- Sheets (MemberSheets' backend) ------------------------------------------------------------------------------

    def _sheet(self, token, sheet_id):
        meta = self._file(token, sheet_id)
        if meta["mimeType"] != SHEET_MIME:
            raise GoogleError(400)
        return meta

    async def read_ranges(self, token, sheet_id, ranges):
        self._sheet(token, sheet_id)
        return await self.sheets_world.read_ranges(sheet_id, ranges)

    async def write_range(self, token, sheet_id, cells, rows):
        self._sheet(token, sheet_id)
        self._writable(token, sheet_id)
        return await self.sheets_world.write_range(sheet_id, cells, rows)

    async def sheet_grid(self, token, sheet_id):
        self._sheet(token, sheet_id)
        return await self.sheets_world.sheet_grid(sheet_id)

    async def batch_update(self, token, sheet_id, requests):
        self._sheet(token, sheet_id)
        self._writable(token, sheet_id)
        file = self.sheets_world.files[sheet_id]
        metadata = [r for r in requests if next(iter(r)) in ("createDeveloperMetadata", "updateDeveloperMetadata")]
        others = [r for r in requests if r not in metadata]
        answer = await self.sheets_world.batch_update(sheet_id, others) if others else {"replies": []}
        for request in metadata:
            (kind, body), = request.items()
            store = file.setdefault("metadata", {})
            if kind == "createDeveloperMetadata":
                meta = body["developerMetadata"]
                store[meta["metadataKey"]] = meta["metadataValue"]
            else:
                key = next(iter(store), None)
                if key is not None:
                    store[key] = body["developerMetadata"]["metadataValue"]
        return answer

    async def metadata(self, token, sheet_id, key):
        self._sheet(token, sheet_id)
        value = self.sheets_world.files[sheet_id].get("metadata", {}).get(key)
        return (1 if value is not None else None), value

    # ---- Docs ---------------------------------------------------------------------------------------------------------

    async def text(self, token, doc_id):
        meta = self._file(token, doc_id)
        if meta["mimeType"] != DOC_MIME:
            raise GoogleError(400)
        self._log("docs.read", doc_id)
        return self.texts.get(doc_id, "")

    async def append(self, token, doc_id, text):
        meta = self._file(token, doc_id)
        if meta["mimeType"] != DOC_MIME:
            raise GoogleError(400)
        self.texts[doc_id] = self.texts.get(doc_id, "") + text
        meta["revisions"] = meta.get("revisions", 0) + 1
        self._log("docs.append", doc_id)

    # ---- Cloud KMS ----------------------------------------------------------------------------------------------------

    @staticmethod
    def _pad(aad, length):
        stream = b""
        counter = 0
        while len(stream) < length:
            stream += hashlib.sha256(aad + counter.to_bytes(4, "big")).digest()
            counter += 1
        return stream[:length]

    async def encrypt(self, plaintext, aad):
        self._log("kms.encrypt")
        masked = bytes(a ^ b for a, b in zip(plaintext, self._pad(aad, len(plaintext))))
        return base64.b64encode(hashlib.sha256(aad).digest()[:8] + masked).decode()

    async def decrypt(self, ciphertext, aad):
        self._log("kms.decrypt")
        raw = base64.b64decode(ciphertext)
        if raw[:8] != hashlib.sha256(aad).digest()[:8]:
            raise GoogleError(400, "invalidAad")
        masked = raw[8:]
        return bytes(a ^ b for a, b in zip(masked, self._pad(aad, len(masked))))


class SimulatedComponent:
    """The whole integration component wired to one simulated Google and one in-memory store, as the server wires
    the real one: for tests and local runs."""

    def __init__(self, sheets=None, project="demo-lifebuckets", clock=None, docs=None, redirect_uri=None,
                 authorize_url=None, flow="legacy"):
        import time
        from server.gwi.audit import AuditManager
        from server.gwi.credentials import CredentialManager
        from server.gwi.oauth import OAuthManager
        self.clock = clock or time.time
        self.google = SimulatedGoogle(sheets)
        self.docs = docs if docs is not None else MemoryDocs()
        self.audit = AuditManager(self.docs, clock=self.clock)
        self.credentials = CredentialManager(self.docs, self.google, self.google, project, clock=self.clock)
        self._authorize = {"authorize_url": authorize_url} if authorize_url else {}
        self._redirect = redirect_uri or "http://127.0.0.1:8001/api/drive/callback"
        self.last_email = ""   # who started the latest approval: the stand-in consent page answers as them
        self.use_flow(flow)

    subject_for = staticmethod(subject_for)   # local accounts sign in by password, with no Google account of their own

    def use_flow(self, flow):
        """SPRINT-012's full-Drive approval, or SPRINT-013's shared folder with drive.file, as server/app.py builds each
        from its settings. The credential manager stays one object, since the routes hold it."""
        from server.gwi.oauth import OAuthManager
        self.flow, shared = flow, flow == "constrained"
        self.account_address = INTEGRATION_ADDRESS if shared else None
        self.account = self._account_token if shared else None
        self.credentials.default_scope = DRIVE_FILE_SCOPE if shared else DRIVE_SCOPE
        self.oauth = OAuthManager(
            self.docs, self.google, self.credentials, "sim-client",
            self._redirect.replace("/api/drive/callback", "/drive-callback.html") if shared else self._redirect,
            clock=self.clock, **self._authorize,
            **(dict(required_scope=DRIVE_FILE_SCOPE, refused_scopes=(DRIVE_SCOPE,), include_granted_scopes=False,
                    by_subject=True) if shared else {}))

    async def _account_token(self):
        return self.google.account_token()

    @property
    def drive_api(self):
        return self.google

    @property
    def sheets_api(self):
        return self.google

    @property
    def docs_api(self):
        return self.google

    def drive(self, principal):
        from server.gwi.drive import MemberDrive
        return MemberDrive(self.google, self.credentials, self.audit, principal)

    def sheets(self, drive):
        from server.gwi.sheets import MemberSheets
        return MemberSheets(self.google, drive)

    def documents(self, drive):
        from server.gwi.docs import MemberDocs
        return MemberDocs(self.google, drive)

    def browser(self):
        from server.gwi.drive import FolderBrowser
        return FolderBrowser(self.google, self.credentials, self.audit)

    async def connect(self, uid, reg_id, email, scopes=CONNECT_SCOPES, refresh=True):
        """Runs Connect's consent for this account end to end: start, Google's code, the callback."""
        from urllib.parse import parse_qs, urlparse
        url = await self.oauth.start(uid, reg_id, email)
        state = parse_qs(urlparse(url).query)["state"][0]
        return await self.oauth.callback(self.google.issue_code(email, scopes, refresh), state)


class ProofIdentity:
    """One identity's view of `SimulatedProofDrive`, with the calls phase 1's proof makes. Each call is recorded by
    kind and item name only, and a refusal raises `GoogleError` as Google would."""

    def __init__(self, world, who):
        self.world, self.who = world, who

    async def get(self, file_id, fields=None, item=None):
        return self.world.get(self.who, file_id, item)

    async def children(self, parent_id, folders_only=False, item=None):
        return self.world.children(self.who, parent_id, folders_only, item)

    async def about(self, item=None):
        return self.world.about(self.who, item)

    async def create(self, name, mime, parent_id, item=None):
        return self.world.create(self.who, name, mime, parent_id, item)

    async def share(self, file_id, address, item=None):
        return self.world.share_as(self.who, file_id, address, item)

    async def unshare(self, file_id, permission_id, item=None):
        return self.world.unshare_as(self.who, file_id, permission_id, item)

    async def move(self, file_id, add_parent, remove_parents, item=None):
        return self.world.move(self.who, file_id, add_parent, remove_parents, item)

    async def copy(self, file_id, name, parent_id, item=None):
        return self.world.copy(self.who, file_id, name, parent_id, item)

    async def list_all(self, item=None):
        self.world._log(self.who, "drive.list_all", item)
        found = [f for f in self.world.files.values() if self.world._role(self.who, f["id"])]
        return {"files": len(found), "folders": sum(f["mimeType"] == FOLDER_MIME for f in found)}

    async def update_props(self, file_id, app=None, public=None, item=None):
        if self.world._role(self.who, file_id) not in ("owner", "writer"):
            self.world._deny(self.who, "drive.properties", item)
        meta = self.world.files[file_id]
        if app:
            meta.setdefault("appProperties", {}).setdefault(self.who if self.who == "account" else "member", {}).update(app)
        if public:
            meta.setdefault("properties", {}).update(public)
        self.world._log(self.who, "drive.properties", item)
        return {"id": file_id}

    async def read_props(self, file_id, item=None):
        meta = self.world.get(self.who, file_id, item)
        raw = self.world.files[file_id]
        mine = (raw.get("appProperties") or {}).get(self.who if self.who == "account" else "member", {})
        return {**meta, "appProperties": dict(mine), "properties": dict(raw.get("properties") or {})}

    async def query_props(self, parent_id, key, value, public=False, item=None):
        found = []
        for f in self.world.children(self.who, parent_id, False, item):
            raw = self.world.files[f["id"]]
            bag = raw.get("properties") or {} if public else (raw.get("appProperties") or {}).get(
                self.who if self.who == "account" else "member", {})
            if bag.get(key) == value:
                found.append(f)
        return len(found)

    async def revisions(self, file_id, item=None):
        self.world.get(self.who, file_id, item)
        return self.world.files[file_id].get("revisions", 1)

    async def doc_append(self, file_id, text, item=None):
        if self.world._role(self.who, file_id) not in ("owner", "writer"):
            self.world._deny(self.who, "docs.append", item, 403, "PERMISSION_DENIED")
        meta = self.world.files[file_id]
        meta["revisions"] = meta.get("revisions", 1) + 1
        self.world._log(self.who, "docs.append", item)
        return {}

    async def doc_text(self, file_id, item=None):
        self.world.get(self.who, file_id, item)
        return 0

    async def sheet_write(self, file_id, cell, value, item=None):
        return await self.doc_append(file_id, value, item=item)

    async def sheet_read(self, file_id, cells, item=None):
        self.world.get(self.who, file_id, item)
        return 0


class SimulatedProofDrive:
    """Drive as phase 1's proof meets it (06's pages 18 to 23). The integration account reaches a file only when the
    file or a folder above it is shared with the account, sees a parent only when it reaches that parent, edits only
    under a writer share, and owns no file (`storageQuotaExceeded`). It can make a folder under a writer share and owns
    it, as 06's D4 showed on dev (page 27), since a folder uses no storage. A member's drive.file grant reaches only files the
    app created with it. Whether that grant may create inside a folder it didn't create is experiment C1's unknown, so
    `drive_file_parents` chooses: "any" lets it, "app" allows only parents the app created."""

    def __init__(self, account="lifebuckets-drive@demo-lifebuckets.iam.gserviceaccount.com", drive_file_parents="any"):
        self.account, self.drive_file_parents = account, drive_file_parents
        self.files: dict[str, dict] = {}
        self.people: dict[str, str] = {}
        self.calls: list[dict] = []
        self.ids = itertools.count(1)

    # ---- the world, for tests ---------------------------------------------------------------------------------------

    def person(self, who):
        """The Drive permission ID of an account or of the integration account."""
        if who not in self.people:
            self.people[who] = f"perm-{len(self.people) + 1}"
        return self.people[who]

    def root(self, email):
        key = "root:" + email
        if key not in self.files:
            self.files[key] = {"id": key, "name": "My Drive", "mimeType": FOLDER_MIME, "parents": [], "owner": email,
                               "shares": {}, "app": None}
        return key

    def add(self, owner, name, mime=FOLDER_MIME, parent=None, app=None, **extra):
        file_id = f"sim-{'folder' if mime == FOLDER_MIME else 'file'}-{next(self.ids):04d}xx"
        self.files[file_id] = {"id": file_id, "name": name, "mimeType": mime, "parents": [parent or self.root(owner)],
                               "owner": owner, "shares": {}, "app": app, **extra}
        return file_id

    def share(self, file_id, who, role="writer"):
        self.files[file_id]["shares"][who] = {"id": self.person(who) + "-on-" + file_id, "role": role}

    def unshare(self, file_id, who):
        self.files[file_id]["shares"].pop(who, None)

    def move_by_hand(self, file_id, parent):
        self.files[file_id]["parents"] = [parent]

    def identity(self, who):
        """`who` is "account" for the integration account, or an email for that member's drive.file grant."""
        return ProofIdentity(self, who)

    # ---- visibility -------------------------------------------------------------------------------------------------

    def _chain(self, file_id):
        seen, current = [], self.files.get(file_id)
        while current is not None and len(seen) < 40:
            seen.append(current)
            parents = current.get("parents") or []
            current = self.files.get(parents[0]) if parents else None
        return seen

    def _role(self, who, file_id):
        """The role `who` has on the file: owner, writer, reader or None."""
        meta = self.files.get(file_id)
        if meta is None or meta.get("trashed"):
            return None
        if who == "account":
            for node in self._chain(file_id):
                share = node["shares"].get(self.account)
                if share:
                    return share["role"]
                if node.get("inheritedPermissionsDisabled"):
                    return None   # limited access: only a direct share on this folder reaches it and what is under it
            return None
        if meta.get("app") == who:
            return "owner" if meta["owner"] == who else "writer"
        return None

    def _log(self, who, op, item):
        self.calls.append({"who": "account" if who == "account" else "member", "op": op, "item": item})

    def _deny(self, who, op, item, status=404, reason="notFound"):
        self._log(who, op + " refused", item)
        raise GoogleError(status, reason)

    def _view(self, who, meta):
        role = self._role(who, meta["id"])
        parents = [p for p in meta.get("parents") or [] if self._role(who, p)]
        found = {"id": meta["id"], "name": meta["name"], "mimeType": meta["mimeType"], "parents": parents,
                 "trashed": bool(meta.get("trashed")), "owners": [{"permissionId": self.person(meta["owner"])}],
                 "ownedByMe": who != "account" and meta["owner"] == who,
                 "capabilities": {"canEdit": role in ("owner", "writer"), "canAddChildren":
                                  role in ("owner", "writer") and meta["mimeType"] == FOLDER_MIME,
                                  "canMoveItemWithinDrive": role in ("owner", "writer")},
                 "permissions": [{"id": share["id"], "role": share["role"], "type": "user"}
                                 for share in meta["shares"].values()]}
        if meta.get("shortcutDetails"):
            found["shortcutDetails"] = dict(meta["shortcutDetails"])
        if meta.get("driveId"):
            found["driveId"] = meta["driveId"]
        if meta["mimeType"] == FOLDER_MIME:
            found["inheritedPermissionsDisabled"] = bool(meta.get("inheritedPermissionsDisabled"))
        return found

    # ---- calls ------------------------------------------------------------------------------------------------------

    def get(self, who, file_id, item):
        if not self._role(who, file_id):
            self._deny(who, "drive.get", item)
        self._log(who, "drive.get", item)
        return self._view(who, self.files[file_id])

    def children(self, who, parent_id, folders_only, item):
        if not self._role(who, parent_id) and who == "account":
            self._deny(who, "drive.list", item)
        self._log(who, "drive.list", item)
        return [self._view(who, f) for f in self.files.values() if (f.get("parents") or [None])[0] == parent_id
                and self._role(who, f["id"]) and not f.get("trashed")
                and (not folders_only or f["mimeType"] == FOLDER_MIME)]

    def about(self, who, item):
        self._log(who, "drive.about", item)
        return {"user": {"permissionId": self.person(self.account if who == "account" else who)}}

    def create(self, who, name, mime, parent_id, item):
        if who == "account" and mime != FOLDER_MIME:
            self._deny(who, "drive.create", item, 403, "storageQuotaExceeded")
        if who == "account" and (parent_id is None or self._role(who, parent_id) not in ("owner", "writer")):
            self._deny(who, "drive.create", item)
        parent = parent_id or self.root(who)
        meta = self.files.get(parent)
        allowed = meta is not None and (parent == self.root(who) or self._role(who, parent) or
                                        (self.drive_file_parents == "any" and meta["owner"] == who))
        if not allowed:
            self._deny(who, "drive.create", item)
        file_id = self.add(who, name, mime, parent, app=who)
        self._log(who, "drive.create", item)
        return self._view(who, self.files[file_id])

    def share_as(self, who, file_id, address, item):
        if self._role(who, file_id) not in ("owner", "writer"):
            self._deny(who, "drive.share", item)
        self.share(file_id, address)
        self._log(who, "drive.share", item)
        return {"id": self.files[file_id]["shares"][address]["id"]}

    def unshare_as(self, who, file_id, permission_id, item):
        meta = self.files.get(file_id)
        own = who == "account" and any(s["id"] == permission_id for k, s in (meta or {}).get("shares", {}).items()
                                       if k == self.account)
        if not own and self._role(who, file_id) not in ("owner", "writer"):
            self._deny(who, "drive.unshare", item)
        for key, share in list(meta["shares"].items()):
            if share["id"] == permission_id:
                del meta["shares"][key]
                self._log(who, "drive.unshare", item)
                return {}
        self._deny(who, "drive.unshare", item)

    def move(self, who, file_id, add_parent, remove_parents, item):
        if self._role(who, file_id) not in ("owner", "writer") or self._role(who, add_parent) not in ("owner", "writer"):
            self._deny(who, "drive.move", item, 403, "insufficientFilePermissions")
        self.files[file_id]["parents"] = [add_parent]
        self._log(who, "drive.move", item)
        return self._view(who, self.files[file_id])

    def copy(self, who, file_id, name, parent_id, item):
        if who == "account":
            self._deny(who, "drive.copy", item, 403, "storageQuotaExceeded")
        if not self._role(who, file_id):
            self._deny(who, "drive.copy", item)
        return self.create(who, name, self.files[file_id]["mimeType"], parent_id, item)
