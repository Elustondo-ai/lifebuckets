# What LifeBuckets is

LifeBuckets is a personal system for observing, organizing and improving one's life.
Each user reviews their own life areas on a phone or a desktop browser, at their own pace. Since Sprint 006, any signed-in Google user can link a Google Sheets tracker that they own, and the life map shows that tracker.
An account sees only its own tracker, and only the owner may use the Assistant. The documents mention collaboration only as a future possibility.

**As of.** This page was corrected on 8 December 2026 against the code at `2cf4df1` on `dev`. Both screenshots are September captures from before Sprint 006. For the tracker-era screens, see 08's [Sprint 006 mockups](../08-low-level-design/images/sprint-006-mockups/README.md), which were drawn from the code.

The application has two screens.

![Life map on a 420-pixel phone viewport. The header shows "LifeBuckets", the avatar "P" and the open day "Wednesday, Sep 9". Below it are seven collapsed category rows, A Life to G Fun. Each row has a small matrix of colored circles (condition) above colored squares (action). Footer notes say the data came from the server, the sign-in is session only, color changes save locally, and the data is sample data.](images/life-map-collapsed-sprint-003.png)

*The life map, collapsed. Captured as Sprint 003 evidence in September 2026, using the synthetic `colors` account on the local emulators. The capture predates Sprint 006, so its rows came from Firestore and its colors were saved only in the browser. Today the rows come from the tracker, colors are saved to the tracker, and the avatar shows each user's own initial. Copied from `docs/09-build-and-test/sprint-003-evidence/collapsed-420.png` at commit `5737a9b`; the e2e tests can overwrite that original.*

![The Assistant on a 390-pixel phone viewport. A "← Life map" link sits above the title "Assistant" with the subtitle "Local test · simulated replies" and a "New chat" button. The chat area shows the greeting "A little space to talk." and a "Say hello" prompt. At the bottom is a message box with a microphone button and a notice that chats are temporary.](images/assistant-dictation-sprint-005.png)

*The Assistant, captured as Sprint 005 evidence on 13 September 2026, using the local simulated chat provider. With the live provider, the subtitle reads "A conversation with GPT". Copied from `docs/09-engineering/sprint-005/assistant-phone-dictation.png` at commit `5737a9b`.*

## What the code does today

**Life map (`/`).** After sign-in, the browser asks the LifeBuckets server for the user's linked tracker. The server reads the tracker's Daily tab, and the map shows its rows in sheet order: categories, buckets and collapsible sub-buckets.
Each row shows its code, its name, a circle for its *condition* (Status), a square for its *action* on the open day (Action Status - Day) and its Current Focus, which is read-only.
**Colors are saved to the tracker.** Tapping a circle or a square opens a palette of five colors. The server writes that one cell, and refuses if the cell has changed since the map loaded. Edits made in the sheet show after a reload.
**Linking.** A user with no linked tracker shares it as Editor with the LifeBuckets service address, then pastes its link. The server links it only if the user's verified Google email owns the sheet.
**The open day and Close day.** The open day is kept in the tracker's LifeBuckets tab. If no day is open, the app opens the device's local date on first load. Close day blanks the Day column and ends the day, keeping no copy.
**Offline use.** On a device marked trusted at sign-in, the app keeps the last tracker it read and shows it offline, read-only, with its load time. Signing out clears it.

**Assistant (`/assistant`).** A ChatKit chat with GPT. The user can type or dictate a message, and dictation produces editable text.
The model is told that it cannot see the life map, and the server sends it only the conversation text. Only the owner sees the link to it.
Conversations live in server memory for up to 30 minutes, or until the server restarts.

## What it does not do

- It does not refresh when the sheet changes, and it queues nothing offline.
- It does not use the owner's Google Drive folders or Apple Reminders. Drive is read only to check who owns a tracker.
- It has no sharing, collaboration or multi-user Assistant.

## Proposed for Sprint 009, not started

The daily-cycle sprint is a draft in 07's [proposal](../07-planning/24-daily-cycle-sprint-proposal.md). It would replace the automatic open and today's Close day.
A day would open only when the user taps Open today, then move through Feel, Plan, Do and Close. A day still open from an earlier date would block opening today until it is closed. Close day would first save the day in the tracker's History tab, and a closed day could not be reopened.
Pablo decided these points (04's [daily-cycle criteria](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), S009-AC01, AC05 and AC19). None of them is built.

For how the pieces connect, read the [system context](02-system-context.md).
