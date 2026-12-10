# SPRINT-010 start definition: GUI v2.1

ASFG cannot amend an active sprint, so on 10 December 2026 Pablo chose "Close 009, start 010" in 00's chat, rather than having ASFG Admin add an amend command. Sprint 009 closes with T1 to T4 recorded, and v2.1 becomes SPRINT-010 with the scope Pablo approved the same day on pages [36](36-v2.1-sprint-009-scope-change.md) to [38](38-v2.1-scope-paths.md). This page restates that scope as SPRINT-010's start definition, for 00 to pass to `asfg sprint start`. The exact strings are in [39-sprint-010-start-definition.json](39-sprint-010-start-definition.json).
**Status.** ASFG-07, 10 December 2026. It writes no sprint state and commits nothing. The content is what Pablo approved; only the sprint ID, the criterion prefix and the branch are new.

```mermaid
flowchart LR
    c["Close SPRINT-009<br/>with its carry-forward"] --> k["Commit the pages:<br/>a clean tree"] --> b["New branch from<br/>codex/sprint-009-daily-cycle"] --> s["asfg sprint start<br/>SPRINT-010"] --> a["Sprint align<br/>before code"] --> t["T5 to T9"]
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class a wait
```

*Figure: From Sprint 009's close to v2.1's first task. Each step is 00's or Pablo's; the align is Planning's recommendation.*

## The definition

| Field | Value |
| --- | --- |
| ID | `SPRINT-010` |
| Branch | `codex/sprint-010-daily-cycle-v2-1`, from `codex/sprint-009-daily-cycle` once the tree is clean |
| Objective | Page 36's approved wording, unchanged: 500 characters, in the JSON's `objective` |
| Criteria | 31, in the JSON's `acceptance`, in ID order: page 16's AC05, AC12, AC15 and AC19 as SPRINT-009 stores them, page 18's 14 restated rows and page 17's AC21 to AC33. The IDs follow 04's [page 19](../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md) (`e47b26e7a1f5`): the Sprint 009 numbers under the S010 prefix, so S010-AC07 and S010-AC18 do not exist, and the references between rows still hold. Planning checked each string against page 19 |
| Scope | 93 exact files, in the JSON's `scope`: SPRINT-009's 58, then page 38's 35. None is a directory, and none has a path component named `asfg` |
| Tasks | 08's T5 to T9 on its [page 33](../08-low-level-design/33-v2.1-task-table.md), ordered on [page 37](37-v2.1-plan-release-and-checks.md) |

Pablo's release decision still applies: Sprint 009's work reaches production only together with v2.1.
**Changed after Pablo's approval:** S010-AC10 was reworded at 00's request, to Pablo's ban on opening a day while one is open. That request now answers 400 `invalid_request` and writes nothing, and the date window still answers `invalid_date`. Planning has not seen Pablo's own words for the ban, so 00 should confirm them when he approves the start.

## Before 00 starts it

1. Close SPRINT-009 with the carry-forward below. 2. Commit the pending pages: 75 files are uncommitted now, mostly 08's specs, and `asfg sprint start` needs a clean tree. Pablo approves that commit. 3. Create the branch, then start SPRINT-010 with the JSON's values, and read back `sprint status`. 4. The sprint-start skill says an active sprint is not a ready one, and sprint align applies when the goal, scope or criteria change. Planning recommends a v2.1 align before T5 begins.

## What Sprint 009's closeout should carry forward

- **GUI v2.1 as SPRINT-010:** pages 36 to 39, approved by Pablo on 10 December.
- **The missing R1:** T1 to T4 reached `dev` on 9 December with no independent review. SPRINT-010's R1 reviews v2.0 and v2.1 together, against all 31 criteria.
- **Pablo's test on dev:** AC14 was not run. SPRINT-010 replaces it with the restated AC14 and AC33, on the dev copy, with 06's checks.
- **AC15 and production:** nothing from Sprint 009 goes to `main` alone ("Together with v2.1 (Rec.)", 10 December). Production push-to-deploy (S008-AC04) is still deferred, so production waits for it or a release by hand.
- **11's record of the 9 December merge into `dev`**, which was not found.
- **06's checks O1, O2 and O4**, restated for v2.1 on the dev copy, and UI Model's two proposals with 05.
- **The GitHub Project:** S009-T1 to T4 stay In Progress until the final tests, as Pablo said, and R1 to R4 move to SPRINT-010 at the next Project Plan Sync he asks for.
- **Criteria status:** all 20 of SPRINT-009's criteria are unverified; T1 to T4 are coded, at `45b4882`.
