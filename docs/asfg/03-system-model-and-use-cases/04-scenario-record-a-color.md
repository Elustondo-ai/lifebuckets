# SC-02 Record a color on one lucket

While reviewing the map, the owner marks how one area stands, or what was done about it on the open day, by picking one of five colors. The choice is saved in this browser only and the app says so.
Illustrates [UC-03 Record a color locally](02-use-cases.md), which extends UC-02 Review the life map in the [system model](01-system-model.md). Status: built, local only, in September. **Superseded behavior:** since Sprint 006 the chosen color is written to the tracker, not kept in this browser ([UC-11](16-tracker-sheet-life-map.md)). The proposed daily cycle adds tap to step, with the palette on a long press ([03's daily-cycle review](17-daily-cycle-alignment-review.md)).

![Color palette open over the life map on a 320-pixel phone. The dialog is titled "Condition · Work-Plan" and lists Blue, Green, White with a check mark, Yellow and Red, each with a round swatch. Below the list it says "Saved locally · server sync is not connected", with a Cancel button. Behind the dialog the Work category is expanded. The footer reads "Remembered on this trusted device" and "2 local color changes · not sent to server".](../../09-build-and-test/sprint-003-evidence/palette-320.png)

*Screenshot: Sprint 003 evidence, September 2026, 320 px wide, local emulators with synthetic sample data, signed in as a trusted device. The colors are illustrative. The e2e suite rewrites this file on every run; this caption describes the copy at commit `5737a9b`.*

## Setting

- **Actor:** the owner. No supporting system takes part: nothing is sent to the network.
- **Trigger:** the owner taps a lucket's circle (condition) or square (action).
- **Preconditions:** the map is showing ([SC-01](03-scenario-morning-review.md)). The browser can read the stored local changes. Recording an action also needs an open day.

## Main flow

1. The owner taps the circle on C1 Work-Plan. A dialog titled "Condition · Work-Plan" lists Blue, Green, White, Yellow and Red, with the current choice checked and focused.
2. The owner picks Green. The dialog says "Saving locally…", closes, and returns focus to the circle.
3. The circle turns green in the row and in the Work matrix. The footer now counts "1 local color change · not sent to server".
4. The owner taps the square on the same lucket. The dialog reads "Action · Work-Plan". The chosen color is saved for the open day, never for today's clock date.

## Alternatives and failures

- **Cancel, Escape or a tap outside** closes the dialog with nothing changed.
- **No open day:** the square is disabled, with the hint "Set an open day before assigning an action color".
- **The save fails:** "Could not save this color locally. Your previous saved choice is unchanged. Please try again."
- **Stored changes cannot be read:** editing is switched off with "Local changes could not be read. Editing is unavailable; stored changes have not been cleared."
- **Session only:** changes are kept in memory, and the footer adds "Local changes last only for this session". On a trusted device they survive a reload and an offline restart.
- **New server data arrives:** the local choice stays on top of it.

## Observable outcome

Only the chosen property of the chosen lucket changes, and the category matrix matches the row. The footer counts the unsent changes. Nothing is written to the server; the database rules would refuse it anyway. Signing out erases the changes ([SC-05](07-scenario-sign-out-and-clear.md)).
The Sprint 002 report (`docs/09-build-and-test/sprint-002-report.md`) records 18 passing browser tests, seven of them for color editing, in September 2026. They were not re-run here.

## Open questions

- What do the colors mean (OD-01)? White is a deliberate choice; an empty mark means "not recorded".
- How and when should local changes reach the server (UC-09, OD-05)? The Sprint 004 review (`docs/10-qa-review/sprint-004-review.md`) found 18 unsent changes on one device.
- The documents forbid deriving an action from a condition. Should that rule be stated to the owner on screen?

Migrated from the Sprint 002 plan (`docs/07-planning/sprints/sprint-002-local-color-editing/01-sprint-plan.md`) and contracts (`docs/07-planning/sprints/sprint-002-local-color-editing/02-components-and-contracts.md`), and from LB-006 and LB-013 in `docs/08-low-level-design/acceptance/screen.feature`. The Sprint 002 plan swaps the circle and the square; see [documents versus code](10-documents-versus-code.md). Paths to old documents refer to commit `5737a9b`.
