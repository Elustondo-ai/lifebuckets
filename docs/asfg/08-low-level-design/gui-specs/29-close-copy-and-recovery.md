# Close day with a copy: the steps, the folder step, and recovery

Close day no longer appends rows to a History tab. For a tracker in Drive, it saves a native copy of the whole spreadsheet in the History folder and checks it. Only then does it clear the live day. In local mode it saves a snapshot in the browser instead. If anything goes wrong, the day stays open and intact, and the screen says what happened and what to do next. [Page 09](09-close.md) is the review screen; this page is what happens after the Close day tap.

**Status.** New on 11 December 2026 for SPRINT-012 (R3), on Pablo's D2, D3 "Force a folder" and D4 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief's recovery cases. Updated on 12 December 2026 for Pablo's Drive architecture of that day: approval that ends before or during a close keeps the day open, with Reconnect ([page 32](32-account-menu-and-drive-approval.md)). This is a GUI Specs proposal: not reviewed, and not built. The design is 05's [page 27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md): a close record with the states started, copied, verified, reset and done, and no reset without a verified, rechecked copy. Updated again on 12 December for the full `drive` scope (**Confirmed by Pablo**): D3's step needs only the folder, and the second pick is gone.

```mermaid
flowchart LR
    t["Close day"] --> f{"Linked user<br/>with no folder?"}
    f -->|yes| fs["Folder step, D3"] --> s1
    f -->|no| s1["Saving your changes"] --> s2["Checking your tracker"] --> s3["Copying the day<br/>to Google Drive"] --> s4["Checking the copy"] --> s5["Clearing today"] --> c["Closed, with<br/>where the copy went"]
    s2 & s3 & s4 -->|"fails"| o["Day still open<br/>and unchanged"]
    s5 -->|"fails"| p["Copy kept;<br/>Finish closing resumes"]
```

*Figure: The steps for a tracker in Drive. Until "Clearing today" begins, a failure leaves the live day untouched.*

## What the Close day button says

| Label | When | What happens meanwhile |
| --- | --- | --- |
| Saving your changes… | While the queue is sent ([page 24](24-sync-chip.md)) | A refused change stops the close and keeps its "Not saved" mark |
| Saving a copy of your day… | While the close request runs | The server checks the open day, revision, rows and totals; copies the whole Sheet into History as "{day} — LifeBuckets — {UTC close time}", such as "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z"; checks the copy; then clears today. Action squares go white, and the check-in, reflections and outcomes are cleared. Status circles, Current Focus and everything else stay |
| Still closing… This can take a minute. | After 10 s with no answer | The page checks the close record until it ends |

The button is disabled throughout, and its label is a polite live region. The copy's name follows the brief (**Confirmed by Pablo**), and the close's answer names it, so [Closed](10-closed.md) says "Saved to History as {name}". The wording follows UI model pages [17](../ui-model/17-close-with-a-copy.md) and [18](../ui-model/18-close-recovery.md).

## A linked user with no folder yet (D3)

At the first Close day after SPRINT-012, a linked user in state `linked_no_folder` chooses their LifeBuckets folder before the copy; a close that skips this step gets 409 `folder_needed` and shows the folder step. A sheet says: **"Choose where saved days go."** From now on, Close day saves a copy of your whole tracker in a History folder inside the folder you choose. Your tracker stays where it is, and your old History tabs stay as they are. The buttons are **Choose a folder**, which opens [page 28](28-connect-a-folder.md)'s rows 3, 4 and 4a, Google's approval and then its folder list, and Cancel. Under the full `drive` scope one pick is enough: LifeBuckets opens the recorded tracker by its ID, even outside the folder, as the one file allowed there (05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md)). Cancel or a refusal gives "No folder chosen. Your day is still open, and nothing was copied." **Not on the Drive allowlist** (Pablo, "Anyone locally"; 05): an unlisted linked user isn't migrated, so LifeBuckets stops using their tracker, which stays untouched, and they may register for local mode. Someone removed after migration gets 403 `not_invited` at the folder step: "Google Drive isn't open to your account yet, so today can't be saved there. Your day stays open. Ask {who to ask} to add your account." with **Back to my day**. Their shared tracker keeps working until they're added, and there's no History-tab fallback.

## When something goes wrong

The server keeps a close record that survives a restart, so a retry resumes where the close stopped, and a finished close answers again with the same copy (05's [page 27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md)). The screen's states follow UI model [page 18](../ui-model/18-close-recovery.md): `resolving`, `saving`, `copying`, `verifying`, `resetting` and `closed`, with the outcomes `copy-failed`, `close-in-progress` and `changed-during-close`.

| Case, from the brief, 05 and the UI model | Code | Exact text | Buttons |
| --- | --- | --- | --- |
| The copy fails | 502 `copy_failed`, safe to retry | **Your day is still open. The copy couldn't be saved.** | **Try again** |
| Google access ended | 403 `grant_ended` | **Your day is still open. Google Drive needs your approval again, so the copy couldn't be saved.** | **Reconnect Google**, then Close day again |
| The copy exists, but clearing failed | – | Your copy is saved. Finishing Close day… | None: the next attempt resumes from the record |
| Edited in Sheets during the copy, twice | 409 `changed_during_close` | **Your tracker changed while closing, so nothing was reset.** Review it and close again. Its copies stay in History, marked "(not verified)". | **Review again**, back to Close |
| The copy didn't match | 502 `copy_failed` | **Your day is still open. The copy couldn't be checked.** LifeBuckets kept it in History as "(not verified) {name}", and the next try makes a new one. | **Try again** |
| A double tap, a lost answer, or another device | 409 `close_in_progress` | **This day is being closed in another tab or device.** | None; the page checks again and shows the result |

A retry never appends History rows, and one close makes one copy and one clearing, even when retried from another device (brief). A first edit during the copy keeps that copy, marked "(not verified)", and restarts the close once. LifeBuckets never trashes a copy (Pablo, 12 December). Close also shows, under Close day: "Avoid editing your tracker in Google Sheets while Close day runs." ([page 09](09-close.md), element 8).

## Local close

In local mode, Close day reads "Saving the day in this browser…", then "Clearing today…". The snapshot and the clearing happen together. If the browser is full: "This browser is out of space, so the day wasn't saved or cleared. Your day is still open." Local mode never mentions Drive or a copy (brief).
