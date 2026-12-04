# What LifeBuckets is

LifeBuckets is a personal system for observing, organizing and improving one's life.
Its one user is the person whose life is mapped. They review their life areas on a phone or a desktop browser, at their own pace.
The documents mention collaboration only as a future possibility. In the code, an account sees only its own data, and in production only one owner may use the Assistant.

The application has two screens.

![Life map on a 420-pixel phone viewport. The header shows "LifeBuckets", the avatar "P" and the open day "Wednesday, Sep 9". Below it are seven collapsed category rows, A Life to G Fun. Each row has a small matrix of colored circles (condition) above colored squares (action). Footer notes say the data came from the server, the sign-in is session only, color changes save locally, and the data is sample data.](images/life-map-collapsed-sprint-003.png)

*The life map, collapsed. Captured as Sprint 003 evidence in September 2026, using the synthetic `colors` account on the local emulators. The colors are sample data with no assigned meaning. The current code also shows an "Assistant ↗" link above the header once the map has loaded; this capture predates that link. Copied from `docs/09-build-and-test/sprint-003-evidence/collapsed-420.png` at commit `5737a9b`; the e2e tests can overwrite that original.*

![The Assistant on a 390-pixel phone viewport. A "← Life map" link sits above the title "Assistant" with the subtitle "Local test · simulated replies" and a "New chat" button. The chat area shows the greeting "A little space to talk." and a "Say hello" prompt. At the bottom is a message box with a microphone button and a notice that chats are temporary.](images/assistant-dictation-sprint-005.png)

*The Assistant, captured as Sprint 005 evidence on 13 September 2026, using the local simulated chat provider. With the live provider, the subtitle reads "A conversation with GPT". Copied from `docs/09-engineering/sprint-005/assistant-phone-dictation.png` at commit `5737a9b`.*

## What the code does today

**Life map (`/`).** After sign-in, the app reads the owner's profile and hierarchy from Cloud Firestore and shows seven categories.
Expanding a category lists its luckets. Each lucket has a circle for its *condition* and a square for the *action* recorded on the open day.
Tapping an indicator opens a palette of five colors. The chosen color is saved **only in this browser**. The server copy never changes, and the footer says so.

**Offline use.** When the user ticks "Remember data on this trusted device", Firestore's persistent cache and a service worker let the map reopen without a connection.
Signing out clears the cached data and any unsent color changes from the device, after a confirmation.

**Assistant (`/assistant`).** A ChatKit chat with GPT. The user can type or dictate a message, and dictation produces editable text.
The model is told that it cannot see the life map, and the server sends it only the conversation text.
Conversations live in server memory for up to 30 minutes, or until the server restarts.

## What it does not do

- It does not save color changes on the server. Client writes are denied by the Firestore rules.
- It does not close a day or move to the next date. The open day changes only when someone edits the stored record.
- It does not connect to the Google Drive folders, the Google Sheets tracker or the Apple Reminders the owner already uses.
- It has no sharing, collaboration or multi-user Assistant.

The documents treat these as open decisions or future work. See `docs/07-planning/open-decisions.md` and `docs/07-planning/backlog.md` at commit `5737a9b`.
For how the pieces connect, read the [system context](02-system-context.md).
