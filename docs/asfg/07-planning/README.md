# Planning: where LifeBuckets work stands

LifeBuckets is a personal, phone-friendly life map: seven categories holding 49 "luckets", each showing a condition color and a daily action color, and readable offline.
This folder holds its integrated plan: what five sprints delivered, what the roadmap and backlog still propose, and which decisions block which work.
The content was migrated on 30 November 2026 from the old `docs/07-planning/` folder. That folder is due to be deleted; these pages stand on their own without it.

```mermaid
flowchart LR
    done["Delivered, Sept 2026<br/>Sprints 001 to 005<br/>map, colors, matrix,<br/>Assistant, dictation"]
    gaps["Left open<br/>no independent review<br/>Sprint 005 mic check<br/>merge of 005 unknown"]
    cand["Sprint 006 Drive access:<br/>closed, rescoped:<br/>map reads tracker sheet<br/>007 Sheets sync: candidate"]
    road["Roadmap remainder<br/>server-saved editing<br/>day closing"]
    purpose["Purpose decision<br/>D2 allows Drive read;<br/>Sheets waits for 007"]
    od["Open decisions<br/>OD-01, OD-03 to OD-05"]
    done --> gaps
    gaps --> cand
    gaps --> road
    purpose -. bounds .-> cand
    od -. blocks .-> road
    od -. blocks .-> cand
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class done ok
    class gaps,cand,road warn
    class purpose,od block
```

*Figure: Work already delivered (green), work in progress or only proposed (amber), and the decisions that block the next step (red). The Sprint 006 rescope waits for Pablo's decision.*

## Where the plan stands on 30 November 2026

- **Intended.** No approved ASFG Purpose exists yet. The old intent (`docs/02-intent/intent.md`) is marked "proposed for repository review" and excludes AI automation and automatic source synchronization.
- **Actual.** Code for all five sprints is in this repository's baseline commit of 3 November 2026. Records from 11 to 13 September report each release, but nothing was checked live for this migration.
- **Planned.** SPRINT-006, Google Drive access, closed unfinished on 1 December 2026; a rescope in which each user's life map reads and writes their own tracker spreadsheet is proposed (page 10). Candidate 007 and two roadmap increments still wait on decisions.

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
13. [SPRINT-013 planning brief](44-sprint-013-planning-brief.md): hybrid Google access, security and privacy first, with the [owner answers and decisions](45-sprint-013-owner-answers-and-decisions.md), [Pablo's decisions](46-sprint-013-pablos-decisions.md), [registry rows for 00](47-sprint-registry-rows-proposal.md), [current state](48-sprint-013-current-state.md), [scope, order and owners](49-sprint-013-scope-order-and-owners.md) [risks, migration, backlog and the deliverable map](50-sprint-013-risks-migration-and-backlog.md), the [start definition](51-sprint-013-start-definition.md) with its [JSON](51-sprint-013-start-definition.json), the [plan for Pablo](52-sprint-013-plan-for-pablo.md), the [phase 2 gate verdict](53-sprint-013-phase-2-gate-verdict.md), and the [build plan for phases 3 and 4](54-sprint-013-build-plan-phases-3-and-4.md). Planning only; it starts nothing.

## How to read these pages

Text in quotation marks or quote blocks is copied word for word from the cited source; Planning does not reword plan content.
Status statements cite the build, review or operations record they come from.
Old sources are cited by path as they stood at commit `5737a9b`, the baseline this migration was checked against. Read one with `git show 5737a9b:<path>`.
Old approvals, "approved" labels and commit hashes do not carry over: none of the cited commits exists in this repository.
A candidate or proposed order here is a proposal for Pablo's decision. It authorizes no sprint and no implementation.
