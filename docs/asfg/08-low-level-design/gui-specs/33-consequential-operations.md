# Consequential operations: what the user confirms, and what they're told

Under the full `drive` scope, Google lets LifeBuckets do almost anything in a person's Drive. So LifeBuckets keeps its own rule: no deletion, permission change or other consequential operation without the user's explicit say, and none silently. This page lists every such operation a SPRINT-012 screen can trigger. For each one it gives the confirmation, the buttons, Cancel, and what the user is told afterwards, so 09 can build it and 10 can check it.

**Status.** New on 12 December 2026 for SPRINT-012, on Pablo's confirmation that day of the full `drive` scope and of this rule ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)). This is a GUI Specs proposal: not reviewed, and not built.

```mermaid
flowchart LR
    a["A consequential<br/>operation"] --> n["The screen names it:<br/>what, which files, what stays"]
    n --> b["A button naming the act,<br/>and Cancel"]
    b -->|Cancel| x["Nothing changed"]
    b --> r["Afterwards: what was done,<br/>said once"]
```

*Figure: The pattern every row below follows. An automatic step is either shown to the user or explained as not consequential.*

## Operations the user starts

| Operation | Page | What the confirmation names | Button · Cancel | Told afterwards |
| --- | --- | --- | --- | --- |
| Close account: revoke Google access, end the membership | [30](30-close-account.md) | The account; what closes; what stays in Drive and its sharing; the open day isn't closed | **Continue**, then type CLOSE and **Close account** · Cancel at both | "Your account is closed." with the guidance |
| Delete after download, local-only | 30 | "will be deleted when your account closes", with Download my data first | The same two confirmations | "Its data in this browser is deleted." or `delete_failed` |
| Disconnect Google: revoke access | [32](32-account-menu-and-drive-approval.md) | Drive, and Calendar and Tasks once built; the account, Drive files and browser work stay | **Disconnect** · Cancel | "Google is disconnected. Your files are still in Drive." |
| Disconnect with changes that can't be sent | 32 | How many changes wait; on a device that isn't trusted, that they're lost if the tab closes | **Disconnect anyway** · Cancel | The same note |
| Sign out, losing unsent changes | [24](24-sync-chip.md) | "3 changes haven't reached your tracker. Sign out and lose them?" | **Stay signed in** first · **Sign out and lose them** | Signed out |
| Close day: clear today in the live tracker | [09](09-close.md), [29](29-close-copy-and-recovery.md) | The review screen is the confirmation ([GQ-07](11-open-questions.md)); the line under Close day says what is saved and cleared | **Close day** · ‹ Back to Do | "Saved to History as {name}" |
| Connect Google Drive: create files in the chosen folder | [28](28-connect-a-folder.md) | Where, who can see it, what approving allows, and what moves | **Connect Google Drive** · Not now | "Your tracker is in Google Drive." |
| Use a tracker found in the folder instead of this browser's | [28](28-connect-a-folder.md) | Its name and last change; that its contents stay as they are; that this browser's buckets stay here, unused | **Use this tracker** · Cancel, or **Create a new tracker from this browser** | "Your tracker is in Google Drive." |
| Discard a refused reflection | [20](20-bucket-workspace.md) | "Discard this text? Your tracker doesn't have it." (Proposed, a second tap) | **Discard** · Keep mine | The tracker's text shows |

## What LifeBuckets does by itself, and why it's shown or harmless

| Automatic step | Why | What the user sees |
| --- | --- | --- |
| Keeping a copy that failed its check, renamed "(not verified) {name}" | LifeBuckets' own new file; nothing is deleted, and the copy stays for the user to look at (Pablo, 12 December: never trashed) | Shown: "The copy couldn't be checked. LifeBuckets kept it in History as "(not verified) {name}"" ([29](29-close-copy-and-recovery.md)) |
| Keeping and remaking a copy after an edit during the close, once | The same: the first copy stays, marked "(not verified)" | Shown only if the retry fails, as `changed_during_close` (29) |
| Uploading earlier days after Connect | Creates new files only, after the user connected | The upload band, then a one-time "All earlier days are in Drive" (28) |
| Saving marks, reflections and phase moves | Ordinary edits to the tracker the user chose | The sync chip and the waiting dot (24) |

**Never done by any SPRINT-012 screen:** deleting or trashing any Drive file; changing a file's sharing or owner; moving a file the user made; or writing outside the chosen folder, apart from a linked user's recorded tracker, which D3 leaves where it is. The server refuses any other file outside the folder with 403 `outside_root`, and a screen that meets it says "That file is outside your LifeBuckets folder, so LifeBuckets won't change it." No screen lists the folder's other files. If one ever does, it follows the UI model's names, and any change to such a file joins the first table. The server has no code path for deletion, trash or sharing changes; any such request answers 403 `operation_not_allowed`, shown as "LifeBuckets doesn't do that." (05's [page 30](../../05-high-level-design-and-architecture/30-sprint-012-root-boundary-and-risk.md)).
