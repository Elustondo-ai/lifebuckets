# SPRINT-013: the build plan for phases 3 and 4

Status: 07, 15 December 2026, after Pablo's "Accept all nine" at the phase 2 gate ([page 53](53-sprint-013-phase-2-gate-verdict.md)). It orders 08's tasks ([08 page 37](../08-low-level-design/37-sprint-013-task-table.md)) and places every gate condition in one task. All paths stay within the sprint's 181. 09 builds; each push to dev needs 00's go and 11's read-only check. Nothing here goes to production.

```mermaid
flowchart LR
    t19["T19 skip and<br/>Run T19 (first)"] --> run["Page 29 run<br/>with Pablo"]
    t2["T2 identity<br/>and routing"] --> t3["T3 folder check,<br/>binding, walk"] --> t4["T4 isolation<br/>tests"]
    t3 --> t5["T5 four steps"] & t6["T6 tracker,<br/>C4b copy"] & t7["T7 permissions,<br/>Disconnect"]
    t4 & t5 & t6 & t7 --> p5["Phase 5: tests,<br/>row 13 live run"]
    q["Queue QA and QB<br/>(Q3, B)"] -.-> p5
```

*Figure: 09's order. T19's small piece goes first, so Pablo's page 29 session can run early; the queue lane runs alongside.*

## Order, tasks and the gate conditions each one carries

| Step | Task (09's size) | Gate conditions built into it (page 53, 05's pages 41 to 48) |
| --- | --- | --- |
| 1 | **T19 first** (S), `e2c6830`, 10 paths, all in the 181, live on dev as `00018-cvm` (15 December): the walk skips a folder with inherited access off that the member doesn't own, with its subtree; the "Run T19" proof step reports yes/no only | T19's unit test; unblocks page 29 |
| 1b | **04's option 1** (about 2 days; committed as `ff22815`): every proof row's pass rule as an assertion on simulated Google, run on each commit (`test_proof.py`, in the 181), with the standing-fixture rule ([04 page 25](../04-benchmarks-and-eval-strategy/25-sprint-013-regression-automation-options.md)) | Catches our own regressions before each dev push, so fewer of Pablo's sessions |
| 2 | T2 identity and routing (L): built in four local commits (`7aa66d2` to `4b7dcb1`), pushed after page 29's session. A follow-up: production refuses the new `LIFEBUCKETS_DRIVE_FLOW` setting until Pablo's release, in both the server and `deploy.py`, which also require the integration account to belong to the runtime's own project; only a reviewed code change at Pablo's release lifts it (05 page 41, agreed by 11; on 11's pre-production list) (`server/app.py`, `deploy.py`, `test_hosted.py`, all in the 181) | Four-step consent always asks again; `invalid_grant` deletes the record; a refused callback revokes only when the subject matched and the member holds no stored grant, never on `account_mismatch` or `scope_missing`; the row 13 unit test (AC02); the account's client has no create or copy path, tested for folders too; after `folder_unshared`, a re-share reruns the five folder checks before access resumes (05 page 43; `server/gwi/folders.py`, `drive.py`, `membership.py` and `app.py`, all in the 181) |
| 3 | T3 folder check and binding (M) | Owner reads ask only `permissionId`, step A's `emailAddress` dropped; the spec's refusal names (`not_folder_owner`); T18's flag on account-owned items |
| 4 | T4 tenant isolation (M) | Row 19's rule: another member's root and account-owned items stay out of a member's map |
| 5 | T5 four steps (L), with GUI — React | GUI 35's `scope_missing` retry, and the screen before Google naming the box to tick |
| 6 | T6 tracker and Close copy (L) | C4b is the method (05 page 49), pending page 29's run; Q15's tab |
| 7 | T7 missing permissions, Disconnect (M) | Copy that a revoke also ends Google sign-in, and that moving the folder can drop the share (LifeBuckets never re-shares); Close account deletes pending callback state |

Alongside: the queue lane QA and QB (about 2.5 days). Phase 6 carries T8, the move off full Drive. **Size:** T2 to T7 is about 12 to 21 days, plus about 1 to 2 for the gate conditions and 2 for option 1, before tests and the queue.

## Page 29's run with Pablo

- **Ready when:** step 1 is on dev (00's go, 11's check), the proof flag is still on, and S13 hasn't started. 08acc64's C4b fix is already live.
- **When:** about a day after 09 starts step 1; Pablo needs about an hour for parts A to D. One session covers C4b's re-run and T19, as decision 4 set.
- **After it:** 06 records the results, and the clean-up waits only for row 13's live run.

## Still to schedule

- **Row 13's live run** in a Guest window, on dev, before phase 7, alongside AC33's smoke run.
- **The `:2` secret:** phase 6's first four-step connect on dev uses `:3`, after which it is deleted with Pablo's yes.
- **04's options 2a and 2b, if Pablo says yes** (a dev-only server job after each dev deploy, and a runner in Chrome profiles Pablo signed in as T1 and T2, with option 5): 07 recommends the first item of the next sprint. Adding it now needs new paths, so the sprint closes and restarts (the CLI can't amend scope), plus its own criterion against AC24's switch-off, 05's design and, for 2b, a threat entry. Few of Pablo's SPRINT-013 sessions remain that it could replace: page 29's run and row 13 need Pablo's own Drive and Google Account steps.
- **Pablo's open decisions, one at a time through 00:** Q10 before T3 ends; F2 with the queue lane; Q15 before T6; Q18 before phase 6's copy; Q13 and Q14 before T8; Q7 can wait.
