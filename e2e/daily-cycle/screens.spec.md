# Daily cycle screen scenarios

[Source: screens.spec.ts](screens.spec.ts) runs the GUI specs' scenarios GS-01, GS-02 and GS-04 to GS-14 (pages 15 and 16) in Chromium: tapping marks, the palette, tap areas, and what each screen lists. GS-03, the next-color rule, is a unit test in `app/data/model.test.ts`.

```mermaid
flowchart LR
    f["Fixture: F-NEW, F-PLAN, F-MARKS,<br/>F-FOUR or F-RED30"] -->|"setTabs('owner')"| sim["SimulatedTracker"]
    sim --> p["The owner's page at 375 × 812, UTC, noon"]
    p -->|"taps, long presses, Done"| sim
    t["Test"] -->|"screen text + exact Daily writes"| p & sim
```

*Figure: Each scenario loads one of GUI page 14's fixtures, acts on the screen, then compares the screen with the exact list of Daily writes.*

| Test | Criteria |
| --- | --- |
| GS-01, GS-02: a tap asks for the next color, which shows once the tracker confirms; a circle plans nothing | S009-AC06, AC07 |
| GS-04: with the answer held for 2 seconds, the mark keeps its color in a busy ring and a second tap sends nothing | S009-AC04, AC06 |
| GS-05: a tap on blue, or on an unknown value, sends nothing and opens no palette | S009-AC06 |
| GS-06: a long press, Shift+Enter and the hidden "More colors" each open the palette with all five colors | S009-AC06 |
| GS-07: every mark and Done button is at least 44 × 44 px, Done at least 72 px wide, no two marks overlap, and nothing scrolls sideways at 375 px | S009-AC06 |
| GS-08: after Open today, Plan shows the tree collapsed, every square white and Next enabled; the moves wrote only the block, with no check-in answers | S009-AC01, AC07, AC16 |
| GS-09: the counter follows each confirmed tap and palette choice | S009-AC07 |
| GS-10: Next with nothing planned works, and Do says nothing is planned | S009-AC07, AC08 |
| GS-11: Feel lists all 30 reds in map order, never trimmed, with nothing to press | S009-AC07 |
| GS-12, GS-13: Do lists the four colored luckets in map order with Current Focus; Done writes blue and the progress follows | S009-AC08 |
| GS-14: with LifeBuckets set to each phase in turn, only Plan shows categories, and each screen lists only its own luckets | S009-AC18 |

An unknown mark is `aria-disabled`, so the test forces its click, as a person's tap would arrive. Screenshots go to Playwright's output folder. Run with `npm run test:e2e`.
