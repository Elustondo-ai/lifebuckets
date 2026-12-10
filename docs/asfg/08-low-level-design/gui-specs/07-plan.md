# Plan: three steps from the whole life to each bucket

Plan is the day's one deliberately demanding phase. In Sprint 009 it was a single screen with the whole map. In v2.1 it has three steps. The [whole-life overview](18-overview.md) shows every category at a glance. [Daily planning A to G](19-planning-a-to-g.md) then goes through the categories one at a time, so the user can choose where to put attention. [Detailed thinking](21-detailed-thinking.md) finally visits each selected bucket. The full [tree](23-tree-view.md) remains, as a view the menu opens. All of these show the same values from the same data.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)): A to G keeps the 8 December square (choice 1). Sprint 009 built the earlier version, one map screen with a counter; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built.

<a href="v2/images/20-journey-children.png"><img src="v2/images/20-journey-children.png" width="640" alt="MOCKUP. Journey 1, planning through children: the overview, A to G at A-Life with Body's 2 of 3 planned, Body's workspace with its three children, back to A to G, then the ordered list of 12 selected buckets in detailed thinking."></a>

*Figure: MOCKUP, not the live app. v2.1's journey 1 through Plan's three steps, rendered in Chrome on 9 December 2026.*

## The steps

| Step, as the steps line names it | Step name | Back slot | Forward slot |
| --- | --- | --- | --- |
| Overview | `overview` | **‹ Back to Feel** (`back`, lands on Feel) | Continue: A–G (`step` to category `a`) |
| A–G planning | `planning`, categories `a` to `g` | ‹ Overview at A; then ‹ A · Life, ‹ B · Things … | Next: B · Things … ; after G, Continue: Detailed thinking |
| Detailed thinking | `thinking` | ‹ A–G planning (to `g`), then ‹ Previous | Start: {first bucket}, Next: {bucket} …; at the end, **Start Do** (`next`) |

- **The steps line** reads "Overview · A–G planning · Detailed thinking", with ✓ after each passed step. Tapping an earlier step sends `step`.
- **Entering Plan** through Start planning, or through the steps bar from Do or Close, lands on the overview. ‹ Back to Plan from Do lands on detailed thinking, at its end.
- **Every step can color marks.** Circles and squares change at once and queue ([page 02](02-shared-layout-and-states.md)). Nothing in Plan blocks Start Do.

## The counter, moved

Sprint 009's dark counter bar on the map moves into the steps. The day's count is the overview's line, the category's count heads each A to G screen, and detailed thinking counts the selected buckets.

| Where | With nothing planned | With the example plan |
| --- | --- | --- |
| Overview, under the rows | Nothing planned yet. Tap a category to start planning there. | 12 planned today, 3 of them sub-buckets inside a row. / 5 yellow · 7 green |
| A to G, after the category's name | 0 planned | 7 planned |
| Detailed thinking, the list's heading | Nothing is selected for today. | Your 12 selected buckets |

"Planned" counts Action squares that are red, yellow, green or blue, buckets and sub-buckets alike. Zero parts of the color line are left out, and done squares appear as "· 2 done". The line is `role="status"`, read politely when it changes. There is still no "a good day is" range ([GQ-04](11-open-questions.md)).

## States

| State | What changes |
| --- | --- |
| Loading, failure | Today's map states ([page 02](02-shared-layout-and-states.md)) |
| Empty Daily tab | "Your tracker's Daily tab has no rows yet." on each step; every button still works |
| Offline, trusted device | Marks change and queue; steps and views work; ‹ Back to Feel and Start Do are disabled |
| A mark refused | Under its row: "Not saved. Your tracker shows {color}." |

**Criteria:** S010-AC23 and AC32 replace Sprint 009's AC07 and AC18. The overview and A to G show map rows in Plan, and the tree opens as a view from the menu in any open phase, editable only in Plan ([page 23](23-tree-view.md), [page 14](14-browser-scenarios.md)).
