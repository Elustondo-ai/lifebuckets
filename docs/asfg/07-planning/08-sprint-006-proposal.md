# Sprint 006 proposal: connect Google Drive

This page proposes the exact definition of SPRINT-006 so Pablo can decide on it before the sprint starts.
It is a proposal: it starts no sprint, creates no branch and authorizes no code. Its status is **REVIEW_REQUIRED**, and owner decisions block it.
Drafted by Planning (ASFG-07) on 30 November 2026 against commit `170a0fe`, with the ASFG sprint state inactive.

```mermaid
flowchart LR
    prop["This proposal<br/>ID, objective,<br/>scope, criteria"]
    dec["Decisions first<br/>D2 Purpose,<br/>integration branch"]
    start(["Pablo starts<br/>SPRINT-006"])
    align["Sprint align<br/>02 to 05 review,<br/>06 POC, 07 plan, 08 specs"]
    ready{"READY_FOR_09?"}
    code["Build and test<br/>inside the scope"]
    prop --> dec --> start --> align --> ready
    ready -->|yes| code
    ready -->|no| align
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class prop warn
    class dec block
```

*Figure: An active sprint is not a ready one. Code waits for the alignment result, even after Pablo starts the sprint.*

## Proposed definition

| Field | Proposed value |
| --- | --- |
| ID | `SPRINT-006` |
| Objective | Pablo's goal, relayed by the Team 001 lead on 30 November 2026: "The goal is for the signed-in LifeBuckets owner to connect Google Drive explicitly and for the server to read only the resources the owner approves." |
| Story | Candidate Sprint 006 in the [Product Backlog](04-product-backlog.md): "The signed-in user can explicitly connect Google Drive and the server can access only the approved resources." **Gap:** no Use Cases document describes it yet. |
| Scope | 30 exact paths, plus two conditional groups: see [scope](09-sprint-006-scope.md). |
| Acceptance | Ten draft criteria, S006-AC01 to AC10, for 04 Benchmarks to adopt: see [acceptance](10-sprint-006-acceptance.md). |
| Out of scope | Pablo: "Google Sheets synchronization is planned separately for Sprint 007." The objective says *read*, so Planning also proposes no Drive writes and no Assistant access to Drive content; both exclusions need 03's confirmation. |

## What remains before Pablo can start it

- The [blockers](11-sprint-006-blockers.md): the Purpose decision D2, the missing use case and criteria, the architecture choices, Google OAuth setup, the broken regression gate, and the integration branch that the old "merged into dev first" rule needs.
- The [alignment steps](12-sprint-006-alignment.md) that stages 02 to 08 must complete before any Sprint 006 code.

When Pablo approves, the coordinator passes the ID, the objective, each scope path and each criterion to the sprint-start workflow, one value per field.
Old sources cited on these pages are paths at commit `5737a9b`; read one with `git show 5737a9b:<path>`.
