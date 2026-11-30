# What sprint alignment needs before Sprint 006 code

ASFG requires that whenever a sprint's goal, scope or criteria are defined, stages 02, 03, 04 and 05 assess the same definition independently and reconcile it before new code.
Code then also needs a stage 06 decision on whether a proof of concept is required, a coherent stage 07 plan and reviewed stage 08 specifications.
The coordinator runs this as a team-level alignment. This page lists what each stage would need to produce for SPRINT-006.

```mermaid
flowchart TB
    brief["07 review brief<br/>this proposal"]
    s02["02 Purpose"]
    s03["03 Use Cases"]
    s04["04 Benchmarks"]
    s05["05 Architecture"]
    rec{"Reconciled?"}
    poc["06 POC decision"]
    plan["07 Sprint Backlog<br/>and readiness report"]
    spec["08 specifications<br/>and tasks"]
    res(["READY_FOR_09,<br/>NOT_READY or<br/>NEEDS_DECISION"])
    brief --> s02 & s03 & s04 & s05
    s02 & s03 & s04 & s05 --> rec
    rec -->|yes| poc --> plan --> spec --> res
    rec -->|no| res
```

*Figure: The four foundation reviews run independently on one brief; only a reconciled foundation moves on to the POC decision, plan and specifications.*

## What each stage needs to produce

| Stage | Needed for SPRINT-006 | State on 30 November 2026 |
| --- | --- | --- |
| 02 Purpose | Record D2 for Drive, and the reason Planning can quote in the epic | D2 open |
| 03 Use Cases | A Drive use case and scenario: connect, approve, read, disconnect and revoked access, including what the owner sees | None exists |
| 04 Benchmarks | Adopted criteria and their methods: simulated-Google tests, a credential leak scan and a hosted evidence protocol | None; [drafts](10-sprint-006-acceptance.md) only |
| 05 Architecture | Decision records for [B3](11-sprint-006-blockers.md): service placement, OAuth flow, scope, approval record, credential storage, revocation | None |
| 06 POC | Decide whether a short spike must first prove the chosen scope, approval and token handling with the project's real OAuth client | Not decided |
| 07 Planning | The review brief, a Sprint Backlog quoting 03 and 04 word for word, and the alignment and readiness report | This proposal is the draft brief |
| 08 Detailed Design | Endpoint and data contracts, error states, and tasks per component, inside the scope | None |

## Order and current expectation

Settle B1, B4, B6, B7 and B8 before the sprint start; B2, B3 and B5 during alignment; B9 before hosted acceptance.
No alignment review has run yet. With D2 still open, Planning expects a first run to return `NEEDS_DECISION` on D2; that is an expectation, not a result.
If alignment changes the scope or a criterion, the change goes back to Pablo through the sprint workflow; Planning will update these pages to match.
