# Sprint 010 R1: review of GUI v2.0 and v2.1

This is ASFG-10's R1, the independent review that 07's [page 37](../07-planning/37-v2.1-plan-release-and-checks.md) plans before the merge into dev. It covers the daily cycle built in Sprint 009 (T1 to T4) and GUI v2.1 (T5 to T9) together, against SPRINT-010's 31 criteria (04's [page 19](../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md)). 00 Governance asked for it on 10 December 2026. The reviewer is an AI agent that neither designed nor built the change. Two read-only helper agents read the device queue and the screens, and I checked in the code every finding reported here. Pablo decides whether this counts as independent.
**Revision.** Commit `e02b05a` on `codex/sprint-010-daily-cycle-v2-1`, local and not pushed, with a clean tree. The [reviewed-files list](evidence/sprint-010-r1-reviewed-files-sha256.txt) fingerprints the 93 scope paths. `.asfg/sprint.json` (SHA-256 `b631feec…`) is sprint state.
**Status.** A recommendation only. It accepts nothing, authorizes no commit, merge or release, and writes no review receipt.

```mermaid
flowchart LR
    s["Seven suites, repeated<br/>on Node 24: all pass"] --> c["31 criteria"]
    r["Code read against<br/>the criteria and 08's specs"] --> c
    c --> p["20 PASS"]
    c --> f["8 FAIL: findings<br/>M1 to M3, L1 to L4"]
    c --> u["3 UNVERIFIED: Pablo on dev<br/>and production"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s,p ok
    class f bad
    class u wait
```

*Figure: How the verdict was reached. The suites pass, but reading the code against the criteria finds eight that the code doesn't yet meet.*

## Verdict: ready after fixes

The recommendation is **CHANGES REQUIRED**. Every suite passes when I run it, and 20 criteria pass, including the server's batch route, the 20-column History and the read-only help route. Three Medium findings make AC09, AC26, AC29 and AC31 fail, and Low findings make AC13, AC23, AC27 and AC28 fail. None of them can damage the tracker, because the server still refuses `still_open` and stale moves.
To be ready for R2: fix M1 to M3, each with a test, and L1 to L4 in the same pass if 09 can. Then 10 re-checks only the changed files. AC14 and AC33 wait for Pablo on dev, and AC15 waits for production.

## Findings

| ID | Severity | Where | Finding | Proposed |
| --- | --- | --- | --- | --- |
| M1 | Medium, AC09 and AC29 | `app/features/daily-cycle/CloseDay.tsx:68` | Close compares the fresh read with the counts only when `queued` was empty. `queued` is captured when the button was tapped, so with even one change waiting, the "numbers match" check never runs. Example: tap Done on Close (1 waiting), another device turns a green blue, then Close day. The batch saves, the read differs, and the day closes on counts the user never saw. | Compare after the drain in every case, and add the test. |
| M2 | Medium, AC26 | `app/features/daily-cycle/DailyCycle.tsx:288-291` | A step taken inside a view calls `go`, which empties the Return chain and replaces the last step. Return then falls back to the stored phase's first step, at the top. Examples: in a thinking step, Awareness from the menu, then "Show the areas"; or in Do, A–G from the menu, then a letter. | Keep the chain when a view takes a step, and test a step inside a view. |
| M3 | Medium, AC31 | `Workspace.tsx:65`, `Thinking.tsx:24`, `server/app.py:63-65` | The help is sent data the screen doesn't show. On a workspace, every child gets its Current Focus and reflection, but child rows show only the name, circle and square. On the thinking list, every selected lucket gets its reflection, but the list shows names. | Send focus and reflection only for the rows that show them, and test both payloads. |
| L1 | Low, AC23 | `DailyCycle.tsx:403-413` | The tree view shows no color key; only the overview and A to G do. | Add the key. |
| L2 | Low, AC13 | `e2e/daily-cycle/` | DC-30's browser parts are partly unasserted: a second device seeing the reflection, and a refused reflection keeping its text as Not saved. The untrusted-storage test (`queue.spec.ts:243`) looks for `"changes"` and `Mind`, which a saved queue (`entries`, `A1`) wouldn't contain. Sign-out with unsent changes has no test at any level. | Add the assertions and the test. |
| L3 | Low, AC27 | `SyncChip.tsx:23` | While a refusal is unseen, the chip shows only "n not saved" and hides the waiting count. | Show both counts. |
| L4 | Low, AC28 | `app/data/queue.ts:244-245`, `client.ts:392` | Sync now right after the third 429 sends at once, with no 60 s wait. A phase move also lifts a pause. | Keep the 60 s wait; 08 decides whether a phase move may resume. |
| L5 | Low, AC11 (inferred) | `client.ts:223` | Back online with a queue, the page reads only through the batch. If the whole batch is refused, the queue pauses and the page may stay on its offline copy. | 09 checks this; it doesn't fail AC11. |
| N1 | Nit, AC20 wording | `server/tracker.py` `_write_changes` | Reflections grow the LifeBuckets grid with `appendDimension`, as 05 designed, while AC20 says the server never inserts a LifeBuckets row. | 04 restates AC20. |

## Before the merge and after

- **R2** waits for the fixes and 10's re-check of the changed files.
- **AC14 and AC33** need Pablo on dev, 11's record, and 06's restated checks, including the `A1:B1012` read.
- **Pablo's real History.** The 15-column precursor becomes 20 columns only while its row 2 is blank. With rows under it, the first close answers 422 `history_layout`. Check this before R4 (*not checked here*).
- **Sprint state.** It was committed after T5 to T9, so Git can't show that the sprint was active while they were written.

[The criteria page](sprint-010-r1-criteria.md) grades all 31 rows, and [evidence and method](sprint-010-r1-evidence.md) lists the runs and limits.
