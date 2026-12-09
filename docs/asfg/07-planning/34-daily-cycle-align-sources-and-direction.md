# Daily-cycle align: sources and direction

This reference appendix lists every decision Pablo made for the daily-cycle sprint align, and the exact sources behind Planning's [alignment and readiness report](31-daily-cycle-align-report.md), each with its decision status. The report's figure shows how they relate.
**Status.** ASFG-07, observed 2026-12-09T04:01:16Z, after the owners' fixes. SHA-256 prefixes; recheck any file with `shasum -a 256 <path>` from the repository root. No source below is accepted by a human review receipt.

## Pablo's decisions, by date and chat

His words are quoted on Planning's [page 24](24-daily-cycle-sprint-proposal.md) and [page 26](26-daily-cycle-sprint-open-items.md); 08's are on its page 29 and GUI page 11.
- **8 December, 08's chat:** GQ-01 to GQ-17, which cover the colors and the tap order, the palette, Close's gate and "Not today", and an Assistant that only answers. Also the MVC rule (08's UI model page 10).
- **8 December, 00's chat:** a day opens only by a tap; the check-in stays, asked by default.
- **9 December, 00's chat:**
  - The day's data lives in the tracker, and Close keeps the day.
  - The whole map shows only in Plan.
  - D2: the Assistant waits.
  - D3: S006-AC15's day steps are retired.
  - D4: "Accept all".
  - "Close is close".
- **9 December, 08's chat:**
  - "A tab is fine", then "Yes, History tab".
  - Adopt and fix his existing History tab.
  - The switchover silently ends a day left open from before the update.
  - The check-in has no off setting: "as it is".
- **9 December, GUI Specs' chat:** the check-in is always asked, "always, more measures of feeling are better than less"; Feel keeps its red list before Plan, "the reds are reality, and we need to test feeling based on reality".
- **Still in force:** releases only from `main` (4 December, Sprint 006 closeout). Production push-to-deploy, S008-AC04, deferred: "DEV is en9guhb for now" (9 December, SPRINT-008 closeout).

## Sources

| Source | SHA-256 | What it supports | Decision status |
| --- | --- | --- | --- |
| 07 pages [24](24-daily-cycle-sprint-proposal.md), [25](25-daily-cycle-sprint-criteria.md), [26](26-daily-cycle-sprint-open-items.md) | `530131f9fa28`, `5e6afa376c84`, `35904800a18f` | Definition and scope; a pointer to 04's list; decisions | Draft, current |
| 07 brief, pages [27](27-daily-cycle-align-brief.md), [28](28-daily-cycle-align-direction-and-questions.md) | `1569e574c0a7`, `aad330b30025` | The first-pass baseline | Kept as the record; later decisions supersede parts |
| 02 [page 08](../02-purpose/08-daily-cycle-align-first-pass.md), [page 09](../02-purpose/09-daily-cycle-purpose.md) | `01c4050f393f`, `fa8f337e507b` | Purpose's review; the daily cycle in the purpose | Draft; ALIGNED after its recheck |
| 03 [page 17](../03-system-model-and-use-cases/17-daily-cycle-alignment-review.md), [catalogue](../03-system-model-and-use-cases/02-use-cases.md) | `fa02891e342a`, `ef2791d934be` | UC-12 to UC-15 and the changed use cases | Draft; ALIGNED |
| 04 [page 15](../04-benchmarks-and-eval-strategy/15-daily-cycle-align-first-pass.md), [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md) | `61fcc7c02b1a`, `e85113261823` | Review; S009-AC01 to AC20, the one list | Draft; ALIGNED |
| 05 pages [18](../05-high-level-design-and-architecture/18-daily-cycle-alignment-review.md), [19](../05-high-level-design-and-architecture/19-daily-cycle-alignment-coverage.md), [20](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md) | `adc968df5322`, `23a10cc0a97f`, `900fd0fc44fb` | Review, coverage, History and the switchover | Draft; ALIGNED |
| 06 [page 12](../06-viable-proof-of-concept/12-daily-cycle-close-poc-decision.md) | `2247573ba30b` | No POC; O1 to O4 in AC14 | Draft; ALIGNED |
| 08 [page 30](../08-low-level-design/30-daily-cycle-task-table.md) | `089a3f380258` | The task table: 58 paths; T1 to T4 | Proposal; reviewed on 08's page 31 |
| 07 [page 35](35-daily-cycle-plan.md) | `82b11bf7ffd5` | The plan: order, owners, criteria | Draft, current |
| 08 [page 29](../08-low-level-design/29-daily-cycle-phases-and-rules.md) | `1da7fab32253` | Rules, the switchover, Pablo's answers | Proposal; verified, as 00 relays |
| 08 UI model [02](../08-low-level-design/ui-model/02-transitions-and-back.md), [03](../08-low-level-design/ui-model/03-tracker-layout.md), [04](../08-low-level-design/ui-model/04-writing-a-transition.md), [08](../08-low-level-design/ui-model/08-test-scenarios.md) | `25ee41cbd6fd`, `7e054656afef`, `4d45aef2144e`, `d79d7dedef85` | Transitions, layout, the write, DC-01 to DC-22 | Proposal; verified, as 00 relays |
| 08 GUI specs [02](../08-low-level-design/gui-specs/02-shared-layout-and-states.md), [05](../08-low-level-design/gui-specs/05-feel.md), [11](../08-low-level-design/gui-specs/11-open-questions.md) | `a794458a956a`, `4e1322085428`, `cf2208c8e167` | A-DCY1; Feel's list; GQ-01 to GQ-17 | Proposal; verified, as 00 relays |
| 08 [page 31](../08-low-level-design/31-daily-cycle-spec-review.md) | `f33c16e00dc4` | The independent review: 13 findings, fixes, post-fix hashes | Agent review, not human acceptance |
| 08 GUI specs [13](../08-low-level-design/gui-specs/13-map-row-layout.md), [14](../08-low-level-design/gui-specs/14-browser-scenarios.md), [15](../08-low-level-design/gui-specs/15-scenarios-marks.md), [16](../08-low-level-design/gui-specs/16-scenarios-screens.md) | `6534dd77c5a4`, `d6853107f8c8`, `95bd343c76ce`, `aa053e36976c` | 44 px rows; GS-01 to GS-14; the six settled gaps | Proposal; reviewed on 08's page 31 |
| `.asfg/sprint.json` | `891adfab0df9` | No active sprint | Current state |
| `.asfg/sprint-closeouts/495bfbbf-4bc8-46d5-85c5-8668e464a2dd.json` | `1057768eb875` | SPRINT-008: AC03 passed, AC04 deferred | Closeout receipt |

Since the brief's snapshot ([pages 29](29-daily-cycle-align-sources-08.md) and [30](30-daily-cycle-align-sources-other.md)), most of 08's daily-cycle pages and both its image folders have changed in the correction rounds. Git: detached `HEAD` at `2cf4df1`, "Close Sprint 008 as unfinished"; every page above is uncommitted.
