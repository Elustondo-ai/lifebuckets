# The tree: the whole map, as a view

PME asked to keep the full tree and its coloring (slides 9 and 10). In Sprint 009 it was the Plan screen. In v2.1 it is a view that the menu opens while a day is open, showing the same plan as the overview and A to G. Every category, bucket and sub-bucket appears, with its circle and square. Return goes back to where the user was.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). It reuses Sprint 009's map rows, [page 13](13-map-row-layout.md). Updated on 11 December 2026 for SPRINT-012, on Pablo's D5: the Not today label; Sprint 010 built the earlier version, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built.

<a href="v2/images/06-tree.png"><img src="v2/images/06-tree.png" width="300" alt="MOCKUP. ‹ LifeBuckets tree; A view of today's plan, opened from A–G. Scroll for B to G.; the color key; A-Life's header with pairs that match its rows; rows A0 Awareness to A8 Reflect, with A2 Body open on A21 Fasting, A22 Walk and A23 Yoga, and A3 We closed with 4 children; Return to A–G planning."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 9 December 2026 on v2.1's example data. The header's pairs come from the same values as the rows.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Header title | ‹ LifeBuckets tree | "Return to {origin}" | Works like Return |
| 2 | Intro, 14 px grey | A view of today's plan, opened from {origin}. | Plain text | In Feel, Do and Close it adds: "Read-only here. Marks change in Plan, or on Do and Close themselves." |
| 3 | Color key | As on [page 02](02-shared-layout-and-states.md) | A list | A white Not today square shows its small "Not today" label beside it (D5) |
| 4 | Category row, 70 px, a button | {code} {name} and its strip of pairs | Name, with `aria-expanded` | Toggles the category. The strip has one pair per bucket, from the same values as the rows ([page 13](13-map-row-layout.md)) |
| 5 | Status circle button | (mark only) | "Status for Mind: red. Tap for yellow." | 44 × 44 px; a button only in Plan |
| 6 | Action square button | (mark only) | "Action for Mind: yellow, warning. Tap for green." | 44 × 44 px; a button only in Plan |
| 7 | Name, a button | {code} {name} | "Open A1 Mind's page" | Opens the [workspace](20-bucket-workspace.md) as a further view |
| 8 | Children toggle, on a parent's row, 44 × 44 px | ▸ {count} or ▾ | "Show A3 We's 4 sub-buckets", `aria-expanded` | Moved off the name, which now opens the page |
| 9 | Sub-bucket rows | As bucket rows, indented 20 px | As 5 to 7 | Under their parent, in tracker order |
| 10 | Return | ‹ Return to {origin}, such as "‹ Return to A–G planning" | The same | `return` ([page 22](22-menu-views-and-return.md)) |

Row grid at 375 px: `44px 44px 36px minmax(0, 1fr) 44px`. The last column holds the children toggle, or stays empty. The name keeps about 165 px.

## Rules

- **What opens.** The tree starts collapsed, as in Sprint 009. The category the user came from is the exception and starts open: from A to G at B, B-Things is open.
- **When it edits**, proposed by 08 from 03's review and Confirmed by Pablo on 10 December. In Plan it edits today's plan: circles and squares change at once and queue. In Feel, Do and Close it is read-only: marks aren't buttons, names still open workspaces, and marks are made on Do's and Close's own screens. On New day and Closed there is no tree, as Pablo decided on 9 December that no map shows without an open day; the menu leaves it out.
- **The same values everywhere.** The strip, the rows, the overview and A to G draw one model with the queue laid over it, so a square never differs between screens. Before planning, all squares are white.
- **No more waiting.** The tree's slowness in DEV was LifeBuckets' own rate limit; with batches, its taps no longer wait ([page 24](24-sync-chip.md)).

## States

| State | What changes |
| --- | --- |
| Loading, failure, empty Daily tab | Sprint 009's map states, unchanged |
| Changes waiting, refused, or offline | As on [page 02](02-shared-layout-and-states.md) |
| An unknown value | Striped; a tap sends nothing (S006-AC04) |
