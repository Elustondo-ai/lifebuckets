# Daily planning, A to G: one category at a time

After the overview, the LifeBuckets user goes through the seven categories in order, deciding where to put attention today. Each screen lists one category's buckets. Every row has the same circle and square as every other screen, with the square's meaning written in words beside it. A parent's row also says how many of its children are planned, and opens them.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choice 1 of that day: A to G keeps the 8 December square, with its meaning in words, and no Concern or Act buttons ([v2 page 06](v2/06-decisions.md)). Updated on 11 December 2026 for SPRINT-012 (R6), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): Not today is a white square with a stored outcome (D5). Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. A tap on a Not today square plans it again as yellow and clears the outcome.

<a href="v2/images/05-guided-planning.png"><img src="v2/images/05-guided-planning.png" width="300" alt="MOCKUP. Daily planning at A-Life: category tabs A to G with A current; A · Life · 1 of 7, 7 planned; the hint Tap a square: white → yellow → green → blue. Long press for red or any color.; rows A0 Awareness under control, A1 Mind warning, A2 Body 2 of 3 planned › not planned, A3 We 1 of 4 planned › warning, A4 Plan under control, A5 to A8 not planned; the action bar with ‹ Overview, Next: B · Things and the round microphone."></a>

*Figure: MOCKUP, not the live app. A-Life on v2.1's example data, rendered in Chrome on 9 December 2026. The color key, missing from the mockup, sits above the hint. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Steps line | Overview ✓ · **A–G planning** · Detailed thinking | See [page 01](01-navigation.md) | – |
| 2 | Category tabs, seven 44 × 44 px buttons in a row | A B C D E F G | "A-Life, current"; "B-Things" | A tap is a `step` to that category. The current one is filled near-black |
| 3 | Category heading, `<h2>` | {code} · {name} · {i} of 7, and on the right "{k} planned" | "A · Life, 1 of 7, 7 planned" | {k} counts the category's planned squares, children included ([page 07](07-plan.md)) |
| 4 | Color key and hint | The key, as on [page 02](02-shared-layout-and-states.md); then "Tap a square: white → yellow → green → blue. Long press for red or any color." | A list; plain text | 13 px grey |
| 5 | Status circle button | (mark only) | "Status for Mind: red. Tap for yellow." | 44 × 44 px. Changes at once and queues |
| 6 | Name, a button | Code 13 px grey above the name, 17 px: "A1" / "Mind" | "Open A1 Mind's page" | Opens the [workspace](20-bucket-workspace.md) as a view, with Return to A–G planning |
| 7 | Children link, on a parent's row | {p} of {c} planned › | "Body: 2 of 3 sub-buckets planned. Open Body's page" | 44 px tall. Opens the parent's workspace, where its children are. A parent's square is never filled from its children |
| 8 | Meaning, 14 px, right-aligned | Not planned (grey) · Warning · Under control · Done · Bad if missed · Not today (grey, white square with the outcome, D5) | Part of the square's name | Follows the square's color, waiting changes included |
| 9 | Action square button | (mark only) | "Action for Mind: yellow, warning. Tap for green." | 44 × 44 px. A tap steps white → yellow → green → blue and red → yellow; the palette is the backup ([page 02](02-shared-layout-and-states.md)) |
| 10 | Back slot, outlined | ‹ Overview at A; ‹ A · Life at B, and so on | "Back to the overview", "Back to A · Life" | `step` |
| 11 | Forward, outlined | Next: B · Things … ; at G, Continue: Detailed thinking | The label | `step` to the next category, then to `thinking` |
| 12 | Command bar | "Tell LifeBuckets…" | As on [page 01](01-navigation.md), row 5 | [Page 12](12-assistant-bar.md) |

One row per bucket row of the category, in tracker order: A-Life shows A0 to A8. Sub-buckets have no row here. They are planned on their parent's workspace or in the tree, and counted in element 7.

## Sizes at 375 px

Row grid: `44px minmax(0, 1fr) 96px 44px`, no gaps, at least 56 px tall, or 72 px with a children link. The name gets about 167 px and wraps; it never scrolls sideways. The tabs share the width equally, 44 px or more each.

## States

| State | What changes |
| --- | --- |
| A category with no buckets | "No buckets in {name}." Next still works |
| Changes waiting, refused, or offline | As on [page 02](02-shared-layout-and-states.md). This step has no dark button, so it works fully offline on a trusted device |
| Back from a workspace | Return lands on the same category, at the same scroll |
| Example | J1, planning through children: A2 Body's row reads "2 of 3 planned ›" with its own square white, Not planned ([v2 journeys](v2/09-journeys.md)) |
