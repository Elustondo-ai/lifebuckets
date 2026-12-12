# Accounts: authorized users, and consequential operations

Anyone may register and work locally, but only invited accounts may connect Google Drive in the first deployment. No deletion, permission change or other consequential operation runs without the user's explicit authorization, and none runs silently. This page models a member who is not invited, then lists every operation that deletes, trashes, revokes or changes something, with what authorizes it and what is reported after. Registration states are on [page 14](14-registration-states.md), and Google access on [page 23](23-drive-access-events.md).

**Status.** ASFG-08's UI Model proposal of 12 December 2026 for SPRINT-012, on Pablo's confirmation that day of the full `drive` scope with a restricted first deployment and no consequential operation without explicit authorization, and his later answer "Anyone locally", as 08 relays. It follows 05's allowlist and closed operation list on its [page 30](../../05-high-level-design-and-architecture/30-sprint-012-root-boundary-and-risk.md). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; not built.

```mermaid
flowchart LR
    s["Google sign-in"] --> reg["Register, Log in,<br/>local mode: anyone"]
    reg --> cd["Connect Google Drive"] --> a{"On the<br/>allowlist?"}
    a -- "no" --> na["not-invited:<br/>403, stays local"]
    a -- "yes" --> ok["Consent, root, setup"]
    op["A consequential<br/>operation"] --> ex["Explicit authorization<br/>by the user"] --> run["Runs"] --> rep["Reported on screen,<br/>and audited"]
```

*Figure: Two gates. Only Connect Google Drive checks the allowlist, and every consequential operation needs a tap that names it, then a report.*

## A member who is not invited

- **Anyone locally** (Pablo, 12 December). `GET /api/registration` and Register do not check the allowlist, so anyone may register and use local mode.
- **Connect Google Drive** checks it: the consent start or callback, and setup, answer 403 `not_invited`. The member stays `local`, nothing is created at Google, and the local work is untouched. `not-invited` uses GUI Specs' line on its [page 28](../gui-specs/28-connect-a-folder.md): "Google Drive isn't open to your account yet. LifeBuckets keeps working in this browser, and your work stays here."
- **Today's linked users** (05's pages 25 and 30). The migration, `scripts/migrations/members-from-links.py`, takes 11's list of the linked users Pablo approves. For each, it writes the allowlist entry and the `linked_no_folder` membership in the same run. Every other link is skipped: LifeBuckets stops using that tracker, which stays untouched, and the user may register for local mode. Release 1 let any Google account link, so the links are not an authorization list.
- **A member removed after the migration** gets 403 `not_invited` at D3's folder step and at Reconnect. The day stays open, the shared tracker keeps working until 11 adds them back, and the screen says whom to ask. The History-tab close is not a fallback.
- The allowlist holds Google accounts in the links database. 11 keeps it, and no route writes it. `GET /api/registration` returns `driveAllowed`, so the page can show `not-invited` before the consent starts. A member removed later gets the same answer at Connect, and their files are untouched (05).

## Consequential operations

| Event | What it deletes, trashes, revokes or changes | Explicit authorization | Reported after |
| --- | --- | --- | --- |
| Close account | Revokes the grant; deletes the membership, link, close records and grant record | Two confirmations, typed CLOSE, and a sign-in within 5 minutes ([page 19](19-closing-an-account.md)) | `signed_out`: Google access removed, files and shares kept, with guidance |
| Delete after download | Deletes this browser's store for that `regId` | The same confirmations; the first step names the deletion | "Your account is closed, and this browser's copy was deleted", or `delete_failed` |
| Disconnect Google | Revokes the grant: Drive, and Calendar and Tasks once built | A confirmation that names what ends, and that the account and files stay | "Google access removed. Your account and files are kept.", or `revoke_failed` |
| A copy that failed its check | Nothing is deleted: the copy is kept, with "(not verified) " before its name | None for keeping it; Close's tap never counts as authorization to delete | The Close screen names the kept copy ([page 18](18-close-recovery.md)) |
| Close day's reset | Blanks the day's cells in the tracker | The Close day tap, and only after a verified copy ([page 17](17-close-with-a-copy.md)) | Closed names the copy |
| Use an existing tracker | Changes a file LifeBuckets did not create | The tap in `choose-tracker` ([page 24](24-existing-files-in-the-root.md)) | The screen names the tracker in use |
| Sign out | Clears the device's trusted copy and queue | The Sign out tap; queued changes are sent first, or discarded only after the user agrees | "Signed out" |
| Sharing | Nothing: no step changes a permission | None needed | Close account's guidance names any shares left |

## Rules for every row

- None runs from a background job, an automatic retry the user did not start, or an agent. A retry of one, such as Try again after `revoke_failed`, is the user's tap.
- Each is recorded by 05's audit manager, with its kind and outcome and no content.
- In Drive, SPRINT-012 deletes, trashes and re-shares nothing: the server has no code path for it, and any such call answers 403 `operation_not_allowed` (05).
- New files inherit the root's sharing, which page 16's `explain` says before anything is created.
