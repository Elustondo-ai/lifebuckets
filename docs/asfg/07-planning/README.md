# Planning: where LifeBuckets work stands

LifeBuckets is a personal, phone-friendly life map: seven categories holding 49 "luckets", each showing a condition color and a daily action color, and readable offline.
This folder holds its integrated plan: the history migrated on 30 November 2026 from the old `docs/07-planning/` folder, then one planning page or set of pages per sprint, newest last.

```mermaid
flowchart TD
    s1["Sprints 001 to 005<br/>delivered, Sept 2026"] --> s6["SPRINT-006 Drive access<br/>closed unfinished 1 Dec,<br/>then rescoped"]
    s6 --> dc["Daily cycle and GUI v2.1<br/>SPRINT-009 and 010 plans"]
    dc --> s12["SPRINT-012<br/>closed unfinished 13 Dec"]
    s12 --> s13["SPRINT-013 constrained Drive<br/>closed unfinished 17 Dec"]
    s13 --> s14["SPRINT-014 voice commands<br/>closed unfinished 17 Dec"]
    s14 --> s15["SPRINT-015 voice for every control<br/>closed unfinished 17 Dec"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s1 ok
    class s6,s12,s13,s14,s15 warn
```

*Figure: The sprints these pages plan. Green: delivered. Amber: closed unfinished. Uncolored: plan pages only.*

## Where the plan stands on 17 December 2026

- **Just closed.** SPRINT-015, voice for every control, closed unfinished on 17 December, receipt `9496aaa9`: Pablo said "yes, close it", with the live check incomplete. Its plan and review report are item 15. SPRINT-013 and SPRINT-014 also closed unfinished that day.
- **Next.** No sprint is active. SPRINT-016, a real-time voice conversation beside the send bar, is decided but not started ([page 56](56-sprint-015-voice-for-every-control.md)).
- **History.** Items 1 to 7 describe the plan as migrated on 30 November 2026. Items 8 to 13 are earlier sprints' planning, kept as history.

## Pages

1. [Sprint history](01-sprint-history.md): goals of Sprints 001 to 005 and what the evidence shows.
2. [Delivery gaps](02-delivery-gaps.md): reviews, acceptance checks and merges the sprints left open.
3. [Roadmap progress](03-roadmap-progress.md): the six first-screen increments and how far each got.
4. [Product Backlog candidates](04-product-backlog.md): Sprints 006 and 007, with a proposed order.
5. [Open decisions](05-open-decisions.md): the twelve September questions and what each blocks.
6. [Migration record](06-migration-record.md): every old source and what happened to it.
7. [Handoffs and questions](07-handoffs-and-questions.md): material for other stages and questions for Pablo.
8. [Sprint 006 proposal](08-sprint-006-proposal.md), for Pablo's decision, with its [scope](09-sprint-006-scope.md), [acceptance](10-sprint-006-acceptance.md), [blockers](11-sprint-006-blockers.md) and [alignment](12-sprint-006-alignment.md) pages, and the [alignment brief](13-sprint-006-alignment-brief.md) sent to 02, 03, 04 and 05. Then the [Sprint 006 plan](15-sprint-006-plan.md), with its [work breakdown](16-sprint-006-work-breakdown.md), [sequence and gates](17-sprint-006-sequence-and-gates.md) and 08's [tasks](22-sprint-006-tasks.md), and the [alignment and readiness report](18-sprint-006-alignment-report.md), whose result is still open.
9. [Sprint 006 rescope](23-sprint-006-rescope.md): each user's life map reads and writes their own tracker spreadsheet, for Pablo's decision. Item 8 above, pages 08 to 22, is superseded history of the Drive-read sprint Pablo closed unfinished on 1 December 2026.
10. [Sprint 006 review report](sprint-006-review-report.md): story by story, what release 1 lets you do, the screen fixes waiting for release, and what Pablo needs to try, do and decide, as of 2 December 2026.
11. [Proposed sprint: the daily cycle](24-daily-cycle-sprint-proposal.md), a draft for 00's sprint align of 8 December 2026, with its [criteria](25-daily-cycle-sprint-criteria.md) and [open items](26-daily-cycle-sprint-open-items.md). Its [plan](35-daily-cycle-plan.md) gives order, owners and criteria. It starts nothing. On 10 December GUI v2.1 joined it: the [scope change](36-v2.1-sprint-009-scope-change.md) and the [plan, release order and dev checks](37-v2.1-plan-release-and-checks.md) and the [exact paths](38-v2.1-scope-paths.md), approved by Pablo and carried into the [SPRINT-010 start definition](39-sprint-010-start-definition.md). The next sprint, SPRINT-012, has Pablo's [decisions and approved scope](40-sprint-012-decisions-and-scope.md) of 11 December 2026, its [backlog](41-sprint-012-backlog.md) the [questions for each owner](42-sprint-012-owner-questions.md) and the [start definition](43-sprint-012-start-definition.md); it closed unfinished on 13 December 2026.
12. [Daily-cycle align brief](27-daily-cycle-align-brief.md), the one brief for 02, 03, 04 and 05, with its [direction and questions](28-daily-cycle-align-direction-and-questions.md) and the exact sources with hashes ([08's pages](29-daily-cycle-align-sources-08.md), [the others](30-daily-cycle-align-sources-other.md)). Its result is the [alignment and readiness report](31-daily-cycle-align-report.md), with coverage ([02 to 05](32-daily-cycle-align-coverage-02-05.md), [06 to 08](33-daily-cycle-align-coverage-06-08.md)) and [sources](34-daily-cycle-align-sources-and-direction.md).
13. [SPRINT-013 planning brief](44-sprint-013-planning-brief.md): hybrid Google access, security and privacy first, with the [owner answers and decisions](45-sprint-013-owner-answers-and-decisions.md), [Pablo's decisions](46-sprint-013-pablos-decisions.md), [registry rows for 00](47-sprint-registry-rows-proposal.md), [current state](48-sprint-013-current-state.md), [scope, order and owners](49-sprint-013-scope-order-and-owners.md) [risks, migration, backlog and the deliverable map](50-sprint-013-risks-migration-and-backlog.md), the [start definition](51-sprint-013-start-definition.md) with its [JSON](51-sprint-013-start-definition.json), the [plan for Pablo](52-sprint-013-plan-for-pablo.md), the [phase 2 gate verdict](53-sprint-013-phase-2-gate-verdict.md), and the [build plan for phases 3 and 4](54-sprint-013-build-plan-phases-3-and-4.md). It closed unfinished on 17 December 2026.
14. [SPRINT-014 voice commands](55-sprint-014-voice-commands.md): the "Tell LifeBuckets…" bar with four commands and Undo, the align conditions C1 to C11 and the live check, with its [review report](sprint-014-review-report.md). It closed unfinished on 17 December 2026.
15. [SPRINT-015 voice for every control](56-sprint-015-voice-for-every-control.md): the goal, build order and carry-overs, built on 08's [voice catalog](../08-low-level-design/voice/README.md), with its [align conditions and live check](56.1-sprint-015-align-conditions-and-live-check.md) and its [review report](sprint-015-review-report.md). It closed unfinished on 17 December 2026.

## How to read these pages

Text in quotation marks or quote blocks is copied word for word from the cited source; Planning does not reword plan content.
Status statements cite the build, review or operations record they come from.
Old sources are cited by path as they stood at commit `5737a9b`, the baseline this migration was checked against. Read one with `git show 5737a9b:<path>`.
Old approvals, "approved" labels and commit hashes do not carry over: none of the cited commits exists in this repository.
A candidate or proposed order here is a proposal for Pablo's decision. It authorizes no sprint and no implementation.
