# Daily cycle unit tests

[Source: cycle.test.ts](cycle.test.ts) renders the cycle to static HTML with React's server renderer in Vitest, so each screen's markup is checked without a browser. Its fixture is GUI page 14's F-FOUR: Day cells A1 red, A2 yellow, A21 green, B1 blue and B2 white, with a red Status on A1 and B2.

```mermaid
flowchart LR
    f["F-FOUR rows + a cycle"] --> mv["makeMapView"] --> d["renderToStaticMarkup(DailyCycle)"] --> e["Markup assertions"]
    c["A chosen context"] --> p["CycleProvider + one screen"] --> e
```

*Figure: Whole-cycle renders pick the screen from the view; one-screen renders set pending writes, unsaved writes, offline or a check-in draft.*

| Case | Criterion |
| --- | --- |
| Each screen's luckets: none on New day and Closed, A1 and B2 on Feel, the whole map only on Plan, four on Do, A1 and A2 on Close (GS-14) | S009-AC18 |
| Feel lists 30 reds, never trimmed, with nothing to press (GS-11); "Nothing is red" | S009-AC07 |
| Map order, counts, and Day marks on a category | S009-AC07 to AC09 |
| The steps bar only while a day is open, with its labels | S009-AC03 |
| New day offers only Open today; Close day is gone from every screen's panel | S009-AC01, AC09 |
| An older open day, "3 days ago" and "yesterday"; Planned ahead | S009-AC05, AC10 |
| Offline: every move and mark disabled with its reason; the changed notice | S009-AC04, AC11 |
| Feel's Back only without marks; the check-in's saved answers, and read-only offline | S009-AC03, AC16 |
| Plan's counter wording; Do's progress, Done and Current Focus (GS-12) | S009-AC07, AC08 |
| Close's tiles, checks and disabled Close day; Closed's time in the device's zone and only tomorrow | S009-AC09, AC10, AC19 |

Run with `npm run test:unit`. Taps, long presses, focus, 44 px sizes and the real tracker are the browser journeys' job (GS-01 to GS-14 and the DC scenarios in `e2e/daily-cycle/`).
