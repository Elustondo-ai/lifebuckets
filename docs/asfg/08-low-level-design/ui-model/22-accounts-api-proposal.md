# Accounts and copies: routes and codes for the screens

The pages for registration, the folder, the close and account closure rely on a few routes and codes beyond [page 07](07-api-proposal.md)'s. 05 designs them on its pages [24](../../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md) to [27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md). This page gathers what the screens need from them.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D1 to D8 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)). Aligned the same day with 05's pages 24 to 27. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): Disconnect, what `grant_ended` means, the full `drive` scope with its root folder, the allowlist, and the retired `wrong_tracker`. Updated on 13 December for SPRINT-013 planning: the four steps' routes and codes are on [page 31](31-sprint-013-routes-and-codes.md), and the rows below stay for the legacy flow until the four steps replace it; Pablo's start terms rule out full-Drive consent (07's page 46). Sprint 010 built the earlier version, last at `7a338b8`, with only the tracker routes and `POST /api/tracker/link`. Not reviewed; not built.

```mermaid
flowchart LR
    p["Browser,<br/>with its regId"] -- "after sign-in" --> r["GET /api/registration"]
    p -- "Register, request key" --> rg["POST /api/register"]
    p -- "consent, folder browser,<br/>the local tracker" --> f["POST /api/drive/setup"]
    p -- "one snapshot" --> fs["POST /api/drive/snapshots"]
    p -- "close, as today" --> c["POST /api/tracker/cycle"]
    p -- "start, then confirm" --> a["POST /api/account/close/start<br/>and /confirm"]
```

*Figure: What the screens call. Every request carries the `regId` the page holds, so a tab left over from a closed registration is refused.*

## Routes

| Route | What the screens rely on | Page |
| --- | --- | --- |
| `GET /api/registration` | `{state, regId, driveAllowed, formerLink}`, where `state` is `none`, `local`, `linked` or `linked_no_folder`; `driveAllowed` says whether Connect Google Drive is open to the account; and `formerLink: true` marks a linked user who was not migrated, until they register. SPRINT-013 adds `flow`, `integrationAddress`, `connect` and `legacyGrant` (page 31) | [14](14-registration-states.md) |
| `POST /api/register` | A random request key per tap. The same key returns the same `regId` with 200; a member gets 409 `already_registered` with the state | [14](14-registration-states.md) |
| `POST /api/drive/setup` | After the consent, Google's callback and the server-side folder browser, all under `/api/drive/`: one request with the root's `{folderId}`, the chosen found tracker if any, and a local tracker up to 256 KB. Under the four steps it takes no folder ID (page 31) | [16](16-connecting-a-folder.md) |
| `POST /api/drive/snapshots` | One snapshot per call, found again by its `{regId, snapshotId}` tag inside the root | [16](16-connecting-a-folder.md) |
| `POST /api/tracker/cycle`, `close` | As page 07; the answer names the copy, and a slow close may answer early while the page polls the close record | [17](17-close-with-a-copy.md) |
| `POST /api/drive/disconnect` | Disconnect Google: sends the queue first, revokes the grant, and keeps the membership and its IDs; 502 `revoke_failed` on a refusal. Under the four steps the folder's sharing stays until it's gone ([page 29](29-disconnect-and-sharing.md)) | [23](23-drive-access-events.md) |
| `POST /api/account/close/start` and `/confirm` | Start, after a sign-in within 5 minutes, returns a one-use challenge; confirm presents it with the typed text | [19](19-closing-an-account.md) |

## Codes

| Code | When | The user sees (draft; wording is GUI Specs') |
| --- | --- | --- |
| 403 `not_registered` | A route without a membership, an old `regId` included | Register or Log in, after signing out an old tab |
| 409 `membership_changed` | The page's `regId` is not the membership's | "This account changed on another device." Then sign-out |
| 409 `already_registered` | Register by a member | Continues as Log in |
| `account_mismatch` | The consent callback got another Google account | [Page 16](16-connecting-a-folder.md)'s `refused`; [page 26](26-connecting-in-four-steps.md)'s `mismatch` |
| 422 `tracker_too_new` | The tracker's schema version is newer than the running code | "This tracker was saved by a newer LifeBuckets. Reload the app." |
| 409 `close_in_progress` | Another request holds the close record's lease | [Page 18](18-close-recovery.md)'s message |
| 409 `changed_during_close` | The tracker changed during the copy twice | Page 18's `changed-during-close` |
| 502 `copy_failed` | The copy was refused or did not match; safe to retry | Page 18's `copy-failed` |
| 403 `not_invited` | A Google account missing from the allowlist, at Connect Google Drive only: the consent start or callback, setup, D3's folder step and Reconnect ("Anyone locally"); under the four steps, also step 3 | [Page 25](25-authorized-users-and-consequential-operations.md)'s `not-invited`; the member stays `local` |
| 403 `operation_not_allowed` | A Drive operation outside 05's closed list, such as delete, trash or a sharing change | Never offered by a screen; nothing changes |
| 403 `outside_root` | A file outside the root, other than a D3 user's recorded tracker; under the four steps there is no such exception: a D3 tracker is reached only once moved or copied into the folder (Pablo's Q9b; [page 30](30-moving-off-full-drive.md)) | Never shown as a file; the call writes nothing |
| 403 `grant_ended` | A `linked` member without a usable grant, on any tracker route, with `reason` `disconnected` or `ended`. Under the four steps it also refuses creates, and a removed share answers `folder_unshared` instead ([page 28](28-two-permissions-after-connecting.md)) | "Drive needs approval", with Reconnect ([page 23](23-drive-access-events.md)) |
| 409 `folder_needed` | A `close`, or an old tab's first `open`, from a `linked_no_folder` page that skipped the folder step | Page 16's folder step |
| 403 `recent_sign_in_needed` | Close account's start without a sign-in in the last 5 minutes | Sign in again |
| 400 `challenge_invalid` or 410 `challenge_expired` | An unknown challenge, or a used or expired one | Page 19's; after 410 the user starts again |
| 502 `revoke_failed` | Google refused to revoke the grant, at Disconnect Google or Close account; nothing was deleted | Page 19's `revoke_failed`, with Try again |

## Notes

- **Logs** carry the route, the code and the step reached, never a folder name, file ID, tracker value or challenge.
- **Hosting** rewrites only `/api/chatkit` and `/api/tracker` today, so `firebase.json` needs one `/api/**` rewrite, which 11 deploys (05).
- **Local mode** makes only the registration calls, plus one best-effort call after each local close with the snapshot day and count. The ask route refuses a `local` member.
