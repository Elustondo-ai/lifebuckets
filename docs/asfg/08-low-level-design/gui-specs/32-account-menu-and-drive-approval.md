# The account menu, Disconnect Google, and "Drive needs approval"

Three controls look alike but do very different things, so each has its own line saying what it does and what it doesn't. Disconnect Google takes away LifeBuckets' Google access, Drive included, and keeps everything else. Sign out revokes nothing. Close account revokes access, then ends the account. When Drive access is missing, revoked or expired, every screen that needs Drive says so and offers one way back: Reconnect.

**Status.** New on 12 December 2026 for SPRINT-012, on Pablo's Drive architecture of that day, which follows an external review, and his D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)). This is a GUI Specs proposal: not reviewed, and not built. The design is 05's [page 29](../../05-high-level-design-and-architecture/29-sprint-012-proposed-adrs.md). Updated again on 12 December for the full `drive` scope (**Confirmed by Pablo**): the Disconnect line names Drive, Calendar and Tasks. Disconnect is listed on [page 33](33-consequential-operations.md). Also on 12 December, "Anyone locally": Connect Google Drive is limited to allowlisted accounts. SPRINT-013 planning's wording for these controls under folder sharing plus `drive.file` is on [page 36](36-why-both-permissions-and-recovery.md), proposed on 13 December 2026.

```mermaid
stateDiagram-v2
    direction LR
    Linked --> NeedsApproval: Disconnect, or access revoked or expired
    NeedsApproval --> Linked: Reconnect, same Google account
    Linked --> [*]: Close account
    NeedsApproval --> [*]: Close account
```

*Figure: A linked account's Drive access. Disconnect and an expired approval lead to the same state; only Close account ends the account.*

## The account menu

| Item, in the avatar's panel | Shown to | Line under it, 12 px grey |
| --- | --- | --- |
| {account}, then "Saved only in this browser" or "Saved in Google Drive · {folder}" | Everyone | – |
| Connect Google Drive | Local accounts ([page 28](28-connect-a-folder.md)) | Saves your tracker in a folder in your Google Drive. When Drive isn't open to the account: "Google Drive isn't open to your account yet. LifeBuckets keeps working in this browser, and your work stays here." |
| Reconnect Google | Linked accounts that need approval | Lets LifeBuckets open and save your tracker again. |
| Disconnect Google | Linked accounts | Ends LifeBuckets' access to your Google Drive, and to Calendar and Tasks once they're built. Your LifeBuckets account, your files in Drive and the work in this browser all stay. |
| Sign out | Everyone | Signs you out on this device. Nothing is revoked or deleted, so signing in again on any device needs no Google approval. |
| Close account…, after a divider, in red | Everyone | Ends your LifeBuckets account and removes its Google access. Your Drive files stay ([page 30](30-close-account.md)). |

Each item is at least 48 px tall, and its line is linked by `aria-describedby`. Close day is never in this menu.

## Disconnect Google

A dialog, `aria-modal="true"`, with focus on Cancel. **"Disconnect Google?"** LifeBuckets will lose its access to your Google Drive, and to Calendar and Tasks once they're built. Your LifeBuckets account stays, and so do your tracker and saved days in Drive and the work in this browser. Until you reconnect, LifeBuckets can't open or save your tracker. The buttons are **Disconnect** and Cancel. It's named "Google", not "Drive", because Google ends all of LifeBuckets' access at once; when Calendar and Tasks arrive, they stop too (05).

- **Changes waiting** are sent first. If they can't be sent: "3 changes haven't reached your tracker and can't be sent now. On this device they wait and go after you reconnect." On a device not marked trusted, it adds "They're lost if you close this tab." The buttons are **Disconnect anyway** and Cancel.
- **The order**, through `POST /api/drive/disconnect`: send waiting changes, revoke at Google, then forget the approval. A refusal, 502 `revoke_failed`, gives "LifeBuckets couldn't remove its Google access, so nothing changed. Try again."
- **Afterwards** a one-time note says "Google is disconnected. Your files are still in Drive." The account stays `linked`, and the app shows the band below.

## Drive needs approval

The server answers 403 `grant_ended`, with a reason, when the stored approval is gone. A band then sits under the header on every screen, views included, like the local notice, with a **Reconnect Google** button, 44 px. With `reason: disconnected` it reads: **"Google is disconnected, so LifeBuckets can't open or save your tracker."** With `reason: ended`, after a revoke elsewhere or six months unused, it reads: **"Google Drive needs your approval again, so LifeBuckets can't open or save your tracker."** It applies only to `linked` accounts: a `linked_no_folder` account never sees it and keeps working, and only its Close asks for the folder. The states follow UI model [page 23](../ui-model/23-drive-access-events.md).

| Screen | What else changes |
| --- | --- |
| Loading the app | A trusted device shows its saved copy, and steps and views work; an untrusted one shows only the band and Reconnect |
| Marks and reflections | On a trusted device they queue, and the chip reads "Paused · {n}" ([page 24](24-sync-chip.md)); elsewhere they're disabled |
| Phase buttons | Disabled with "Reconnect Google to continue." Sign out and Close account still work |
| Close | Close day is disabled with "Reconnect Google to close the day."; if approval ends during a close, the day stays open ([page 29](29-close-copy-and-recovery.md)) |
| Uploading earlier days | Paused: "Earlier days wait until you reconnect." ([page 28](28-connect-a-folder.md)) |

Reconnect opens Google's approval again, through LifeBuckets' server, with page 28's outcomes: blocked, cancelled, or another account (`account_mismatch`). It resumes with the recorded folder and tracker, with no picking again; if either no longer exists, Connect runs again (05). After it, the band goes and the queue is sent. A member removed from the Drive allowlist gets 403 `not_invited` before `grant_ended`, so the band shows "Google Drive isn't open to your account yet." with no Reconnect (05).
