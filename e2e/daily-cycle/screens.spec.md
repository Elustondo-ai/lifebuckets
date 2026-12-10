# Daily cycle screens: marks and what each screen lists

[Source: screens.spec.ts](screens.spec.ts) runs GUI pages 15 and 16's scenarios GS-01, GS-02, GS-04 to GS-14 and GS-28 for v2.1 against the simulated tracker. GS-03, the next-color rule, is a unit test in `app/data/model.test.ts`; the queue's GS-15 to GS-19 are in [queue.spec.md](queue.spec.md), and v2.1's new screens in [guided.spec.md](guided.spec.md) and [help.spec.md](../chatkit/help.spec.md).

```mermaid
flowchart LR
    f["Fixture: F-NEW, F-PLAN, F-MARKS,<br/>F-FOUR or F-RED30"] --> p["Page at 375 × 812,<br/>UTC, noon"]
    p -->|"tap, long press,<br/>Shift+Enter, More colors"| q["Queue on the device"]
    q -->|"POST /api/tracker/changes"| sim["SimulatedTracker"]
    t["Test"] -->|"captures each batch's changes"| q
    t -->|"reads the stored cells"| sim
```

*Figure: Each test drives one screen and checks both what the page shows and what each batch carried.*

## Setup

GUI page 14's fixtures: F-BASE Daily rows and a LifeBuckets tab in v2.1's thirteen-row layout; F-RED30 builds 30 red buckets and 5 green ones. The page signs in trusted, with its clock fixed at noon UTC, and opens a step or view through the address, such as `/?step=planning&category=a` or `/?view=tree`. `batches(page)` records the changes of every `POST /api/tracker/changes` and `events(page)` every cycle event, so a test checks what was sent as well as the stored cells. Rows are found by `.lucket-row[data-code]`, marks by their accessible names from GUI page 02, a queued mark by `data-waiting`, and the sync chip by `.sync-chip[data-state]`.

| Test | Shows | Criteria |
| --- | --- | --- |
| GS-01 | A white square turns yellow at once with the dot and "1 waiting", A's heading says 1 planned, and one batch saves it | S010-AC06, AC27 |
| GS-02 | A red circle steps to yellow and plans nothing | S010-AC06, AC30 |
| GS-04 | Two taps within 2 s merge into one change, sent once while the chip goes waiting, syncing, saved | S010-AC27 |
| GS-05 | Blue and unknown marks send nothing | S010-AC06 |
| GS-06 | A long press, Shift+Enter and More colors each open the five-color palette; Red queues at once | S010-AC06 |
| GS-07 | Every mark, category row, toggle and Done button is at least 44 × 44 px (Done 72 × 44) on the overview, A to G, the tree and Do, none overlapping, and nothing scrolls sideways at 375 px | S010-AC06 |
| GS-08 | After Open today: Awareness, Feel with four unset sliders, an overview with two category rows, no lucket rows and only white squares, then A to G at A with A2's "0 of 1 planned ›"; Start planning sends every slider and the note as null | S010-AC01, AC21, AC22, AC23 |
| GS-09 | The planned counts follow each tap on A to G, and the overview line counts the plan | S010-AC23 |
| GS-10 | With nothing planned, detailed thinking and Do say so; one cycle event, plan to do | S010-AC08, AC24 |
| GS-11 | Awareness counts all 30 reds by category and its drill-down lists every one, untrimmed and read-only | S010-AC21 |
| GS-12, GS-13 | Do lists only the colored luckets in map order with progress and Current Focus; Done writes blue at once, in at most two batches | S010-AC08 |
| GS-14 | Each phase lists only its rows; the tree is a view, editable only in Plan, and the menu leaves it out with no day open | S010-AC32 |
| GS-28 | A blue circle is the best condition and changes no planned count | S010-AC30 |

Run with `npm run test:e2e`.
