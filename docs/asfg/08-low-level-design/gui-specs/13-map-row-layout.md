# Map rows with 44 px tap areas, at phone width

On Plan, the LifeBuckets user taps a lucket's Status circle and Action square many times a day, often with a thumb. Today those buttons are 31 × 33 px. Pablo decided that every mark gets a tap area of at least 44 × 44 px on the whole map ([GQ-03](11-open-questions.md)), and S009-AC06 tests it at 375 px. This page fits two 44 px tap areas, the code and the name into one row at that width.

**Status.** GUI Specs proposal, ASFG-08, 9 December 2026. Not reviewed; nothing is built. It replaces the row sizes of [page 02](../02-screen-and-rows.md), "Lucket row", whose owner should point there to this page. Only Plan shows the map (S009-AC18).

<a href="images/13-map-rows.png"><img src="images/13-map-rows.png" width="320" alt="MOCKUP at 375 px. Category A-Life open with its small strip of circles over squares; rows A1 Mind, A2 Body with a dashed name toggle, indented sub-buckets A21 Fasting and A22 with a long name wrapping onto two lines, and A34 Family with Current Focus Martin, Flor under its name. Each circle and square sits centred in a dashed 44 px box. Categories B-Things with its strip and C-Work with the text More than 10 buckets · expand to view all are collapsed."></a>

*Figure: MOCKUP, not the live app. Static HTML at 375 px, rendered in Chrome on 9 December 2026. Dashed boxes mark tap areas and are not drawn in the app.*

## A lucket row, below 400 px

| # | Part | Size at 375 px | Notes |
| --- | --- | --- | --- |
| 1 | Status circle button | 44 × 44 px; mark 19 px, centred | Circles share the tap order, not the meaning ([page 02](02-shared-layout-and-states.md)) |
| 2 | Action square button | 44 × 44 px; mark 19 px, centred | Touches the circle's tap area; the two never overlap |
| 3 | Code | 36 px column, 19 px grey | Three characters fit; a longer code wraps, as today |
| 4 | Name | The rest, about 209 px, after a 6 px gap | Wraps with `overflow-wrap: anywhere`; never scrolls sideways |
| 5 | Sub-bucket indent | 20 px more left padding; 17 px text | Today's 32 px indent would leave the name too little room |
| 6 | Row height | At least 48 px; rows touch | 4 px between tap areas of rows above and below; a wrapped name grows the row |
| 7 | Category row | Unchanged: 70 px tall, 24 px code, name, 128 px strip | The whole row is one button; the strip's 11 px marks are `aria-hidden` and not tappable |
| 8 | Bucket toggle | The name cell, full width and at least 44 px tall | With ▾ or ▸; `aria-expanded`, as today |

Grid: `grid-template-columns: 44px 44px 36px minmax(0, 1fr)`, padding 2 px 8 px 2 px 4 px, no gap between the two tap areas. Current Focus wraps under the name in 14 px grey, in the name's column.

## Other widths and screens

- **320 px**, the narrowest today: the same columns leave about 154 px for the name, and nothing scrolls sideways.
- **400 px and wider:** today's sizes return around the 44 px areas: 23 px marks, a 44 px code column, 20 px row padding and 22 px text.
- **The compact strip** keeps today's rules: one column per lucket, a circle over a square, never aggregated, and "More than 10 buckets · expand to view all" past ten. That is the code's wording; page 02 says "luckets".
- **Do and Close** use cards, not map rows: [Do](08-do.md) gives each square 44 × 44 px and each Done button at least 72 × 44 px.

Each mark keeps today's 1 px near-black outline. The palette still opens from the mark, on a long press ([page 02](02-shared-layout-and-states.md)).
