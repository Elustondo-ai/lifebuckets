# The daily-cycle sprint plan: order, owners and criteria

This is Planning's plan for the proposed daily-cycle sprint. It sets out the work in order, who does each piece, what each piece waits for, and which of 04's criteria it proves. T1 to T4 are 08's build tasks from its [task table](../08-low-level-design/30-daily-cycle-task-table.md), which names every file; R1 to R4 are the review, release and acceptance steps that follow them. The criteria are S009-AC01 to AC20 on 04's [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md).
**Status.** ASFG-07, 9 December 2026. It is a proposal and starts nothing. Scope is page 24's 58 paths, and readiness is on [page 31](31-daily-cycle-align-report.md).

```mermaid
flowchart LR
    pre["Before the start:<br/>Pablo's review,<br/>commit, approval"] --> t1["T1 server<br/>09"] --> t2["T2 browser data<br/>09"] --> t3["T3 screens<br/>09"] --> t4["T4 journeys<br/>09"]
    t4 --> r1["R1 review<br/>10"] --> r2["R2 merge into dev<br/>11 with Pablo"] --> r3["R3 Pablo's full<br/>day on dev"] --> r4["R4 production<br/>11 with Pablo"]
    s8["S008-AC04<br/>deferred"] -.-> r4
```

*Figure: The order of work. Every screen only sends a request and shows the tracker's answer, so the server comes first. Production waits for production push-to-deploy.*

| # | Task, done when | Owner | Waits for | Criteria |
| --- | --- | --- | --- | --- |
| T1 | The cycle route, the block A1:B10, the switchover, History, and the 409, 410 and 422 answers work against the simulated tracker; Python tests for DC-01 to DC-22 pass | 09 | The sprint start | AC01 to AC05, AC09, AC10, AC12, AC16, AC17, AC19, AC20 (their server parts) |
| T2 | `view.cycle` comes only from `read`; one cycle action replaces `closeDay` and the automatic open; re-read when shown; the next color for a tap; the saved copy holds the cycle; unit tests pass | 09 | T1's route | AC01, AC02, AC04, AC05, AC06, AC11, AC12 |
| T3 | Every screen matches GUI pages 01 to 10: the bars, the whole map only in Plan, tap-to-step and the palette, 44 × 44 px marks, Close day gone from the account panel | 09 | T2; GUI page 13's 44 px rows | AC03, AC06 to AC10, AC16, AC18, AC19 |
| T4 | Browser journeys cover DC-01 to DC-22 and the GS scenarios, and the five existing suites reach the map through New day, Feel and Plan | 09 | T3; GS-01 to GS-14 on GUI pages 14 to 16 | AC13, and the browser parts of AC01 to AC12 and AC16 to AC19 |
| R1 | Independent review of the change against page 16 and 08's specifications, as a recommendation | 10 | T1 to T4, with AC13's suites green | All twenty, reviewed |
| R2 | Merge into `dev`, which deploys dev (S008-AC03); a dev copy of the tracker is linked on dev | 11, with Pablo | R1's recommendation | Prepares AC14 |
| R3 | Pablo's full day on dev over two calendar days. 11 keeps the record, and 06 writes its result page for checks O1 to O4 | Pablo; 11; 06 | R2 | AC14 |
| R4 | Merge `dev` into `main`, which releases production | 11, with Pablo | R3; production push-to-deploy, S008-AC04, which Pablo deferred | AC15 |

## Before the start, outside the sprint

- Pablo reviews the UI model and GUI specs through the pre-code review deck. 08's Verify, 02's recheck and GUI Specs' pages are done.
- The pages are committed so the sprint starts from a clean tree. Pablo approves page 24 and 04's page 16, and 00 starts the sprint from `dev` with the 58 paths and 20 criteria.

## Boundaries

One task list: this plan names tasks and links 08's page 30 for files, without copying them. No task works outside the 20 criteria or the 58 paths, and every commitment ID maps to these tasks on [page 33](33-daily-cycle-align-coverage-06-08.md). R2 to R4 follow push-to-deploy: a merge is the release, with no approval click, and Pablo decides each merge.
