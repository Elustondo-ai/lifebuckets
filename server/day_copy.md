# Closing a day into a copy

[Source: day_copy.py](day_copy.py) closes a member's day by copying the whole tracker into the member's History folder, checking the copy, and only then resetting the day. It replaces History rows for every member with a folder. [tracker.py](tracker.md) calls it from Close day and from the first open on an old tab still holding a day. Specifications: 05's page 27, 08's UI model pages 17 and 18, and S012-AC05 and AC06.

```mermaid
flowchart TD
    lease["Take the close record's lease<br/>(live lease: close_in_progress)"] --> fp1["Fingerprint the tracker"]
    fp1 --> find{"A tagged copy<br/>already in History?"}
    find -->|"yes"| check["Fingerprint the copy"]
    find -->|"no"| copy["Drive files.copy into History<br/>(refused: copy_failed)"]
    copy --> check
    check -->|"differs"| mark["Rename it (not verified),<br/>list it on the record: copy_failed"]
    check -->|"matches"| again["Fingerprint the tracker again"]
    again -->|"changed"| retry["Mark the copy, start once more;<br/>a second change: changed_during_close"]
    again -->|"same"| reset["One reset batch:<br/>Day column, A14:D1012, the block"]
    reset --> done["Record done, with the copy's ID and name"]
```

*Figure: no reset happens without a verified copy and a recheck of the tracker.*

## Public names

| Name | Responsibility |
| --- | --- |
| `DayCopy(docs, tracker, clock)` | `close(member, file_id, state, block, day, closed_at)` runs under the tracker's lock and returns `{"id", "name"}` of the verified copy. `snapshot(sheets, file_id)` is the fingerprint. |
| `record_key(reg_id, file_id, day)` | The close record's ID, a SHA-256 of the three, so a regId's records go with Close account. |
| `CLOSE_RECORDS`, `LEASE_SECONDS`, `NOT_VERIFIED` | `close_records`, 120 seconds, and the prefix `(not verified) `. |

## What happens

- **The close record** holds `state` (started, copied, verified, done), `copyId`, `copyName`, `source` (the fingerprint the copy was checked against), `failed` (every copy that failed its check) and the `lease`. It is created or taken in one transaction. A record already `done` returns its stored result, so a double tap or a resent request answers with the same copy and resets nothing twice.
- **The fingerprint** is a SHA-256 over the sorted tab titles, then `Daily!A1:M1000` and `LifeBuckets!A1:D1012` as [drive_setup.fingerprint](drive_setup.md) canonicalizes them. The copy must match the tracker exactly.
- **The copy** is Drive `files.copy` of the whole spreadsheet into the History folder, named `copy_name(day, closed_at)`, such as "2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z", with appProperties `closeRecord`, `role: copy`, `day` and `schema`. A copy made before a lost answer is found by its `closeRecord` tag inside History and used, never made twice; a copy listed in `failed`, or marked `verified: false`, is never adopted.
- **A failed check** keeps the copy: its name gains `(not verified) `, its appProperties gain `verified: false`, the record lists it, and the answer is `copy_failed` with `kept: [{id, name}]` naming it, so the page can show "(not verified) …" (GUI page 29). Nothing is trashed or deleted.
- **The recheck** reads the tracker again after the copy. If it changed (a hand edit during the copy), the copy is marked the same way and the close starts once more; a second change answers `changed_during_close`, with the day still open.
- **The reset** is the tracker's `_end_day` batch with no History append: it blanks the Day column, blanks `LifeBuckets!A14:D1012` (reflections and outcomes), and writes the block with Last closed day. A failed reset leaves the record `verified` with its lease freed, so the next try resets from the same copy.
- **The lease** lasts 120 seconds. Another request meeting a live lease answers `close_in_progress`; any failure frees the lease at once.

## Example

```python
saved = await tracker.day_copy.close(member, tracker_id, state, block, "2026-12-12", "2026-12-12T21:40:00Z")
# {"id": "<the copy's file ID>", "name": "2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z"}
```

Tests: [test_day_copy.md](tests/test_day_copy.md). Only the hosted check can show that Drive's real `files.copy` keeps every tab and value, and how long a copy takes on a full tracker.
