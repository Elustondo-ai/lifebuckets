# SC-01 Morning review on a phone

The owner opens LifeBuckets on their phone to see how their life areas stand and what is happening about each one on the open day. They can open a category for a closer look without losing sight of the others.
Illustrates [UC-01 Sign in](02-use-cases.md) and [UC-02 Review the life map](02-use-cases.md) in the [system model](01-system-model.md). Status: built.

![Life map on a 320-pixel phone. The header shows "LifeBuckets", the avatar "P" and the open day "Wednesday, Sep 9". Categories A Life and C Work are expanded. Each lucket row shows a colored circle, a colored square, a gray code such as A1, and a name such as Mind. Collapsed categories B Things and D Friends to G Fun each show a small matrix of circles above squares. The footer reads "Server data received", "Session only · offline restart unavailable" and "Sample data · color meanings are not assigned".](../../09-build-and-test/sprint-003-evidence/expanded-320.png)

*Screenshot: Sprint 003 evidence, September 2026, 320 px wide, local emulators with synthetic sample data. The colors are illustrative and mean nothing yet. The current code also shows an "Assistant ↗" link above the header, which this capture predates. The e2e suite rewrites this file on every run; this caption describes the copy at commit `5737a9b`.*

## Setting

- **Actors:** the owner; Firebase Authentication; Cloud Firestore.
- **Trigger:** the owner opens the app.
- **Preconditions:** the owner's profile and 56 rows exist, created by the initializer script. The profile holds an open day. The phone is online.

## Main flow

1. The sign-in screen reads "Sign in to revisit your map, at your own pace." The owner signs in with Google (in production) and leaves "Remember data on this trusted device" unticked.
2. The app shows "Loading your life map…" while it reads the owner's profile and rows.
3. The header shows LifeBuckets, the avatar "P" and the open day, for example "Wednesday, Sep 9".
4. Seven category rows appear. Each has a small matrix with one column per lucket, in list order: the condition circle above the action square. No count, average or category color is shown.
5. The owner taps Life, then Work. Both open in place, and the other categories stay visible. Each lucket row shows its circle, square, code, name and optional details. Long text wraps instead of scrolling sideways.
6. The owner taps Work again. It closes, and Life stays open. Keyboard users get the same behavior, because each category row is a button that reports whether it is expanded.

## Alternatives and failures

- **A broken hierarchy** (a missing level, a duplicated code) shows "Unable to load your map." and a "Sign out and retry" button. A partial map is never drawn.
- **An owner with no rows** sees "Your life map has no rows yet."
- **An action stored for another date** shows an empty square, read out as "not recorded for this day". An unrecognized color is read as "unknown value".
- **A category with more than 10 luckets** shows "More than 10 luckets · expand to view all" instead of a matrix.

## Observable outcome

All 7 categories and 49 luckets appear with their codes, names and order unchanged. Every matrix mark matches its expanded row. The footer says "Server data received", "Session only · offline restart unavailable" and "Color changes save locally · server sync is not connected".
The Sprint 001 test report (`docs/09-build-and-test/sprint-001-test-report.md`) (S1-01 to S1-03) and Sprint 003 validation (`docs/09-build-and-test/sprint-003-validation.md`) record these checks as passing in September 2026. They were not re-run for this package.

## Open questions

- What do the five colors mean (OD-01)? Screen readers currently say "illustrative color; meaning pending".
- Should expanded categories be remembered, and per device or everywhere (OD-07)? Today they reset on every visit.
- The avatar shows "P" for every account. Is that intended?

Migrated from the screen scenarios in `docs/08-low-level-design/acceptance/screen.feature` (LB-001 to LB-007, LB-013) and the outcomes in the first-screen intent (`docs/02-intent/intent.md`). The row order there differs from the code; see [documents versus code](10-documents-versus-code.md). Paths to old documents refer to commit `5737a9b`.
