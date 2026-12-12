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

from server.gwi import CONNECT_SCOPES, DOC_MIME, FOLDER_MIME, GOOGLE_STATUS, SHEET_MIME, SHORTCUT_MIME, GoogleError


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
        self.id_tokens[id_token] = {"email": grant["email"], "email_verified": grant["verified"]}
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
        if meta is None or meta["owner"] != email:
            GOOGLE_STATUS.set(404)
            raise GoogleError(404, "notFound")
        return meta

    @staticmethod
    def _public(meta):
        return {k: copy.deepcopy(v) for k, v in meta.items() if k != "owner"}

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
        parent = self._file(token, parent_id)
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
        self._log("drive.create", file_id)
        return self._public(self.files[file_id])

    async def copy(self, token, file_id, name, parent_id, props):
        email = self._account(token)
        source, parent = self._file(token, file_id), self._file(token, parent_id)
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
        self._log("drive.copy", new_id)
        return self._public(self.files[new_id])

    async def update(self, token, file_id, name=None, props=None):
        meta = self._file(token, file_id)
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
        return await self.sheets_world.write_range(sheet_id, cells, rows)

    async def sheet_grid(self, token, sheet_id):
        self._sheet(token, sheet_id)
        return await self.sheets_world.sheet_grid(sheet_id)

    async def batch_update(self, token, sheet_id, requests):
        self._sheet(token, sheet_id)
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
                 authorize_url=None):
        import time
        from server.gwi.audit import AuditManager
        from server.gwi.credentials import CredentialManager
        from server.gwi.oauth import OAuthManager
        self.clock = clock or time.time
        self.google = SimulatedGoogle(sheets)
        self.docs = docs if docs is not None else MemoryDocs()
        self.audit = AuditManager(self.docs, clock=self.clock)
        self.credentials = CredentialManager(self.docs, self.google, self.google, project, clock=self.clock)
        extra = {"authorize_url": authorize_url} if authorize_url else {}
        self.oauth = OAuthManager(self.docs, self.google, self.credentials, "sim-client",
                                  redirect_uri or "http://127.0.0.1:8001/api/drive/callback", clock=self.clock, **extra)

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
