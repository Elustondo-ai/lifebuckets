# Daily-cycle align coverage, upstream: 02 to 05

This reference view traces each material commitment of the proposed daily-cycle sprint through Purpose, Use Cases, Evaluation and Architecture. It is part of Planning's [alignment and readiness report](31-daily-cycle-align-report.md), whose figure shows how the stages relate. The same IDs continue downstream, through 06 to 08, on [page 33](33-daily-cycle-align-coverage-06-08.md).
**Status.** ASFG-07, 9 December 2026, from the stage pages hashed on [page 34](34-daily-cycle-align-sources-and-direction.md). Criteria are 04's [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md). The brief's 17 IDs gain three, DCY-CHECK-IN, DCY-MAP-IN-PLAN and DCY-CLOSE-FINAL, and DCY-CLOSE-BACKUP replaces DCY-CLEAR-NO-SNAPSHOT, all from Pablo's answers.

| ID | 02 purpose | 03 use case or scenario | 04 criterion | 05 support |
| --- | --- | --- | --- | --- |
| DCY-PHASES | Page 09: each arrow is a tap; outcome 3 | UC-12 to UC-15, UC-02, UC-08 | AC02, AC05 | Page 19: one fixed block in the server's own tab, now A1:B10 |
| DCY-OPEN-BY-TAP | Page 09 "Opening" replaces page 07's 1 December record | UC-12; UC-11 (g) rewritten | AC01, AC10 | Page 19: opens only on `open`; old routes answer 410 |
| DCY-BACK-KEEPS | Page 08: nothing happens by inference | UC-15 | AC03 | Page 19: `cancel` refused with 409 from the same read |
| DCY-OLDER-DAY | Page 08: no skipped days | UC-12, UC-08; UC-11 (h) | AC05 | Page 19: `open` needs no open day, under the lock |
| DCY-COLORS | Page 08: green is fine if missed; white is not planned | UC-03 | AC07 to AC09 | Page 19: no effect; OD-01's numbers unchanged |
| DCY-TAP-STEP | A-DCY1: circles share the order, keep their meaning | UC-03 | AC06 | Page 19: the view's concern; color route unchanged |
| DCY-CLOSE-GATE | Page 08: Pablo decided; reads Day cells only | UC-08 | AC09 | A1: 409 `still_open` while red or yellow |
| DCY-CLOSE-BACKUP | Page 09: one History tab, appended at each Close, widening D2 | UC-08 | AC17, AC20 | Page 20: Pablo's History tab, 18 columns, one atomic `batchUpdate` |
| DCY-REQUEST-ONLY | Page 08: one truthful source | UC-03, UC-15 | AC03, AC04, AC06 | Page 19: store filled only from `GET /api/tracker` |
| DCY-STALE-REFUSED | Page 08: nothing overwritten silently | SC-07, answered by 409 | AC04 | Page 18: day, phase and revision compared |
| DCY-OFFLINE | Page 08: keeps outcome 4 | SC-04 | AC11 | Page 19: saved copy gains the cycle; nothing queued |
| DCY-MIGRATION | Page 08: rows sit within D2's tab; page 09 allows the switchover's one append | UC-11 | AC12, AC20 | Pages 18, 20: reads never write; the first Open today upgrades and ends an old day into History |
| DCY-CHECK-IN | Page 09: what it is for; the User's alone | UC-13 | AC16 | Page 20: rows 8 to 10, `RAW`, copied into the backup |
| DCY-MAP-IN-PLAN | Page 09 "Where the map shows" | UC-02 | AC07, AC18 | No architecture effect |
| DCY-CLOSE-FINAL | Page 09 "Close is close" | UC-08 | AC10, AC19 | Page 20: `open` refuses a closed date, `already_closed` |
| DCY-ASSISTANT-ANSWERS | Page 08: deferral keeps the boundary | Assistant in no scenario | None; AC16 keeps answers from it | Deferred (page 19) |
| DCY-DEFERRED | Commitments, time of day, the range: no outcome yet | Cards hidden | None | None |
| DCY-SUITES | No purpose content | None | AC13 | Page 19: simulated tracker models the block and A1 |
| DCY-HOSTED | No purpose content | UC-12 to UC-15, full day | AC14, AC15 | A3: Pablo uses a dev copy on dev |
| DCY-SCOPE | No Assistant capability added | None | None | Page 19: holds; `firebase.json` unchanged |

Every ID has a purpose rationale or an explicit "none" for delivery items, and every behaviour ID has a scenario, a criterion and architectural support. In reverse, Planning found no criterion, use case or component in these pages without a commitment above.
