# SC-04 Reopen the map without a connection

The owner wants their map on a device they trust even when there is no network, such as on a plane or in a basement. They opt in when signing in, and the app is honest about what it can and cannot show offline.
Illustrates [UC-01 Sign in](02-use-cases.md) and [UC-02 Review the life map](02-use-cases.md) in the [system model](01-system-model.md). Status: built, in September. **Superseded behavior:** since Sprint 006 the trusted device keeps the last tracker answer instead of a Firestore cache, read-only with its load time ([UC-11 (l)](16-tracker-sheet-life-map.md)); the proposed daily cycle adds the phase.

![Life map on a 1440-pixel desktop after an offline restart. The header shows "LifeBuckets", the avatar "P" and "Wednesday, Sep 9". Category C Work is expanded with eight luckets, C1 Work-Plan to C8 BePro=Learn, all with empty circles and squares. The other categories show small matrices. The footer reads "Offline · previously loaded data", "Remembered on this trusted device", "Color changes save locally · server sync is not connected" and "Sample data · color meanings are not assigned".](../../09-build-and-test/sprint-003-evidence/offline-restart.png)

*Screenshot: Sprint 003 evidence, September 2026, 1440 px wide. The browser was restarted with the network off after an online load on the local emulators. Sample data; the empty marks mean "not recorded". The e2e suite rewrites this file on every run; this caption describes the copy at commit `5737a9b`.*

## Setting

- **Actors:** the owner; Cloud Firestore, through the copy cached on the device.
- **Trigger:** the owner opens LifeBuckets while offline.
- **Preconditions:** the owner ticked "Remember data on this trusted device" when signing in, and the map loaded once online. The browser supports persistent storage, service workers and Web Locks.

## Main flow

1. At sign-in the owner ticks "Remember data on this trusted device". After the map loads, the footer says "Remembered on this trusted device".
2. The owner closes the browser.
3. Later, with no connection, the owner opens LifeBuckets. The saved app shell opens, and the map is built from the cached profile and rows.
4. The map shows the same open day and the same local color changes as before. Categories still open and close.
5. The footer says "Offline · previously loaded data". It does not claim the server has acknowledged anything.
6. When the connection returns, the footer changes to "Server data received".

## Alternatives and failures

- **The owner signed in "session only":** the footer warned "Session only · offline restart unavailable". After a restart they must sign in again, which needs a connection.
- **Data was never cached, or was evicted:** "Account data is not available offline. Reconnect to load it." or "Hierarchy data is not available offline. Reconnect to load it."
- **The browser cannot persist data:** "Persistence is unavailable. Uncheck remember data and sign in for this session."
- **No service worker:** "Offline app reopening is unavailable in this browser." A first visit with no connection is not supported.
- **A new version is waiting:** "An app update is ready. Close all LifeBuckets tabs and reopen to use it."

## Observable outcome

The previously loaded map, its open day and its local changes are usable offline. Anything missing is reported as missing, and no data is ever made up.
The Sprint 001 test report (`docs/09-build-and-test/sprint-001-test-report.md`) (S1-05, S1-06) records these checks as passing in a fresh browser process in September 2026. They were not re-run here.

## Open questions

- The trusted-device choice must be ticked again at every sign-in. Is that intended (OD-09)?
- How long should cached personal data stay on a trusted device? No document says.

Migrated from the LB-010 scenarios in `docs/08-low-level-design/acceptance/offline-and-ownership.feature` and the offline outcome in the first-screen intent (`docs/02-intent/intent.md`). Paths to old documents refer to commit `5737a9b`.
