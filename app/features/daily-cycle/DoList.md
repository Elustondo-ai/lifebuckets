# Do

[Source: DoList.tsx](DoList.tsx) lists only what was planned, in map order (GUI page 08, S010-AC08).

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/10-do.png" width="260" alt="MOCKUP. Do: the date, 1 of 4 done with a bar, and cards with square, underlined name, Current Focus and Done or ✓ Done.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Progress | "{d} of {n} done", a progress bar, and "· everything planned is done" at the end. |
| Card | The square (a [ColorPicker](../life-map/ColorPicker.md) with the waiting dot), the name as an underlined button that opens the workspace ("Open A1 Mind's page"), Current Focus, and Done ("Mark A1 Mind done"), which queues blue. A blue row is struck through, with "✓ Done". |
| Empty | "Nothing is planned for today." / "Go back to Plan to choose." |
| Buttons | **‹ Back to Plan** (landing on detailed thinking's end) and **Go to Close**, both dark and disabled offline. |

`useOutcome(row)` is the queued Done and Not today that [Close](CloseDay.md) reuses.

**Sprint 012.** A Not today item, white with its outcome, leaves Do and is counted apart: "{t} not today" under the progress, so Do agrees with Close.

**Voice (SPRINT-015, catalog page 06).** A row's Done is `do.done:{itemId}`, whose Undo puts the square's earlier color back (the registry's `undo: "square"`), and its name is `name:{itemId}`. "‹ Back to Plan" is `do.back-to-plan` and Go to Close is `do.go-to-close`; both move the day, so a voice command waits for a yes, and each Undo asks to move the day the other way again.
