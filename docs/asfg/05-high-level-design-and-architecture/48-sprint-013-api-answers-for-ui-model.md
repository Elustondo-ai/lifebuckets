# SPRINT-013: answers for 08's UI Model on fields, routes and codes

08's UI Model marked its SPRINT-013 pages 26 to 31 with items "for 05". This page settles them, for the four-step connect of [page 42](42-sprint-013-registration-sequence.md), the credentials of [page 43](43-sprint-013-credential-lifecycle.md) and the move off full Drive. Pablo's start rules hold throughout: no Picker, no Google token in the browser, no full-Drive authorization, and no production change.

**Status.** ASFG-05, 13 December 2026, after SPRINT-013 started on `codex/sprint-013-constrained-drive`. Sent to google-verification for review. Nothing is built.

```mermaid
flowchart LR
    r["GET /api/registration:<br/>flow, integrationAddress,<br/>connect, legacyGrant"] --> f["POST /api/drive/folder"]
    f --> c["POST /api/drive/consent:<br/>authorization URL only"]
    c --> cb["POST /api/drive/callback"]
    cb --> s["POST /api/drive/setup"]
    s --> a["GET /api/drive/access:<br/>sharing and files"]
```

*Figure: The routes the four steps use. The browser receives an authorization URL, never a Google token.*

## Fields on `GET /api/registration`: confirmed

- **`flow`**, `four_steps` or `legacy`, is set **per account**, as the UI Model recommends. It lives on the allowlist entry, and 11 sets it, each change with Pablo's yes. An entry with no `flow` reads as `legacy`, so a release never changes an existing member's experience without that yes; 11 sets new testers to `four_steps` explicitly. `legacy` never starts a full-Drive consent: it only keeps an already-linked member's existing grant working until their move, so new connects wait for `four_steps`, which never reads outside the folder. The older outside read, `tracker.resolve` through the runtime share, ends with T8's migration (page 41); rollback is Q14. It exists on dev only, only refreshes the grant and never asks for the scope, and ends at the sprint's close. Production has no legacy path and refuses any grant that holds `drive`.
- **`integrationAddress`** is the integration account recorded on the membership, or the one a new connect will use (page 45's cohorts). It is sent only with `four_steps` and `driveAllowed`.
- **`connect`**, `{stage, folderName, expiresAt}`, with `stage` `checked`, `claimed`, `granted` or `setup`. The folder name is the user's own and is never logged.
- **`legacyGrant`** is true for a `linked` member whose stored grant holds full `drive`, once their account is on `four_steps` and Pablo has said yes for it.

## Routes: confirmed, with two notes

- **`POST /api/drive/consent`** returns Google's authorization URL for `drive.file` and `openid` only (page 43), with a single-use state bound to the uid and regId, valid for 10 minutes, which also keeps the caller's Google subject from its verified Firebase token (page 43). Without exactly one such subject it answers `account_mismatch` at once, before any state is written. It never sets `include_granted_scopes`, so a legacy member's re-consent cannot come back carrying `drive`. It needs a live check record from step 3, which blocks nobody, or a binding, and it makes the claim when consent starts (page 42). Otherwise it answers 409 `folder_needed`.
- **`GET /api/drive/access`** answers `{sharing: ok|missing, files: ok|ended|disconnected}`, and touches only the bound folder. It is limited to one call every 10 seconds per member, because it spends the integration account's shared quota (page 45).

## Codes: confirmed, with one correction

`not_folder_link` (400), `folder_trashed` (409), `not_a_folder` with `reason` `file` or `shortcut` (422), `drive_unavailable` (502), `denied` (a cancel or a denial at Google), `scope_missing` (the Drive box left unticked), `scope_refused` (a grant holding full Drive), `folder_needed` (409), and `sharing_remove_failed` (502) are all adopted. A shared-drive folder fails check 4 with `not_folder_owner`, as page 42 now says.

**Correction to `grant_ended`:** since the tracker LifeBuckets made now uses the member's own grant (page 41), `reason` `ended` stops the tracker's reads and writes as well as creates, not creates only. Reads of other files through the integration account continue. `disconnected` and `move_needed` refuse every tracker route, as proposed.

**`scope_refused`:** the returned grant is neither stored nor used. It can arise only if an old full-Drive grant still exists, so the page returns to the move's `revoking` step, and nothing is revoked without the member's confirmation. Until then the member's Google account still lists LifeBuckets with full Drive access, and the screen says so. These are the server's names, which 08's pages use too.

**Phase 1's copy items** (06's findings 10, 12 and 13): `scope_missing`'s retry screen says the Drive box was left unticked, and the screen before Google names that box. It relies on the scopes Google returns, never on an assumed default for the box, and offers a Connect again button; it never sends the member back to Google on its own. `account_mismatch` says LifeBuckets kept nothing from the other account, and how to remove LifeBuckets from it at Google, since nothing is revoked there (page 43). `folder_unshared` says moving the folder can remove LifeBuckets' access. On dev Google's screens show the site's address, not the brand (observed on dev), so the copy names what members will see there, taken from configuration so it changes once production's brand is verified (page 47). Disconnect and Close account say the next Google sign-in asks for consent again (page 43).

## The two open numbers and the legacy share

- **An unfinished grant** is a grant stored at the callback whose setup never finished. It is kept for at most 24 hours, then deleted, at the member's next request. It is revoked only if the member holds no other live grant for our client, since a revoke ends every grant the account holds for our project (Google's web-server guide, and G3). On dev's handful of accounts, the next request is enough during SPRINT-013. A daily Cloud Scheduler job, with a dedicated keyless invoker account `lifebuckets-scheduler` and an OIDC token checked by the server, goes to the backlog for production, so a member who never returns is still cleaned up.
- **The old share with the runtime account** on a D3 tracker (`lifebuckets-chat`): the move is not complete while that account can still open the tracker. The check is the runtime account's own read of the tracker, with `fields=id` only, so no collaborator emails or content are read; a refusal means the share is gone. It runs only when the folder walk finds the old file inside the folder, because the user moved it. If the user copied it instead, the old file stays outside, and LifeBuckets makes no call on it (Pablo's Q9b): the screen shows how to check and remove the share in Drive's Share dialog, and takes the user's confirmation. By default the user removes it in Drive, with guidance. If experiment G2 shows an account can remove its own share, the runtime account may do so after the user confirms, but only when the folder walk finds the old file inside, the same rule as the check. 11's step M5b on its page 30 owns the check, with each removal needing Pablo's yes.
- **Q9, a D3 tracker:** Pablo's Q9b: LifeBuckets reads nothing outside the registered folder, by ID or otherwise. The user moves or copies the tracker into their shared folder first. The one-time migration of [page 49](49-sprint-013-adopted-tracker-migration.md) then makes a new LifeBuckets-made tracker from it, so the member's grant reaches it; a tracker merely moved in would stay on the shared quota. The old tracker is left untouched, and LifeBuckets moves nothing itself. No exception starts, so none needs an end date.

## Q9's copy into a new tracker (UI Model page 33)

- **`changed_during_copy` (409)** is adopted. The source's fingerprint is taken before and after the copy; if it changed, the new tracker is not switched in, and the copy can be retried, as with `changed_during_close`.
- **Reading the source for the copy.** Only inside the folder, by the integration account, after the user has moved or copied it in (page 30's `tracker-outside` path). Nothing is read through the old runtime share.
- **Not now** at the copy offer keeps the adopted tracker, already inside the folder, working on the integration account's path, with values-only Close copies; the offer returns at the next Close and is never forced. A D3 member whose tracker is still outside stays `linked_no_folder` until they move or copy it in; LifeBuckets neither reads it nor works around it.
