# Migration record: from the old planning folder to ASFG

On 30 November 2026 Planning (ASFG-07) read all 29 files in `docs/07-planning/` and all 19 in `docs/templates/`, and checked their claims against the code, Git history and the build, review and operations records.
This page accounts for every one of those 48 files. The old folders are due to be deleted; each file stays retrievable with `git show 5737a9b:<path>`.
Below, `sprint-001/` means `docs/07-planning/sprints/sprint-001-read-only-life-map/`, and likewise `sprint-002-local-color-editing`, `sprint-003-category-status-matrix`, `sprint-004-chatkit-poc` and `sprint-005-assistant-dictation`.

```mermaid
flowchart LR
    reg["sprints/README.md<br/>registry"] --> h["01 Sprint history"]
    plans["Five sprint plans<br/>goals"] --> h
    plans --> g["02 Delivery gaps"]
    road["roadmap.md"] --> r["03 Roadmap progress"]
    back["backlog.md"] --> b["04 Product Backlog"]
    od["open-decisions.md"] --> d["05 Open decisions"]
    rest["Contracts, acceptance,<br/>tasks, deployment plans"] -.->|"handoff"| other["Other stage owners"]
    tpl["Sprint templates,<br/>folder README"] -.->|"skipped"| none["Not migrated"]
```

*Figure: Planning content moved into pages 01 to 05; material owned by other stages was handed off; forms and navigation were skipped.*

## Migrated into this folder

| Old file in `docs/07-planning/` | Migrated to | What moved |
| --- | --- | --- |
| `sprints/README.md` | [01 Sprint history](01-sprint-history.md), [02](02-delivery-gaps.md) | Corrected sprint list; its previous-sprint rule is quoted in 02. |
| `sprint-00N/01-sprint-plan.md`, all five | [01](01-sprint-history.md) | Goals word for word. The rest of each plan, scope and exclusions of finished sprints, is history and was not copied. |
| `roadmap.md` | [03 Roadmap progress](03-roadmap-progress.md) | All six increments and gates, word for word. |
| `backlog.md` | [04 Product Backlog](04-product-backlog.md) | Candidates 006 and 007 word for word; the Sprint 005 entry is covered by history. |
| `open-decisions.md` | [05 Open decisions](05-open-decisions.md) | All twelve questions word for word. |
| `sprint-001/02-scope-decisions.md` | [05](05-open-decisions.md) | Used as evidence only; its design choices are handed off to 05 Architecture. |

## Not migrated: belongs to another stage

| Old files | Owner who should decide |
| --- | --- |
| `sprint-001/03-acceptance.md` (S1-01 to S1-09 and the end-to-end gate) | 04 Benchmarks |
| `sprint-001/04-components-and-contracts.md`, `sprint-002/02-components-and-contracts.md`, `sprint-003/02-components-and-contract.md` | 05 Architecture, 08 Detailed Design |
| `sprint-004/02-integration-design.md`, `sprint-004/03-readiness-decisions.md` | 05 Architecture |
| `sprint-001/05-sprint-plan-tasks.md`, `06-foundation-tasks.md`, `07-integration-tasks.md`, `08-verification-tasks.md`; `sprint-002/03-sprint-plan-tasks.md`; `sprint-003/03-sprint-plan-tasks.md`; `sprint-004/04-sprint-plan-tasks.md`; `sprint-005/02-sprint-plan-tasks.md` | 08 Detailed Design |
| `sprint-001/09-deployment-scope-proposal.md`, `sprint-002/04-production-deployment-tasks.md`, `sprint-004/05-hosted-deployment-plan.md`, `sprint-004/06-hosted-deployment-tasks.md` | 11 Operations |

## Not migrated: not worth keeping here

| Old files | Reason |
| --- | --- |
| `docs/07-planning/README.md` | Navigation only; replaced by this folder's [README](README.md). |
| The "Create a sprint package" steps in `sprints/README.md` | Old SDLC2 procedure, replaced by ASFG sprint start and close; any surviving rule is a 00 Governance decision. |
| `docs/templates/sprint-plan.md`, `sprint-plan-tasks.md` | Blank forms with no project facts; ASFG defines sprint scope, acceptance and branches its own way. |
| `docs/templates/README.md` and the other 16 forms: `architecture`, `component`, `context`, `contract`, `delivered-scope`, `deployment`, `disposition`, `environment`, `intent`, `learning`, `proof-of-concept`, `review`, `specification`, `test-report`, `test-strategy`, `use-case` | Blank forms for other stages, with no project facts. |
| Commit hashes and "approved" labels in all of the above | None of the cited commits exists in this repository; old approvals do not carry over. |

No file in these folders is an image or evidence that these pages display, so nothing was copied in.
