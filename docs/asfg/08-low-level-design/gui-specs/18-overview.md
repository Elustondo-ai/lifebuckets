# Whole-life overview: every category at a glance

The overview is Plan's first step: a panorama of the whole life, not a form. Each of the seven categories shows one pair per bucket, its Status circle over today's Action square. Before planning, every square is white and the circles keep their colors. After A to G, the same screen shows today's plan. A tap on a category starts planning there.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Updated on 11 December 2026 for SPRINT-012, on Pablo's D5: the Not today mark; Sprint 010 built the earlier version, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. Updated on 14 December 2026 for SPRINT-013: row 2a, after the dev test's R4, which Pablo took in with Q3 ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)), **Proposed** by 08. **Confirmed by Pablo** on 10 December: the larger marks of mockup 04C, specified below. The compact 04 is kept only as the alternative not chosen.

<a href="v2/images/04-overview-before-after.png"><img src="v2/images/04-overview-before-after.png" width="640" alt="MOCKUP. Three phones. Before planning: seven category rows, circles colored, all squares white. After A to G: the same rows with today's squares and the line 12 planned today. The larger-marks alternative: the same seven categories with marks twice as large and a planned count per row, A showing 7 planned."></a>

*Figure: MOCKUP, not the live app. Before planning, after A to G, and the larger marks recommended here; rendered in Chrome on 10 December 2026 on v2.1's example data.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Steps line | **Overview** · A–G planning · Detailed thinking | See [page 01](01-navigation.md) | Overview is the current step |
| 2 | Heading, `<h2>` | Whole-life overview | The same | 22 px |
| 2a | What to do, 13 px grey, under the heading (R4) | Tap a category to plan it. Each pair is one bucket: how it is (circle) over today's plan (square). | Plain text | The first tester saw only the key under the title. Shown in Plan and in a view alike |
| 3 | Color key | □ Today: not planned · warning · under control · done · bad if missed · not today  ● Status: how the area is | A list | As on [page 02](02-shared-layout-and-states.md) |
| 4 | Category row, a button, at least 68 px tall, grey card | {code} · {name}, such as "A · Life", 17 px; under it "{k} planned", 12 px grey | "A · Life, 7 planned. Plan A-Life" | A tap is a `step` to `planning` at that category. The whole row is the tap target |
| 5 | Pairs, inside the row | One pair per bucket row, a circle over a square, 19 px marks with 4 px gaps | `aria-hidden` | Marks only, not tappable. A Not today square has a grey dash inside (D5). A has nine pairs, A0 to A8. Sub-buckets have no pair; their planned squares count in element 4 |
| 6 | Line under the rows | Before: "Nothing planned yet. Tap a category to start planning there." After: "{n} planned today, {s} of them sub-buckets inside a row." / "{r} red · {y} yellow · {g} green · {b} done" | `role="status"` | Counts as on [page 07](07-plan.md). Zero parts are left out; with no sub-bucket planned, the first line is "{n} planned today." |
| 7 | Back slot, dark | ‹ Back to Feel | "Back to Feel" | `back` to `feel`, landing on Feel ([page 06](06-check-in.md)) |
| 8 | Forward, outlined | Continue: A–G | "Continue to A–G planning" | `step` to `planning`, category `a` |

With the example plan, the rows read A · Life 7 planned, B · Things 2, C · Work 2, D · Friends 0, E · Muse 0, F · Beyond 0 and G · Fun 1. The line reads "12 planned today, 3 of them sub-buckets inside a row." / "5 yellow · 7 green".

## Sizes at 375 px

- **Row grid:** `96px minmax(0, 1fr)`, padding 6 px 10 px, 6 px between rows. Ten pairs need 226 px, so they fit; past ten, the pairs give way to "More than 10 buckets · open to see all".
- **The compact alternative, not chosen** (mockups 04A and 04B) has the same elements, with today's 11 px category strip ([page 13](13-map-row-layout.md)) and no count per row.
- Every mark keeps its 1 px near-black outline, so a white pair is seen.

## States

| State | What changes |
| --- | --- |
| Loading, failure | Today's map states |
| Empty Daily tab | "Your tracker's Daily tab has no rows yet." Continue still works |
| A category with no buckets | Its row reads "{code} · {name}" and "No buckets yet", with no pairs |
| Changes waiting | Squares show their new colors with the waiting dot, at the larger size too |
| Offline, trusted device | Rows and Continue work; ‹ Back to Feel is disabled ([page 02](02-shared-layout-and-states.md)) |
| Reached from the steps bar | From Do or Close, the steps bar's Plan lands here, showing today's plan |
