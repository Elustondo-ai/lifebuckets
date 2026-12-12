"""Close day into a verified copy (05's page 27; UI model pages 17 and 18; S012-AC05 and AC06).

For a member with a folder, Close day no longer appends to the History tab. Under the sheet's lock it fingerprints the
tracker (every tab title, Daily A1:M1000 and LifeBuckets A1:D1012), copies the whole spreadsheet into the History
folder with Drive files.copy, reads the copy back and compares, reads the tracker again to be sure nothing changed,
and only then resets the day in one request. The rule is no reset without a verified, rechecked copy. A durable close
record, keyed by the regId, the tracker and the day, holds the state, the copy and a lease, so a double tap, a lost
answer or a restart resumes and never makes two verified copies; a copy that fails its check is kept, renamed
"(not verified) …", listed on the record, and never adopted.
"""
import hashlib
import json
import time

from server.drive_setup import copy_name, fingerprint
from server.gwi import GoogleError
from server.gwi.drive import APP_TAG

CLOSE_RECORDS = "close_records"
LEASE_SECONDS = 120
NOT_VERIFIED = "(not verified) "


def record_key(reg_id, file_id, day):
    return hashlib.sha256(f"{reg_id}|{file_id}|{day}".encode()).hexdigest()


class DayCopy:
    def __init__(self, docs, tracker, clock=time.time):
        self.docs, self.tracker, self.clock = docs, tracker, clock

    async def snapshot(self, sheets, file_id):
        """What a copy must hold: the tab titles, and Daily and LifeBuckets as LifeBuckets reads them."""
        titles = await sheets.tab_titles(file_id)
        daily, block = await sheets.read_ranges(file_id, ["Daily!A1:M1000", "LifeBuckets!A1:D1012"])
        return hashlib.sha256(json.dumps([sorted(titles), fingerprint(daily, block)]).encode()).hexdigest()

    async def _lease(self, key, member, file_id, day):
        """Creates or takes the close record in one transaction. A live lease held by another request answers
        close_in_progress; a finished record is returned as it is."""
        from server.tracker import TrackerError
        now = self.clock()

        def work(tx):
            record = tx.get(CLOSE_RECORDS, key)
            if record is not None and record["state"] == "done":
                return record
            if record is not None and record.get("lease", 0) > now:
                raise TrackerError("close_in_progress")
            record = record or {"regId": member["regId"], "fileId": file_id, "day": day, "state": "started",
                                "failed": [], "createdAt": now}
            record["lease"] = now + LEASE_SECONDS
            tx.put(CLOSE_RECORDS, key, record)
            return record
        return await self.docs.transact(work)

    async def _save(self, key, record):
        await self.docs.put(CLOSE_RECORDS, key, record)

    async def close(self, member, file_id, state, block, day, closed_at):
        """Runs under the tracker's lock (Tracker.cycle holds it). Returns the copy's ID and name."""
        from server.tracker import TrackerError
        if not member.get("historyId"):
            raise TrackerError("folder_needed")
        key = record_key(member["regId"], file_id, day)
        record = await self._lease(key, member, file_id, day)
        if record["state"] == "done":
            return record["result"]
        try:
            result = await self._run(key, record, member, file_id, state, block, day, closed_at)
        except BaseException:
            record["lease"] = 0
            await self._save(key, record)
            raise
        record.update(state="done", lease=0, result=result, closedAt=closed_at)
        await self._save(key, record)
        return result

    async def _run(self, key, record, member, file_id, state, block, day, closed_at):
        from server.tracker import TrackerError
        sheets = self.tracker.g
        drive = sheets.drive
        for attempt in (1, 2):
            source = await self.snapshot(sheets, file_id)
            copy_id = await self._verified_copy(key, record, drive, sheets, file_id, source, member["historyId"], day,
                                                record.get("closedAt") or closed_at)
            if await self.snapshot(sheets, file_id) == source:
                break
            # A hand edit landed during the copy: keep and mark the copy, and start once more.
            await self._mark(drive, key, record, copy_id)
            if attempt == 2:
                raise TrackerError("changed_during_close")
        record.update(state="verified")
        await self._save(key, record)
        await self.tracker._end_day(file_id, state, block, day, None, "close_incomplete", {}, closed_at, history=False)
        return {"id": record["copyId"], "name": record["copyName"]}

    async def _verified_copy(self, key, record, drive, sheets, file_id, source, history_id, day, closed_at):
        from server.tracker import SCHEMA_VERSION, TrackerError
        copy_id = record.get("copyId") if record.get("source") == source else None
        if copy_id is None:
            # A copy made before a lost answer is found by its tag, inside History, and never made twice.
            tagged = await drive.children(history_id, prop=("closeRecord", key))
            for found in tagged:
                if found["id"] not in record["failed"] and (found.get("appProperties") or {}).get("verified") != "false":
                    copy_id = found["id"]
                    record.update(copyId=found["id"], copyName=found.get("name", ""))
                    break
        if copy_id is None:
            name = copy_name(day, closed_at)
            try:
                made = await drive.copy(file_id, name, history_id, {"closeRecord": key, "role": "copy", "day": day,
                                                                    "schema": str(SCHEMA_VERSION)})
            except GoogleError:
                raise TrackerError("copy_failed") from None
            copy_id = made["id"]
            record.update(copyId=copy_id, copyName=made.get("name", name))
        record.update(state="copied", source=source)
        await self._save(key, record)
        try:
            matches = await self.snapshot(sheets, copy_id) == source
        except GoogleError:
            matches = False
        if not matches:
            name = await self._mark(drive, key, record, copy_id)
            raise TrackerError("copy_failed", kept=[{"id": copy_id, "name": name}])
        return copy_id

    async def _mark(self, drive, key, record, copy_id):
        """Keeps a copy that failed its check and marks it: its name gains "(not verified) ", its appProperties say
        so, and the record lists it. Nothing is trashed or deleted (05's page 27)."""
        name = record.get("copyName") or ""
        marked = name if name.startswith(NOT_VERIFIED) else NOT_VERIFIED + name
        try:
            await drive.set_properties(copy_id, {"verified": "false", APP_TAG: record["regId"]}, name=marked)
        except GoogleError:
            pass   # the record still lists it, and a retry never adopts it
        record["failed"] = [*record["failed"], copy_id]
        record.update(copyId=None, copyName=None, source=None, state="started")
        await self._save(key, record)
        return marked
