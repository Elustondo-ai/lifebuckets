# Membership, Register and Close account

[Source: membership.py](membership.py) holds the LifeBuckets account apart from the Google sign-in (05's page 25; UI model pages 14, 19 and 25), and the links database's document store.

```mermaid
stateDiagram-v2
    [*] --> none: signed in, nothing written
    none --> local: Register (request key)
    none --> linked_no_folder: 11's migration, allowlisted link
    local --> linked: Connect Google Drive (T3)
    linked_no_folder --> linked: the folder step at Close day (T3, T4)
    local --> none: Close account
    linked --> none: Close account
    linked_no_folder --> none: Close account
```

*Figure: The registration states. A closed account returns to `none`, and its old regId is refused everywhere.*

| Name | Responsibility |
| --- | --- |
| `FirestoreDocs(project)` | The `lifebuckets-links` database: `get`, `put`, `add`, `delete`, `where`, and `transact(work)`, a Firestore transaction that reads first and then writes, so a restart or a second instance never accepts a used challenge or makes a second membership |
| `Membership(docs, clock, token)` | `allowed(email)`, `registration(uid, email)`, `register(uid, email, request_key)`, `member(uid, reg_id)`, `update`, `record_local`, `close_start`, `close_confirm` |
| `MemberError(code)` | Its `body()` gives the status and `{error, code}`: `not_registered`, `membership_changed`, `already_registered`, `not_invited`, `local_mode`, `recent_sign_in_needed`, `challenge_invalid`, `challenge_expired`, `confirmation_invalid`, `revoke_failed`, `invalid_request`, `store_unavailable` |
| `migrate(docs, links, approved, now, retire_others)` | 11's one-time migration, also run by [the script](../scripts/migrations/members-from-links.md) |
| `CURRENT_MEMBER`, `REG_HEADER` | The member the routes' guard found for this request, and the header that carries the page's regId, `X-LifeBuckets-Registration` |

- **The membership** is `members/{uid}`: a random `regId`, new at each Register, the request key's hash, the state and dates, and later the folder, History and tracker IDs. Reads never create one.
- **Register** runs in one transaction. The same request key returns the same regId; another key answers 409 `already_registered` with the state and regId, and nothing changes. It checks no allowlist ("Anyone locally"), and removes the marker of a link that was not migrated.
- **The guard,** `member(uid, reg_id)`: no membership answers 403 `not_registered`; a missing or different regId answers 409 `membership_changed`.
- **The allowlist** is `allowlist/{email}`, the email lowercased. 11 maintains it, and no route writes it. `registration` reports `driveAllowed`.
- **Local facts** (`record_local`) are content-free: the first local date, which stays, and the latest snapshot's day and the count. `local_markers(member)` gives them as `{started, snapshotDay, snapshots}`, the shape `registration`, `register` and `record_local` all answer with.
- **Close account:** `close_start` needs `auth_time` within 5 minutes and stores only the challenge's hash, for 5 minutes. `close_confirm` checks the challenge and the text `CLOSE` without using it up, revokes the grant first, then one transaction uses the challenge and deletes the membership, the grant record, the regId's close and audit records and any pending consent state of the member's, which holds their Google subject or email (05's page 31). `sweep_states(uid)` deletes the member's expired consent states at their next account or Drive request. A refused revoke deletes nothing, and the same challenge works again while valid. The link record is removed afterwards; the tracker and its Editor share stay, and the answer says whether one existed.
- **The migration** gives each approved uid an allowlist entry and a `linked_no_folder` membership, keeps its link, skips anyone already a member, and skips every other link unless `retire_others`, which leaves a marker with only a date.

Routes are in [app.md](app.md). Tests: [test_membership.md](tests/test_membership.md) and [test_account_close.md](tests/test_account_close.md).
