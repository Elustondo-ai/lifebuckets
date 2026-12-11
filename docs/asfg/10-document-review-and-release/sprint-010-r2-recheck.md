# Sprint 010 R2: re-check of the R1 fixes

This is ASFG-10's re-check of the fixes 09 and GUI — React made for the findings of the [R1 review](sprint-010-r1-review.md). 00 Governance asked for it on 10 December 2026, kept short because Pablo wants the change on dev soon. It reads only what changed between `e02b05a` and `99c9a36`, repeats every suite, and re-grades the eight criteria R1 failed. The reviewer is the same AI agent as in R1, which wrote none of this code.
**Revision.** Commit `99c9a36` on `codex/sprint-010-daily-cycle-v2-1`, local and not pushed: 35 files, 33 of them in scope, plus 09's run record. The [reviewed-files list](evidence/sprint-010-r2-reviewed-files-sha256.txt) fingerprints all 93 scope paths, and the tree matches it. `.asfg/sprint.json` is unchanged (`b631feec…`).
**Status.** A recommendation only. It accepts nothing, authorizes no merge or release, and writes no review receipt.

```mermaid
flowchart LR
    r1["R1: 8 criteria failed<br/>M1 to M3, L1 to L4"] --> fix["99c9a36: one fix and<br/>one named test each"]
    fix --> run["Seven suites repeated<br/>on Node v24.23.0"]
    fix --> read["10 reads the diff"]
    run --> g["All 8 now PASS"]
    read --> g
    g --> dev["Ready to merge into dev;<br/>AC14, AC15, AC33<br/>wait for Pablo"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class g,run,read,fix ok
    class dev wait
```

*Figure: From R1's findings to this verdict. Every fix has a test named after its finding, and both the tests and the code were checked.*

## Verdict: ready to merge into dev

The recommendation is **ACCEPT WITH CONDITIONS**. Each R1 finding is fixed in the code and tested, every suite passes, and I found nothing the fixes broke. With R1's 20, all 28 criteria that can be checked before dev now pass. The conditions: merge exactly `99c9a36`'s scope files (the list above), and treat AC14, AC15 and AC33 as open until Pablo has used dev and 11 has recorded it.

| Criterion | R1 finding | Now | What the code does now, and its test |
| --- | --- | --- | --- |
| AC09, AC29 | M1 | PASS | Counts are taken at the tap, before sending. After the drain and the read, `closeDecision` closes only when nothing waits, no refusal is unseen, the read worked and the counts match (`CloseDay.tsx`). Unit `closeDecision`; browser "R1 M1". |
| AC26 | M2 | PASS | `stepWithin` keeps a view and its Return chain when a view takes a step; the menu's steps of the stored phase still become steps. Focus no longer scrolls the page, and the header is sticky (`DailyCycle.tsx`, `cycle.css`). Unit `stepWithin`; browser "R1 M2". |
| AC31 | M3 | PASS | The ask body names its own `item`, which must be one of the shown IDs. The server sends Current Focus for every row only on Do, and Focus and reflection only for that item on a workspace or a thinking step (`server/app.py` `screen_context`). Python in `test_chat.py`; browser "R1 M3". |
| AC23 | L1 | PASS | The tree view renders `ColorKey`. Browser "R1 L1". |
| AC13 | L2 | PASS | DC-30's second device and refused reflection are asserted. The untrusted check looks for the queue's real key. Sign-out with unsent changes is tested. Browser "DC-30", "R1 L2". |
| AC27 | L3 | PASS | While a refusal is unseen, the chip shows both counts, such as "1 not saved · 2 waiting". Browser "R1 L3". |
| AC28 | L4 | PASS | Every 429 sets the 60 s wait, the third included, and Sync now waits it out. Phase events use `kick`, which never lifts a pause. `drain` on a paused queue answers `paused`. Unit tests in `queue.test.ts`; browser "R1 L4". |

L5 (AC11) is also fixed: back online, if the queue's batch can't save within 15 s, a plain read ends the offline copy (browser "R1 L5"). N1 stays a carry-forward for 04's wording of AC20.

## New in the fixes, none blocking

- **Sticky header.** The header is new layout on every screen. The browser tests passed, but the screens were not inspected visually.
- **Coming back online lifts a pause**, as 05's page 21 allows. Phase events, Close day, signing out and the assistant keep it.

[Evidence](evidence/sprint-010-r2/README.md) holds the suite logs; the R1 [criteria page](sprint-010-r1-criteria.md) still grades the other rows.
