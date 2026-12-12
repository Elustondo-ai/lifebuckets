# SPRINT-012 use cases: close the day into a copy, close the account, disconnect Google

A day should be saved as a readable copy of the whole spreadsheet before it is reset, and someone who leaves LifeBuckets should keep their data: every file in Drive, or a download of work kept only in the browser. These three use cases say what the user does and sees. [Page 19](19-sprint-012-register-and-connect.md) covers registering and connecting a folder, and [SC-11](21-scenario-walkthrough-one-identity.md) walks through both pages.
**Status.** Proposed by ASFG-03 on 11 December 2026, revised on 12 December for that day's decisions; nothing is built. Sources: Pablo's brief, R3 and R4; his decisions on Planning's [page 40](../07-planning/40-sprint-012-decisions-and-scope.md) (`02fed7fde0e1`); 05's pages [27](../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md) (`a7ba031cbcd8`) and [29](../05-high-level-design-and-architecture/29-sprint-012-proposed-adrs.md) (`50564825d2a8`); 08's GUI pages [29](../08-low-level-design/gui-specs/29-close-copy-and-recovery.md), [30](../08-low-level-design/gui-specs/30-close-account.md) and [32](../08-low-level-design/gui-specs/32-account-menu-and-drive-approval.md); and 04's [criteria](../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md) (`149d089582f9`). UC-21 replaces UC-08's History-tab close for everyone.

![Concept mockup of two phone screens. Left: Connect Google Drive explains that LifeBuckets creates the tracker and a History folder in the user's own Drive, visible to anyone the folder is shared with, and shows the folder chosen, the tracker copied with today open, and earlier days uploading, 2 of 4. Right: Closed at 19:54, Wednesday, Dec 10 is saved, with the copy's name 2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z, Open in Google Sheets, the counts 12 planned, 3 done, 2 under control, 7 not today, 0 to resolve, and Plan Thursday, Dec 11 now.](images/sprint-012-connect-close-mockup.svg)

*Concept mockup drawn by 03 for these use cases; not the app and not 08's specification. The copy's name follows the brief's example.*

```mermaid
flowchart LR
    accTitle: What the user sees when Close day succeeds or fails
    accDescr: Close day saves waiting changes and reads again, copies the whole sheet into History and verifies it, then resets the live day. A changed tracker or a failed copy leaves the day open and says why. A failed reset finds the verified copy, rechecks and resumes.
    r["Every open lucket<br/>resolved"] --> f["Save waiting changes,<br/>read again, compare"]
    f -- "changed or unsaved" --> stop["Day stays open,<br/>and the page says why"]
    f --> c["Copy the whole Sheet<br/>into History, verify"]
    c -- "copy fails" --> stop
    c --> z["Reset the<br/>live day"]
    z -- "reset fails" --> again["Find the verified copy,<br/>recheck, resume"]
    again --> z
    z --> done["Closed: where it was<br/>saved; plan tomorrow"]
```

*Figure: Close day as the user experiences it. One close makes one copy and one reset, whatever is retried, and no failure loses the day.*

## UC-21 Close the day into a copy (replaces UC-08)

- **Goal:** end the day, with a readable copy of it saved first.
- **Flow, connected:** on Close the user resolves each open lucket. The counts agree with the check, for example "12 planned · 3 done · 2 under control · 7 not today · 0 to resolve"; green closes as it is, and Not today is counted from its recorded outcome, never from a color (D5). Close day saves waiting changes, reads again and compares. It then makes a native copy of the whole spreadsheet in the History folder, named with the business day and the close time, such as "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z", and verifies it. Only then does it reset the live day: Action squares white, the check-in and reflections cleared, and the closure recorded. Status circles, Current Focus and the layout stay. Closed says where the day was saved, opens the copy, and offers to plan tomorrow.
- **A tracker linked before SPRINT-012 (D3):** its next Close day first asks for a folder, chosen in LifeBuckets' folder list after an allowlisted user's consent. The tracker stays where it is and is used by its recorded ID, even outside the folder. Cancelling or denying leaves the day open. The History and History-Legacy tabs are never changed, and no close appends History rows again.
- **Local:** Close day saves a complete browser snapshot and resets in one step, and never claims a Drive copy. If storage is full, the day stays open and the page says so.
- **Failures:** if the copy fails or access expires, the day stays open and intact, and the page explains the next safe step. A copy that fails its check is kept, named "(not verified)", and never trashed. If the copy exists but the reset failed, LifeBuckets finds the verified copy by registration, file and day, rechecks the tracker, then resumes or pauses. A double tap, a lost answer or another device still gives one copy and one reset. An edit made during the close is detected, and newer work is protected.
- **Close is final,** as before: a closed day can't be reopened.

## UC-22 Close account

- **Goal:** leave LifeBuckets and keep one's data.
- **Flow:** Close account sits in the profile menu, apart from Sign out and Close day. The first confirmation names the account and says what is disconnected, what stays in Drive and what happens to work only in this browser. Unsaved changes are resolved first, a download is offered (D7), and the user can cancel. It needs a recent sign-in. The second confirmation is a separate deliberate act, such as typing CLOSE within a short time. LifeBuckets then revokes its Google access, which ends Drive, and Calendar and Tasks once built (Pablo, 11 December: "Yes, revoke"). The membership and every server record end, the old registration can no longer be used, and the user is signed out.
- **Connected to Drive:** no file changes. The Sheet, the open day, every daily copy, the folder, its sharing and the work in this browser stay. The page says only LifeBuckets' access was revoked, never sharing, and tells the user how to remove a linked tracker's Editor share with LifeBuckets' service account and any sharing they added.
- **Local only, never connected (D7, refined on 11 December):** the download is offered first, and once both confirmations are given and the server has confirmed the closure, this account's tracker and day snapshots are deleted from the browser. Another account's work in the same browser stays.
- **In both:** closing the account never closes the day, and cancelling at either step deletes nothing.
- **Exceptions:** cancelling, wrong text, an expired step, another identity or a replay change nothing. Old sessions cannot submit edits. Registering again with the same Google identity starts a fresh workspace, in another folder or the original, and the old files stay separate and unchanged.

## UC-23 Disconnect Google

- **Goal:** take back LifeBuckets' Google access without leaving LifeBuckets.
- **Flow:** the account menu shows Disconnect Google, Sign out and Close account apart, each with a line saying what it does. Disconnect Google asks "Disconnect Google?" and sends any waiting changes first. It then revokes LifeBuckets' access at Google and forgets the approval. It is named for Google, not Drive, because Google's revoke ends every scope, Calendar and Tasks included once built. "Google is disconnected. Your files are still in Drive." The account stays, and until the user reconnects, "Drive needs approval" says LifeBuckets can't open or save the tracker. Reconnect resumes the same folder and tracker with no picking.
- **Exceptions:** changes that can't be sent are named, with Disconnect anyway; on a device not marked trusted they are lost if the tab closes. If Google refuses the revoke, nothing changes and the page asks to try again. Sign out, by contrast, revokes nothing and keeps local work.
