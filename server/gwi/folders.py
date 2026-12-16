"""Binding a member's folder and keeping every later operation inside it (Pablo's Q2 and Q1, 13 December 2026;
05's pages 30, 42 and 43).

A member pastes a Drive folder link. As the integration account, the backend checks five things, in order, and fails
closed when any evidence is missing: the folder exists and the account reaches it; it is a My Drive folder, not a file,
shortcut or shared-drive item; the account can edit it and add to it; its owner is the signed-in member, by Drive
permission ID only (the owner's, as the account sees it, against the member's own from `about.get` on the member's
drive.file grant), never by email; and no other member has registered it, a folder above it or a folder below it.

After binding, `RootGuard` checks every operation again: the member's root must not sit under another member's root,
a file's parent chain must reach the root without crossing another member's root, and an ID the member's discovery
never found is refused before any Google call (the tenant map). Discovery skips another member's root inside this one,
and (T19, 05's pages 44 and 45) any folder with limited access (`inheritedPermissionsDisabled`) that the member doesn't
own, each with what is under it.

The clients passed in are bound to one identity each and offer `get(file_id, fields, item=None)`,
`children(parent_id, folders_only=False, item=None)` and `about(item=None)`; they raise `GoogleError` on a refusal.
"""
import hashlib
import re

from server.gwi import FOLDER_MIME, SHORTCUT_MIME, GoogleError, GwiError

FOLDER_FIELDS = ("id,name,mimeType,trashed,driveId,parents,owners(permissionId),"
                 "capabilities(canEdit,canAddChildren)")
FILE_FIELDS = "id,name,mimeType,trashed,driveId,parents,shortcutDetails(targetId)"
MAX_DEPTH = 20
SCAN_LIMIT = 200   # folders scanned below a candidate root before it counts as too large
ROOTS = "proof_roots"
FOLDERS = "folders"   # the product's registered folders (05's page 42), apart from the proof's
EVIDENCE = ("folder", "capabilities", "owner", "member", "scan")   # what the proof may withhold, one at a time
_ID = r"[A-Za-z0-9_-]{10,200}"
_LINKS = (re.compile(rf"^https://drive\.google\.com/drive/(?:u/\d+/)?folders/({_ID})/?(?:\?[^#\s]*)?$"),
          re.compile(rf"^https://drive\.google\.com/open\?id=({_ID})(?:&[^#\s]*)?$"))


def parse_folder_link(text):
    """The folder ID in a pasted Drive folder link, or None. Only Drive's own folder links are accepted."""
    if not isinstance(text, str) or len(text) > 500:
        return None
    for pattern in _LINKS:
        match = pattern.match(text.strip())
        if match:
            return match.group(1)
    return None


class FolderRefused(GwiError):
    """A binding refusal: the code a route answers, and which checks passed, as yes or no, never a value."""
    def __init__(self, code, checks):
        super().__init__(code)
        self.checks = dict(checks)


class Registry:
    """The registered roots, one per member: `proof_roots/{folderId}` holding the uid and regId. A root set aside is
    kept but counts as unregistered, which 06's F6 uses to register a folder inside it."""

    def __init__(self, docs, collection=ROOTS):
        self.docs, self.collection = docs, collection

    async def active(self):
        return dict(await self.docs.where(self.collection, "aside", False))

    async def owner_of(self, folder_id):
        record = await self.docs.get(self.collection, folder_id)
        return None if record is None or record.get("aside") else record["uid"]

    async def root_of(self, uid):
        found = [key for key, value in await self.docs.where(self.collection, "uid", uid) if not value.get("aside")]
        return found[0] if len(found) == 1 else None

    async def claim(self, uid, reg_id, folder_id, name_hash, owner_hash=None):
        """Registers `folder_id` for `uid` in one transaction, replacing the member's earlier root; another member's
        active root answers folder_claimed and nothing changes. `owner_hash` (a hash of the owner's permission ID, never
        the ID) lets a re-share be checked against the same owner (05's page 43)."""
        mine = [key for key, _ in await self.docs.where(self.collection, "uid", uid)]

        def work(tx):
            record = tx.get(self.collection, folder_id)
            if record is not None and record["uid"] != uid and not record.get("aside"):
                return False
            for key in mine:
                if key != folder_id:
                    tx.delete(self.collection, key)
            tx.put(self.collection, folder_id, {"uid": uid, "regId": reg_id, "name": name_hash, "aside": False,
                                                **({"owner": owner_hash} if owner_hash else {})})
            return True
        if not await self.docs.transact(work):
            raise GwiError("folder_claimed")

    async def record(self, folder_id):
        return await self.docs.get(self.collection, folder_id)

    async def mark_unshared(self, folder_id, unshared):
        """Marks the root as found unshared (or clears the mark once a re-share passed the five checks again)."""
        record = await self.docs.get(self.collection, folder_id)
        if record is not None and bool(record.get("unshared")) != bool(unshared):
            await self.docs.put(self.collection, folder_id, {**record, "unshared": bool(unshared)})

    async def set_aside(self, uid, aside):
        for key, value in await self.docs.where(self.collection, "uid", uid):
            await self.docs.put(self.collection, key, {**value, "aside": bool(aside)})

    async def release(self, uid):
        for key, _ in await self.docs.where(self.collection, "uid", uid):
            await self.docs.delete(self.collection, key)


def owner_hash(permission_id):
    """What the registry keeps of the owner: a hash of the permission ID, enough to see the same owner again."""
    return hashlib.sha256(f"owner|{permission_id}".encode()).hexdigest()[:32]


def _owner(meta):
    """The single owner's permission ID, or None when it isn't exactly one readable owner (a skip then fails closed)."""
    owners = [o.get("permissionId") for o in (meta or {}).get("owners") or [] if isinstance(o, dict)]
    return owners[0] if len(owners) == 1 and isinstance(owners[0], str) and owners[0] else None


async def _get(client, file_id, fields, item):
    """The file's metadata, or None when the account can't reach it (403 or 404). Other failures propagate."""
    try:
        return await client.get(file_id, fields, item=item)
    except GoogleError as error:
        if error.status in (403, 404):
            return None
        raise


async def ancestors(account, meta, item="ancestor"):
    """The parent IDs above `meta`, nearest first, as far as the account sees them. An ID is listed even when the
    account can't open it, so a registered root among them is still found."""
    found, current = [], meta
    for _ in range(MAX_DEPTH):
        parents = (current or {}).get("parents") or []
        if len(parents) != 1:
            return found
        found.append(parents[0])
        current = await _get(account, parents[0], "id,parents", item)
        if current is None:
            return found
    return found


class DriveIdentity:
    """One identity's client for these checks, over the Drive adapter: `token` is its async token source."""

    def __init__(self, api, token):
        self.api, self.token = api, token

    async def get(self, file_id, fields, item=None):
        return await self.api.fetch(await self.token(), file_id, fields)

    async def children(self, parent_id, folders_only=False, item=None):
        return await self.api.list(await self.token(), parent_id, folders_only=folders_only)

    async def about(self, item=None):
        return await self.api.about(await self.token())


class FolderChecks:
    """Pablo's five binding checks, as the integration account, with the member's own grant only for `about.get`."""

    def __init__(self, registry, scan_limit=SCAN_LIMIT):
        self.registry, self.scan_limit = registry, scan_limit

    async def bind(self, uid, reg_id, link, account, member, withhold=None, scan_limit=None):
        """Registers the folder for `uid` and returns its name, or raises FolderRefused naming the failed check.
        `withhold` drops one piece of evidence (the proof's F4), which must make its check refuse."""
        folder_id, meta, checks = await self.shared(link, account, withhold)

        def refuse(code, name):
            checks[name] = "no"
            raise FolderRefused(code, checks)
        owners = None if withhold == "owner" else meta.get("owners")
        owner_ids = [o.get("permissionId") for o in owners or [] if isinstance(o, dict)]
        if len(owner_ids) != 1 or not isinstance(owner_ids[0], str) or not owner_ids[0]:
            refuse("owner_unverified", "owner")
        try:
            me = None if withhold == "member" else await member.about(item="member")
        except GoogleError:
            me = None
        mine = ((me or {}).get("user") or {}).get("permissionId")
        if not isinstance(mine, str) or not mine:
            refuse("owner_unverified", "owner")
        if owner_ids[0] != mine:
            refuse("folder_not_owned", "owner")
        checks["owner"] = "yes"
        await self._unclaimed(uid, folder_id, meta, account, withhold, scan_limit or self.scan_limit, refuse)
        checks["unclaimed"] = "yes"
        await self.registry.claim(uid, reg_id, folder_id, hashlib.sha256((meta.get("name") or "").encode()).hexdigest(),
                                  owner_hash(owner_ids[0]))
        return {"id": folder_id, "name": meta.get("name") or "", "checks": checks}

    async def shared(self, link, account, withhold=None):
        """The checks the account can make alone, before the member approves anything: the link names a folder in My
        Drive that the account reaches and may edit. It registers nothing and says nothing about who owns the folder."""
        checks = {}

        def refuse(code, name):
            checks[name] = "no"
            raise FolderRefused(code, checks)
        folder_id = parse_folder_link(link)
        if folder_id is None:
            refuse("folder_link_invalid", "link")
        checks["link"] = "yes"
        try:
            meta = await _get(account, folder_id, FOLDER_FIELDS, "candidate")
        except GoogleError:
            refuse("google_unavailable", "reachable")
        if meta is None:
            refuse("folder_unreachable", "reachable")
        checks["reachable"] = "yes"
        mime = None if withhold == "folder" else meta.get("mimeType")
        if mime != FOLDER_MIME or meta.get("trashed") or meta.get("driveId"):
            refuse("not_a_folder", "folder")
        checks["folder"] = "yes"
        caps = None if withhold == "capabilities" else meta.get("capabilities")
        if not isinstance(caps, dict) or caps.get("canEdit") is not True or caps.get("canAddChildren") is not True:
            refuse("folder_not_editable", "editable")
        checks["editable"] = "yes"
        return folder_id, meta, checks

    async def _unclaimed(self, uid, folder_id, meta, account, withhold, limit, refuse):
        try:
            roots = await self.registry.active()
        except Exception:
            refuse("registry_unavailable", "unclaimed")
        others = {key for key, value in roots.items() if value["uid"] != uid}
        if folder_id in others:
            refuse("folder_claimed", "unclaimed")
        try:
            above = await ancestors(account, meta)
        except GoogleError:
            refuse("google_unavailable", "unclaimed")
        if others & set(above):
            refuse("folder_nested", "unclaimed")
        if withhold == "scan":
            refuse("folder_too_large", "unclaimed")
        queue, seen = [folder_id], 0
        while queue:
            parent = queue.pop(0)
            seen += 1
            if seen > limit:
                refuse("folder_too_large", "unclaimed")
            try:
                below = await account.children(parent, folders_only=True, item="scan")
            except GoogleError:
                refuse("folder_too_large", "unclaimed")
            for child in below:
                if child.get("id") in others:
                    refuse("folder_contains_other", "unclaimed")
                if child.get("mimeType") == FOLDER_MIME and not child.get("driveId"):
                    queue.append(child["id"])


class RootGuard:
    """Every operation after binding (Pablo's requirement 4). `known` is the member's tenant map: the IDs its own
    discovery found inside the root. An ID outside it is refused before any Google call."""

    def __init__(self, registry):
        self.registry = registry

    async def root(self, uid, account):
        """The member's root, checked again: still reachable, and not under another member's root. A root found
        unshared is marked; once the member shares it again, the five checks run again as the account before access
        resumes (05's page 43), and the mark clears only when they all pass."""
        root_id = await self.registry.root_of(uid)
        if root_id is None:
            raise GwiError("not_registered")
        try:
            meta = await _get(account, root_id, "id,parents,trashed", "root")
        except GoogleError:
            raise GwiError("google_unavailable") from None
        if meta is None or meta.get("trashed"):
            await self.registry.mark_unshared(root_id, True)
            raise GwiError("folder_unshared")
        others = {key for key, value in (await self.registry.active()).items() if value["uid"] != uid}
        if others & set(await ancestors(account, meta)):
            raise GwiError("folder_nested")
        record = await self.registry.record(root_id) or {}
        if record.get("unshared"):
            await self._recheck(uid, root_id, record, account)
            await self.registry.mark_unshared(root_id, False)
        return root_id

    async def _recheck(self, uid, root_id, record, account):
        """The five checks again, as the account, after a re-share: a folder, reachable and not in the trash or a
        shared drive; editable; the same single owner (by the registry's hash); not claimed, nested or containing
        another member's root. A failure answers that check's code and access stays closed."""
        def refuse(code, name):
            raise GwiError(code)
        try:
            meta = await _get(account, root_id, FOLDER_FIELDS, "root recheck")
        except GoogleError:
            raise GwiError("google_unavailable") from None
        if meta is None:
            refuse("folder_unshared", "reachable")
        if meta.get("mimeType") != FOLDER_MIME or meta.get("trashed") or meta.get("driveId"):
            refuse("not_a_folder", "folder")
        caps = meta.get("capabilities") or {}
        if caps.get("canEdit") is not True or caps.get("canAddChildren") is not True:
            refuse("folder_not_editable", "editable")
        owner = _owner(meta)
        if owner is None or not record.get("owner") or owner_hash(owner) != record["owner"]:
            refuse("owner_unverified" if owner is None or not record.get("owner") else "folder_not_owned", "owner")
        await FolderChecks(self.registry)._unclaimed(uid, root_id, meta, account, None, SCAN_LIMIT, refuse)

    async def inside(self, uid, root_id, file_id, account, known, item="file"):
        """The file's metadata when it is in the tenant map and its chain reaches the root without crossing another
        member's root; a shortcut also needs its target inside. Anything else answers outside_root."""
        if not isinstance(file_id, str) or file_id not in known:
            raise GwiError("outside_root")
        others = {key for key, value in (await self.registry.active()).items() if value["uid"] != uid}
        try:
            meta = await _get(account, file_id, FILE_FIELDS, item)
            if meta is None or meta.get("trashed") or meta.get("driveId") or not await self._reaches(
                    account, meta, root_id, others):
                raise GwiError("outside_root")
            if meta.get("mimeType") == SHORTCUT_MIME:
                target = (meta.get("shortcutDetails") or {}).get("targetId")
                if target not in known:
                    raise GwiError("outside_root")
                target_meta = await _get(account, target, FILE_FIELDS, item + " target")
                if target_meta is None or not await self._reaches(account, target_meta, root_id, others):
                    raise GwiError("outside_root")
        except GoogleError:
            raise GwiError("outside_root") from None
        return meta

    async def _reaches(self, account, meta, root_id, others):
        if meta["id"] == root_id:
            return True
        for parent in await ancestors(account, meta):
            if parent == root_id:
                return True
            if parent in others:
                return False
        return False

    async def discover(self, uid, root_id, account, limit=SCAN_LIMIT):
        """Every item below the root, walked by parent as the account, skipping another member's root and, with what
        is under each, a limited-access folder the member doesn't own (T19). The member is the root's owner, which
        the bind's check verified. Returns `{id: {name, mimeType, parent}}`: the member's tenant map."""
        others = {key for key, value in (await self.registry.active()).items() if value["uid"] != uid}
        member = _owner(await account.get(root_id, "owners(permissionId)", item="discover root"))
        found, queue, seen = {}, [root_id], 0
        while queue and seen < limit:
            parent = queue.pop(0)
            seen += 1
            for child in await account.children(parent, item="discover"):
                if child.get("id") in others or child.get("driveId") or child.get("trashed"):
                    continue
                if child.get("mimeType") == FOLDER_MIME and child.get("inheritedPermissionsDisabled") is True and \
                        (member is None or _owner(child) != member):
                    continue   # T19: another person's limited-access folder, and everything in it, stays out
                found[child["id"]] = {"name": child.get("name") or "", "mimeType": child.get("mimeType"),
                                      "parent": parent, "shortcut": (child.get("shortcutDetails") or {}).get("targetId")}
                if child.get("mimeType") == FOLDER_MIME:
                    queue.append(child["id"])
        return found
