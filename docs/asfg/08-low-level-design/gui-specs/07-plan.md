# Plan: choose today's luckets on the full map

Plan is the one deliberately demanding screen of the day, and the only one that shows the whole map. The LifeBuckets user sees every category and lucket, where every Action square starts white, reads each Status circle, and taps the Action square of each lucket they will attend: one tap makes it yellow, a warning, and a second makes it green, worth doing but fine to miss. Red, for bad consequences if missed, is rare and set from the palette. A counter at the top says how many are planned.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from Pablo's description that day and [storyboard screen 5](../28-daily-cycle-storyboard.md); updated on 9 December for his decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)). Not reviewed; nothing is built. The map itself is today's, [page 02](../02-screen-and-rows.md); this page lists only what Plan changes. Taps follow [the shared color progression](02-shared-layout-and-states.md).

<a href="images/07-plan.png"><img src="images/07-plan.png" width="320" alt="MOCKUP. Steps bar with Feel visited and Plan current; a dark bar reading 5 planned today, 1 red · 3 yellow · 1 green; category A-Life expanded with rows A0 Awareness, A1 Mind, A2 Body with A21 Fasting and A22 Walk, and A3 We, each with a circle and a square inside dashed 44 px boxes; categories B-Things and C-Work collapsed; and an action bar with ← Back and Next: Do."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026. Dashed boxes mark the 44 px tap areas and are not drawn in the app. Colors are samples.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Counter bar, dark | **{n} planned today** · {r} red · {y} yellow · {g} green · {b} done | `role="status"`, polite: read when the count changes | Counts Action squares that are red, yellow, green or blue; zero parts are left out. Never blocks Next |
| 2 | Category row | Code, name, matrix, as today | As today | Unchanged; its matrix shows the planned squares |
| 3 | Status circle button | (mark only) | "Status for Mind: red. Tap for yellow." | 44 × 44 px hit area; the mark stays 23 px (19 px below 400 px). Steps in the same order as a square but keeps its condition meaning: it is never planned or done (02's A-DCY1) |
| 4 | Action square button | (mark only) | "Action for Mind: yellow. Tap for green." | 44 × 44 px. A tap asks for the next color; the mark changes once the tracker confirms. The palette, on a long press, is the backup |
| 5 | Bucket toggle | Name and ▾ or ▸ | Name, with `aria-expanded` | Hit area the full row height, 48 px or more |
| 6 | Back | ← Back | "Back to the check-in" | Sends `back` to Feel and shows the check-in, Feel's last screen; the steps bar's Feel shows its first |
| 7 | Next | Next: Do → | "Next: Do" | Sends `next` (T3) |

Rows follow [page 13](13-map-row-layout.md): two 44 px tap areas, a 36 px code column and the name, which keeps about 209 px at 375 px.

## Counter wording

| Planned | Main line | Second line |
| --- | --- | --- |
| 0 | Nothing planned yet | Tap a square to plan it: once for yellow, twice for green. |
| Some | 5 planned today | 1 red · 3 yellow · 1 green |
| Some done, after Back from Do | 5 planned today | 1 red · 1 yellow · 1 green · 2 done |

There is no "a good day is" range until its rule exists ([GQ-04](11-open-questions.md)). The Assistant's advice card is deferred to a later sprint (07's D2).

## States

Loading, failure and empty are today's map states. An empty Daily tab shows "Your tracker's Daily tab has no rows yet." and Next still works. A failed tap shows under its row: "Not saved. Your tracker shows {color}. Try again."; a failed palette choice shows today's palette error. Offline, the map is today's dimmed read-only map, and Back and Next are disabled.
