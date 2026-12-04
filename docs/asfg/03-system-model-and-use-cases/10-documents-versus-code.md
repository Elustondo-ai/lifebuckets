# Where the old scenarios disagree with the code

The scenarios in this package were rewritten from September 2026 documents, which are all marked "proposed". Where those documents and the code at commit `5737a9b` disagree, the scenarios follow the code and record the difference here instead of repeating the old claim. Old documents are cited by their path at that commit, because the owner plans to remove the old folders.

```mermaid
flowchart LR
    d1["Docs: row starts<br/>with the code"] --> c1["Code: circle, square,<br/>then code and name"]
    d3["Docs: condition square,<br/>action circle"] --> c3["Code: condition circle,<br/>action square"]
    d4["Docs: only name,<br/>avatar and date on top"] --> c4["Code: Assistant link<br/>above the header"]
    d5["Docs: no AI automation"] --> c5["Code: GPT Assistant<br/>with dictation"]
    d6["Docs: pending, then<br/>acknowledged or rejected"] --> c6["Code: pending only,<br/>nothing is sent"]
    classDef doc fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef code fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class d1,d3,d4,d5,d6 doc
    class c1,c3,c4,c5,c6 code
```

*Figure: Amber boxes are documented statements, blue boxes the behavior in code. The first row covers LB-004, `screen.feature` and Sprint 001's S1-02, which also disagree with each other on where the shapes go. Context's [comparison](../01-context-and-domain-analysis/09-documents-versus-code.md) dates the row-order change to Sprint 003. The requirement and feature files were not updated to match.*

## Differences that affect the scenarios

| Old statement | Code | How this package handles it |
| --- | --- | --- |
| LB-004 and `docs/08-low-level-design/acceptance/screen.feature` give the row order as code, circle, square, name. | `LucketRow` in [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx) draws circle, square, code, name. | [SC-01](03-scenario-morning-review.md) states the coded order. Detailed Design owns LB-004. |
| The Sprint 002 plan (`docs/07-planning/sprints/sprint-002-local-color-editing/01-sprint-plan.md`) says "condition square or action circle". | Condition is a circle and action a square, both in rows and matrices. | [SC-02](04-scenario-record-a-color.md) uses circle for condition. The sprint record stays as history. |
| LB-007 allows only "LifeBuckets", the avatar and the open date. | The header matches. An "Assistant ↗" link appears above it once the map loads. | Noted in SC-01's caption. Whether LB-007 should mention the link is a question for Detailed Design. |
| The intent (`docs/02-intent/intent.md`) excludes AI automation. | An Assistant with GPT and dictation is built and reported deployed. | Modeled as UC-05 and UC-06 because the code has them. Their place in the purpose is Purpose's decision. |
| LB-011 expects acknowledgement or rejection from the server. | No change is ever sent, so only "pending" exists. | The pending part is in SC-02; the rest waits in [SC-07](09-scenario-close-the-day-proposed.md). |

## Other findings

- The old `docs/03-system-model-and-use-cases/README.md` links to `system-model.md`. That file does not exist, and Git history has no record of it.
- The acceptance README (`docs/08-low-level-design/acceptance/README.md`) is still accurate: no test runner reads the Gherkin files. The Playwright specs in `e2e/` test similar behavior but do not cite the LB numbers.
- Where documents and code agree (LB-001 to LB-003, LB-005, LB-006, LB-008 to LB-010, LB-012 and LB-013), the scenarios keep the documented behavior and cite the September test records. None of it was re-run.
