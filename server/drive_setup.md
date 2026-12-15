# Connecting a Drive root folder

[Source: drive_setup.py](drive_setup.py) moves a member's tracker into their own Google Drive (05's page 26; UI model pages 16, 23 and 24; S012-AC03, AC04 and AC19). It works only through [the integration component](gwi/README.md).

```mermaid
flowchart LR
    c["connect_url:<br/>allowlist, code flow"] --> cb["callback:<br/>same account, drive,<br/>allowlist, grant stored"]
    cb --> f["folders:<br/>My Drive, by name"]
    f --> s["setup:<br/>History, tracker,<br/>verify, switch"]
    s --> u["snapshot:<br/>one file per day,<br/>found by its tag"]
    s --> d["disconnect:<br/>revoke, keep member"]
```

*Figure: Connect Google Drive from consent to the uploads; Disconnect can come at any time after.*

| Name | Responsibility |
| --- | --- |
| `read_xlsx(data)`, `starter()` | Values of each tab of an `.xlsx`, with the standard library; the starter's Daily rows and LifeBuckets block, which seed the browser's local store and lay out new Sheets |
| `fingerprint(daily, lifebuckets)` | SHA-256 over Daily A:M and LifeBuckets A:D in a canonical form: blanks trimmed, whole numbers as integers |
| `valid_local(tracker)` | The local tracker setup and snapshots carry: `{daily, lifebuckets}`, up to 1,000 rows of 13 cells and 1,012 rows of 4, scalar cells, text up to 1,000 characters |
| `copy_name(day, at)` | "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z" |
| `SetupError(code)` | Its `body()` gives the status and `{error, code}`; `SetupError.refused(error, member)` adds `grant_ended`'s reason, `disconnected` or `ended` |
| `DriveSetup(membership, gwi, link_store, starter_path, clock)` | `connect_url`, `callback`, `folders`, `setup`, `snapshot`, `disconnect` |

- **The allowlist** gates the consent start, the callback (before anything is stored) and every later step, with 403 `not_invited`; the member stays `local` and nothing is created.
- **Consent** is the code flow's URL, for a purpose that fits the state: `connect` from `local`, `reconnect` from `linked`, `folder` from `linked_no_folder`. The callback returns an outcome for the page: `connected`, `denied`, `account_mismatch`, `scope_missing`, `consent_needed`, `state_invalid`, `not_invited`. A reconnect clears `disconnected`.
- **The root** must be a folder in the member's own My Drive, not trashed and not in a shared drive (`folder_invalid`).
- **Setup** lists the root's children by parent. It reuses its own tagged History and tracker, so a retry makes no second one, or a folder named "History". A Sheet passing the Daily header check, or carrying `lifebuckets.schema`, is a found tracker: with no choice, the answer is 409 `choose_tracker` with their IDs and names, and a choice uses one as it is, with no local work written into it. Otherwise "LifeBuckets" is created in the root by uploading the starter with conversion, which keeps its tabs and formatting, then the local tracker is written into Daily A:M and LifeBuckets A:D, the LifeBuckets grid is extended to row 1012 and column D if needed, and the schema version is set. Its fingerprint must match the local tracker's (`verify_failed` otherwise, and the member stays local). Only then does one transaction set `linked` with the root, History and tracker IDs.
- **D3, a member linked before folders:** setup makes only History in the root; the tracker stays where it is, recorded with `trackerOutside`, the one file allowed outside the root, reached by ID and never moved or copied.
- **Snapshots,** one per call, at most 10 a minute per member: History is searched for the snapshot's tag first, so a retry finds the earlier file; a new one is made from the starter, written, and verified by fingerprint. The answer is `{snapshotId, fileId, status: "done", created}`.
- **Disconnect** revokes the grant, which ends every scope, forgets the token, and keeps the membership and every ID with `disconnected: true`. No Drive file, folder or permission changes; a refused revoke answers `revoke_failed` and changes nothing.

Routes are in [app.md](app.md). Tests: [test_drive_setup.md](tests/test_drive_setup.md).

**SPRINT-013's routing.** `drive(principal)` passes the component's `account`, the integration account's token source, to [MemberDrive](gwi/drive.md) when the constrained flow is set, so walks and existing files go through the account and creates through the member's grant (05's page 41). In SPRINT-012's flow `account` is None.
