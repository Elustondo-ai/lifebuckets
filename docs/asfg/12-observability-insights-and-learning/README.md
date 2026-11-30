# LifeBuckets observability, insights and learning

This folder covers how LifeBuckets learns from running in production. It records what the app can observe, what its one user reported, which lessons recur across sprints, and which work those lessons suggest for the next cycle.
The project does not need a telemetry platform. It does need a few signals it collects today by chance or not at all.

```mermaid
flowchart LR
    rel["Release"] --> try["Pablo tries it<br/>in the sprint chat"]
    try --> rec["Hand-written<br/>release record"]
    rec --> les["Lessons and candidates<br/>in this folder"]
    les -.->|"Pablo and Stage 07 decide"| next["Next sprint"]
    next --> rel
```

*Figure: The feedback loop as the records show it. The dotted step is a proposal; nothing here enters a sprint on its own.*

**Baseline.** This folder draws on the September 2026 records in the old `docs/` tree and on the code, both at commit `5737a9b` and read on 30 November 2026. Old records are cited by path at that commit, so the pages stand on their own once the old tree is gone. Nothing was run, measured or inspected live.
**Status.** Proposed by ASFG-12 (Observability) after migrating the old material. No human has reviewed or accepted it.

## Reading order

| Document | What it answers |
| --- | --- |
| [Observability today](01-observability-today.md) | Which signals exist, which are lost, and what the code really logs |
| [Owner feedback](02-owner-feedback.md) | What Pablo reported at each release, and which checks are still open |
| [Lessons: delivery and verification](03-lessons-delivery-and-verification.md) | L1–L4: live checks, self-review, unsent edits, record drift |
| [Lessons: tooling and operations](04-lessons-tooling-and-operations.md) | L5–L9: cloud setup, local machine, tests, updates, cost |
| [Candidate next-cycle work](05-candidate-next-cycle-work.md) | Proposals C1–C7, each with a way to check it, for human prioritization |
| [Migration record](06-migration-record.md) | What came from the old tree, what was skipped and why, and handoffs |

The [01 Context package](../01-context-and-domain-analysis/README.md) describes the system these pages observe.
