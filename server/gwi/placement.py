"""Create, then place: the one exception Pablo allowed on 13 December 2026 (Q12), for new LifeBuckets files only, and
only if the experiments show it is needed to avoid the Picker (06's page 22, C6; 05's page 40).

The member's drive.file grant creates the file with no parent, so it lands at the root of the member's My Drive. Its
exact ID is recorded at once. The grant shares it with the integration account, the account moves it into the target
folder (or the member's grant moves it if the account is refused), and the location, the owner and the remaining
permissions are verified. The direct share is then removed whatever happened, and success is reported only once the
file is in place and verified. A run cut off after the create leaves its record, and the next run finds that exact file
by its tracked ID and finishes or reports it, so no orphan is made and no second file is created.

Nothing outside `server/gwi/` calls this: the proof endpoint reaches it through `CreateThenPlace.run`, and no route,
service or agent can share, move or unshare a file any other way.
"""
import hashlib
import time

from server.gwi import GoogleError

PLACEMENTS = "proof_items"
CAPS = "capabilities(canMoveItemWithinDrive,canAddMyDriveParent,canRemoveMyDriveParent)"
PLACED_FIELDS = "id,parents,owners(permissionId),permissions(id,role,type)"


def placement_key(uid, label):
    return hashlib.sha256(f"placement:{uid}:{label}".encode()).hexdigest()


class CreateThenPlace:
    def __init__(self, docs, account_address, clock=time.time, collection=PLACEMENTS):
        self.docs, self.account_address, self.clock, self.collection = docs, account_address, clock, collection

    async def _save(self, key, record):
        await self.docs.put(self.collection, key, record)

    async def run(self, uid, label, name, mime, target_id, member, account, member_permission, verify,
                  cut_after_create=False):
        """Places one new file and returns what happened, without any ID: `status` is placed, cut, move_failed,
        verify_failed, unshare_failed or orphan_missing. `verify(file_id)` is the root check, which must accept it."""
        key = placement_key(uid, label)
        record = await self.docs.get(self.collection, key)
        if record is not None and record.get("state") == "done":
            return {"status": "placed", "resumed": True, "state": "done"}
        resumed = record is not None
        if record is None:
            made = await member.create(name, mime, None, item=label)
            record = {"uid": uid, "label": label, "fileId": made["id"], "target": target_id, "state": "created",
                      "createdAt": self.clock()}
            await self._save(key, record)
            if cut_after_create:
                return {"status": "cut", "resumed": False, "state": "created"}
        file_id = record["fileId"]
        try:
            current = await member.get(file_id, "id,parents," + CAPS, item=label)
        except GoogleError as error:
            if error.status in (403, 404):
                await self.docs.delete(self.collection, key)
                return {"status": "orphan_missing", "resumed": resumed, "state": record["state"]}
            raise
        outcome = {"resumed": resumed}
        if record["state"] == "created":
            permission = await member.share(file_id, self.account_address, item=label)
            record = {**record, "state": "shared", "permissionId": permission.get("id")}
            await self._save(key, record)
        for target, fields, name in ((file_id, "id," + CAPS, label), (target_id, "capabilities(canAddChildren)", "target")):
            try:
                await account.get(target, fields, item=name)   # evidence only: a refusal is recorded, not fatal
            except GoogleError:
                pass
        if record["state"] == "shared":
            parents = [p for p in current.get("parents") or [] if p != target_id]
            moved_by = None
            for who, client in (("account", account), ("member", member)):
                try:
                    await client.move(file_id, target_id, parents, item=label)
                    moved_by = who
                    break
                except GoogleError:
                    continue
            if moved_by is None:
                outcome.update(await self._unshare(key, record, member, label))
                return {**outcome, "status": "move_failed", "state": "shared"}
            record = {**record, "state": "moved", "movedBy": moved_by, "movedAt": self.clock()}
            await self._save(key, record)
            outcome["movedBy"] = moved_by
            outcome["secondsOutside"] = round(record["movedAt"] - record["createdAt"], 1)
        shared_as = record.get("permissionId")
        unshared = await self._unshare(key, record, member, label)
        outcome.update(unshared)
        placed = await account.get(file_id, PLACED_FIELDS, item=label)
        owners = [o.get("permissionId") for o in placed.get("owners") or []]
        in_target = (placed.get("parents") or []) == [target_id]
        owned = owners == [member_permission] and isinstance(member_permission, str)
        direct = [p for p in placed.get("permissions") or [] if shared_as and p.get("id") == shared_as]
        outcome.update({"inTarget": in_target, "ownedByMember": owned, "directShareLeft": bool(direct)})
        if not unshared.get("unshared"):
            return {**outcome, "status": "unshare_failed", "state": record["state"]}
        if not (in_target and owned and not direct and await verify(file_id)):
            return {**outcome, "status": "verify_failed", "state": record["state"]}
        await self._save(key, {**record, "state": "done", "doneAt": self.clock()})
        return {**outcome, "status": "placed", "state": "done"}

    async def _unshare(self, key, record, member, label):
        permission = record.get("permissionId")
        if not permission:
            return {"unshared": True}
        try:
            await member.unshare(record["fileId"], permission, item=label)
        except GoogleError as error:
            if error.status != 404:
                return {"unshared": False}
        record.pop("permissionId", None)
        await self._save(key, record)
        return {"unshared": True}

    async def pending(self, uid, label):
        """The tracked state of a placement, for the proof screen: never the file's ID."""
        record = await self.docs.get(self.collection, placement_key(uid, label))
        return None if record is None else record.get("state")
