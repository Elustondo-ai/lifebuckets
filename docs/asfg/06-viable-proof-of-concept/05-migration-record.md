# Where this material came from

On 30 November 2026, Pablo asked each ASFG specialist to bring the worthwhile documents from the old `docs/` folders into `docs/asfg/`. Pablo plans to delete the old folders afterwards. LifeBuckets' only real proof of concept is the Sprint 004 ChatKit proof, whose records sit in the old Planning and Engineering folders, not in the old POC folder.
Old sources are cited by path under `docs/` at commit `5737a9b`, which is on `main` ([browse that tree](https://github.com/Elustondo-ai/lifebuckets/tree/5737a9b/docs)). Nothing was copied word for word, and no old file was changed, moved or deleted.

```mermaid
flowchart LR
    plan["Sprint 004 plan,<br/>design, readiness"] --> d1["01 The proof"]
    eng["Sprint 004 validation,<br/>local README, live result,<br/>screenshot"] --> d2["02 Results"]
    eng --> d1
    later["Hosted plan, reviews,<br/>operations records"] --> d3["03 Proof vs code"]
    later --> d4["04 Open risks"]
    code["Code at 5737a9b"] --> d3
    old["Old POC README<br/>and template"] --> skip["Skipped"]
    tasks["Tasks, hosted tasks,<br/>runbook, hosted validation"] --> skip
    classDef src fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    classDef out fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class plan,eng,later,code,old,tasks src
    class d1,d2,d3,d4 out
```

*Figure: Old sources (grey) and the new pages they feed (blue). Hosted and later records were used only as evidence of what happened after the proof.*

## Migrated

| Old source at `5737a9b` | Taken | Now in |
| --- | --- | --- |
| `07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`, `02-integration-design.md`, `03-readiness-decisions.md` | Goal, scope, exclusions, setup, limits, runtime choice | [01](01-chatkit-assistant-proof.md) |
| `09-engineering/sprint-004/validation.md`, `README.md`, `live-result.json` | Results, corrections, gaps, budget, how to reproduce | [01](01-chatkit-assistant-proof.md), [02](02-chatkit-proof-results.md) |
| `07-planning/sprints/sprint-004-chatkit-poc/05-hosted-deployment-plan.md`, `10-qa-review/sprint-004-review.md`, `11-operational-reality/sprint-004-hosted-deployment.md`, `11-operational-reality/sprint-005-hosted-deployment.md`, `05-high-level-architecture/long-term-architecture.md` | What became of the proof, carried risks | [03](03-proof-versus-code-today.md), [04](04-open-risks.md) |
| `06-proof-of-concept/README.md`, the folder's only file | Purpose sentence only | [README](README.md) |

## Left in place

[`live-check.mjs`](../../../e2e/chatkit/live-check.mjs) writes `assistant-live-phone.png` and `live-result.json`, and [`hosted.spec.ts`](../../../e2e/chatkit/hosted.spec.ts) writes `hosted-recovery-*.png`, all into `docs/09-engineering/sprint-004/`. By team decision, test-written files stay where they are and are not copied. Page 01 displays the phone screenshot from there.

## Skipped

| Old source at `5737a9b` | Reason |
| --- | --- |
| `06-proof-of-concept/README.md`, rest of it | Generic text. Its one link, `screen-and-offline-proof.md`, points to a file that does not exist and never appears in this repository's history. |
| `templates/proof-of-concept.md` | Template with no project content, superseded by ASFG's experiment procedure. It also names a folder that no longer exists. |
| `07-planning/sprints/sprint-004-chatkit-poc/04-sprint-plan-tasks.md` | Implementation plan, not experiment design. Belongs to Planning. |
| `…/06-hosted-deployment-tasks.md`, `09-engineering/sprint-004/hosted-runbook.md`, `hosted-validation.md` | Production release work after the proof. Belongs to Build and Test, Review and Operations. |
| `09-engineering/sprint-004/assistant-phone-welcome.png`, `assistant-phone-chat.png`, `assistant-desktop-chat.png` | Screenshots of simulated replies. The live screenshot shows the same page with real evidence. No current test writes them. |
| `05-high-level-architecture/mockups/assistant-chatkit.md` and its images | Interface design, not an experiment. Belongs to Architecture or Detailed Design. |
| `07-planning/sprints/sprint-005-assistant-dictation/` and `09-engineering/sprint-005/` | A feature sprint, not a proof. Its microphone check is verification. |

Handoffs and open questions are in [handoffs](06-handoffs.md).
