# Local mode: buckets saved only in this browser

A newly registered user's tracker lives in their browser until they connect Google Drive. Everything works: they can open a day, check in, plan, mark results and close it. A notice on every screen says plainly where the work is and what could erase it. Local work is always kept, even after signing out. When the copy can't be found, the app says so and never quietly starts again.

**Status.** New on 11 December 2026 for SPRINT-012 (R1), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): D4 "Always keep" and D8 "Owner only for now". Updated on 12 December 2026 for Pablo's Drive architecture of that day: the account menu's three controls, each with a line saying what it does, are on [page 32](32-account-menu-and-drive-approval.md). This is a GUI Specs proposal: not reviewed, and not built. The local store is 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md): one IndexedDB database per account and registration.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Local: Register, or Log in here
    Local --> Local: plan, mark, close: kept in this browser
    Local --> SignedOut: Sign out, work kept
    SignedOut --> Local: Log in in this browser
    SignedOut --> Missing: Log in elsewhere, or data cleared
    Local --> Linked: Connect Google Drive, page 28
```

*Figure: Local mode's states. Every path keeps the browser's work, and a missing copy is explained, never replaced.*

## The local notice

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Notice, under the header on every screen, views included; amber-50 band, 13 px | Saved only in this browser. Clearing browser data or losing this device can erase your work. Connect Google Drive to save your tracker there. | Region "Where your work is saved" | **Confirmed by Pablo** (brief's wording, D4). It can't be dismissed, and it is read once per screen, not on every change |
| 2 | Link button, 44 px, in the notice | Connect Google Drive | The same | Opens [page 28](28-connect-a-folder.md). Missing offline |
| 2a | When Drive isn't open to the account, `driveAllowed: false` | The notice ends after "…can erase your work.", with no link | – | From `GET /api/registration` (05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md)), so it never offers a step that can only refuse |
| 3 | Sync chip | Saved in this browser | "Saved in this browser. Show details" | Grey dot (UI model [page 15](../ui-model/15-local-storage.md)). Local mode has no queue: a change shows as saved once the browser has written it |
| 3a | The chip's panel, when tapped | Your tracker is saved only in this browser. Connect Google Drive to save it there too. Then **Connect Google Drive** (opens [page 28](28-connect-a-folder.md)) and Close | Dialog "Sync" | No Sync now: there is no queue to send. With `driveAllowed: false` the text ends after "…this browser." and there is no Connect button, as in row 2a. Offline, the Connect button is missing, as in row 2. Proposed by 08, 12 December, after the dev test (F3) |

## The profile menu, in local mode

The avatar's panel lists the signed-in account, then "Connect Google Drive", "Sign out" and, after a divider, "Close account…" in red, each with the line [page 32](32-account-menu-and-drive-approval.md) gives it ([page 30](30-close-account.md)). The old item "Sign out and clear this device" becomes "Sign out". **Sign out keeps local work** (D4) and says so once: "Signed out. Your buckets stay in this browser; log in here to continue." Existing linked users keep "Link a different tracker" (Existing, kept); local users never see a spreadsheet link (R2).

## The assistant in local mode

The assistant stays owner-only and is blocked in local mode (D8); the server refuses an ask from a `local` member. Since SPRINT-014, local mode shows no command bar at all ([page 01](01-navigation.md), row 5; [07 page 55](../../07-planning/55-sprint-014-voice-commands.md), C10), so the earlier dimmed round microphone and its "works once your tracker is in Google Drive" sheet are gone. No assistant request is made. Other users see no bar, as before ([page 12](12-assistant-bar.md)).

## When the copy isn't here

05 designs the detection ([page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md)): the membership keeps the latest local snapshot's day and count, so the app can tell when a copy should exist but isn't here. **Confirmed by Pablo** (brief): explain, never silently replace. The starter never replaces the work, and this browser offers no way to start again or to connect Drive (Pablo, "Explain only"). The local notice and the profile menu leave out Connect Google Drive on this screen.

| Situation | Exact text | Buttons |
| --- | --- | --- |
| `local-missing`: a copy should exist but isn't in this browser, or is behind | **Your LifeBuckets tracker isn't in this browser.** It's in the browser where you made it, unless that browser's data was cleared. To use it on more than one device, open LifeBuckets in that browser and connect Google Drive there. | **Sign out** only. No "Start again here" and no Connect Google Drive here, since this browser doesn't hold the tracker (**Confirmed by Pablo**, 11 December, "Explain only") |
| The copy can't be opened (an IndexedDB error) | **LifeBuckets can't read its data in this browser.** Nothing was changed. Try reloading; if it keeps happening, open LifeBuckets in the browser you used before. | **Reload** · Sign out |
| Storage full (`QuotaExceededError`) | The change keeps its "Not saved" mark, and the page says: This browser is out of space for LifeBuckets, so your last change wasn't kept. Free some space, download your data, or connect Google Drive. The open day stays as it was. | **Download my data** · Connect Google Drive |

On first use the app asks the browser to keep its data for good; some browsers ask the user to allow it.

## Rules

- **Untrusted devices too.** In local mode, work is kept in this browser whether or not the device is marked trusted; the notice is the only warning (D4). An untrusted device asks to sign in each time, then shows the work kept there.
- **Two accounts on one browser** stay apart by registration: each sees only its own buckets.
- **Offline**, a signed-in local user keeps working, and every phase button works, since nothing waits for a server. Registering, logging in, connecting Drive and the assistant need a connection. That phase buttons work offline here is for the UI model to confirm.
- **Close day in local mode** saves a snapshot in this browser and never claims a Drive copy ([page 29](29-close-copy-and-recovery.md)).
