# Category matrix browser test

[Source: matrix.spec.ts](matrix.spec.ts) gives the `matrix` account a tracker with four categories of 0, 1, 10 and 11 buckets, plus one sub-bucket, and checks the collapsed category matrix on Plan, which it reaches through New day, Open today, Feel and the check-in.

| Check | Expected |
| --- | --- |
| Where the map shows | None on New day; the four categories on Plan (S009-AC18) |
| Columns per category | 0, 1, 10, and none for 11, which shows "More than 10 buckets" |
| Sub-buckets | Never counted in the matrix; shown under their bucket |
| Colors | Blank and 0 white, text unknown, -2 red, 2 blue, 1 green |
| Description | Screen readers hear each bucket's status and action |
| Layout | Matrices aligned, 11-pixel marks, no horizontal scroll at 320 and 1440 pixels |
| Keyboard | Enter expands a category and keeps focus |

```mermaid
flowchart LR
    tabs["setTabs('matrix', …)"] --> sim["SimulatedTracker"] --> page["Map of the matrix account"]
```

*Figure: The test writes its own Daily tab into the simulated tracker before signing in.*

Run with `npm run test:e2e`.
