# Map rows with 44 px tap areas, at phone width

On the tree, the LifeBuckets user taps a lucket's Status circle and Action square many times a day, often with a thumb. Today those buttons are 31 × 33 px. Pablo decided that every mark gets a tap area of at least 44 × 44 px on the whole map ([GQ-03](11-open-questions.md)), and S010-AC06 tests it at 375 px. This page fits two 44 px tap areas, the code and the name into one row at that width.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built. It replaces the row sizes of [page 02](../02-screen-and-rows.md), "Lucket row", whose owner should point there to this page. In v2.1 these rows are the [tree view](23-tree-view.md)'s; A to G's rows are on [page 19](19-planning-a-to-g.md).

<a href="images/13-map-rows.png"><img src="images/13-map-rows.png" width="320" alt="MOCKUP at 375 px. Category A-Life open with its small strip of circles over squares; rows A1 Mind, A2 Body with a dashed name toggle, indented sub-buckets A21 Fasting and A22 with a long name wrapping onto two lines, and A34 Family with Current Focus Martin, Flor under its name. Each circle and square sits centred in a dashed 44 px box. Categories B-Things with its strip and C-Work with the text More than 10 buckets · expand to view all are collapsed."></a>

*Figure: MOCKUP, not the live app. Static HTML at 375 px, rendered in Chrome on 9 December 2026. Dashed boxes mark tap areas and are not drawn in the app.*

## A lucket row, below 400 px

| # | Part | Size at 375 px | Notes |
| --- | --- | --- | --- |
| 1 | Status circle button | 44 × 44 px; mark 19 px, centred | Circles share the tap order, not the meaning ([page 02](02-shared-layout-and-states.md)) |
| 2 | Action square button | 44 × 44 px; mark 19 px, centred | Touches the circle's tap area; the two never overlap |
| 3 | Code | 36 px column, 19 px grey | Three characters fit; a longer code wraps, as today |
| 4 | Name | The rest, about 165 px with the toggle column, after a 6 px gap | Wraps with `overflow-wrap: anywhere`; never scrolls sideways. A leading "{Item ID}-" is dropped on screen only: "A1-Mind" shows as "Mind" ([page 32](../32-v2-answers-for-gui-react.md), answer 7) |
| 5 | Sub-bucket indent | 20 px more left padding; 17 px text | Today's 32 px indent would leave the name too little room |
| 6 | Row height | At least 48 px; rows touch | 4 px between tap areas of rows above and below; a wrapped name grows the row |
| 7 | Category row | Unchanged: 70 px tall, 24 px code, name, 128 px strip | The whole row is one button; the strip's 11 px marks are `aria-hidden` and not tappable |
| 8 | Bucket toggle | v2.1: a 44 × 44 px button at the row's end, ▸ {count} or ▾; the name now opens the bucket's page ([page 23](23-tree-view.md)) | `aria-expanded`, as today |

Grid: `grid-template-columns: 44px 44px 36px minmax(0, 1fr) 44px`, the last column for the toggle, padding 2 px 8 px 2 px 4 px, no gap between the two tap areas. Current Focus wraps under the name in 14 px grey, in the name's column.

## Other widths and screens

- **320 px**, the narrowest today: the same columns leave about 110 px for the name, which wraps more, and nothing scrolls sideways.
- **400 px and wider:** today's sizes return around the 44 px areas: 23 px marks, a 44 px code column, 20 px row padding and 22 px text.
- **The compact strip** keeps today's rules: one pair per bucket row, a circle over a square, never aggregated, and "More than 10 buckets · expand to view all" past ten. Sub-buckets have no pair of their own. A white pair keeps its 1 px outline, so it is seen.
- **Nine pairs for A at 375 px.** DEV's A has nine bucket rows, A0 to A8, so its strip shows nine pairs: 9 × 11 px marks and 3 px gaps make 123 px, inside the 128 px strip. Eight pairs would be an app bug ([page 32](../32-v2-answers-for-gui-react.md), answer 6).
- **The overview** draws each category's pairs larger, with 19 px marks and 4 px gaps, and A to G draws one row per bucket ([page 18](18-overview.md), [page 19](19-planning-a-to-g.md)).
- **Do and Close** use cards, not map rows: [Do](08-do.md) gives each square 44 × 44 px and each Done button at least 72 × 44 px.

Each mark keeps today's 1 px near-black outline. The palette still opens from the mark, on a long press ([page 02](02-shared-layout-and-states.md)).
