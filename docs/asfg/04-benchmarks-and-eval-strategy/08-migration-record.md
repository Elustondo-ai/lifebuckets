# Migration record

On 30 November 2026 the owner asked the team's specialists to move worthwhile documents from the old `docs/` folders into `docs/asfg/`. The old folders are due to be removed afterwards.
This page records which old documents fed this folder, which were left behind, and why. The old documents were not edited, moved or deleted. They are cited by path at commit `5737a9b`.

```mermaid
flowchart LR
    ts["Old 04: test strategy,<br/>README, evaluation note"]
    req["Old 08: requirements<br/>and Gherkin scenarios"]
    spr["Old 07: Sprint 001–005<br/>acceptance sections"]
    ev["Old 09 and 10:<br/>reports and reviews"]
    arch["Old 05: scaling and<br/>messaging notes"]
    tpl["Old templates"]
    new["This folder:<br/>approach and criteria"]
    cov["This folder:<br/>coverage and validity"]
    def["This folder:<br/>deferred evaluations"]
    skip["Skipped"]
    ts --> new
    req --> new
    spr --> new
    ev -->|"cited as evidence"| cov
    req --> def
    arch --> def
    tpl --> skip
```

*Figure: Where the old material went. Evidence was cited where it lives, not copied.*

## Migrated, rewritten

| Old source (at `5737a9b`) | Now in | What changed |
| --- | --- | --- |
| `docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md` | [Approach](01-evaluation-approach.md), [life map](02-life-map-criteria.md), [offline](03-offline-ownership-and-editing-criteria.md), [deferred](07-deferred-evaluations.md) | Area table split into criteria with failure examples; its broken link to `08-specifications-as-code` dropped |
| `docs/04-benchmarks-test-strategy-and-success-criteria/README.md` and `use-cases/README.md` | [README](README.md), [deferred](07-deferred-evaluations.md) | Purpose kept; the folder-per-benchmark rule kept |
| `docs/08-low-level-design/requirements.md`, LB-001–013 | [Life map](02-life-map-criteria.md), [offline](03-offline-ownership-and-editing-criteria.md) | Quoted by ID as criteria; LB-004's stale order corrected to match the code. 08 keeps the requirements |
| `docs/08-low-level-design/acceptance/` (README and three `.feature` files) | Same pages and [deferred](07-deferred-evaluations.md) | Behavior restated; `@future_writes` moved to deferred |
| `docs/07-planning/sprints/sprint-001-read-only-life-map/03-acceptance.md` | [Approach](01-evaluation-approach.md) and criteria pages | S1-01–09 all adopted; the one-command gate and evidence rules kept |
| Sprint 002 and 003 `01-sprint-plan.md` acceptance lists | [Offline](03-offline-ownership-and-editing-criteria.md), [life map](02-life-map-criteria.md) | Grouped by area; every Sprint 003 item kept |
| Sprint 004 and 005 `01-sprint-plan.md` acceptance lists | [Assistant](04-assistant-criteria.md) | S005-AC01–07 adopted; reply quality noted as missing |

## Left behind

| Old source (at `5737a9b`) | Reason |
| --- | --- |
| `docs/templates/test-strategy.md` and `test-report.md` | Blank templates; the ASFG documentation standard replaces them |
| External guide images that Sprint 001 compared against | Overtaken: Sprint 003 changed theme and row order at the owner's request |
| LB supporting constraints on hierarchy levels and imports | Data rules that 08 Detailed Design owns and migrated |
| Test reports, validations, reviews and `live-result.json` in old 09, `09-engineering` and 10 | Evidence for stages 09 and 10, which migrated them; cited, not copied |
| `docs/02-intent/intent.md`, old 05 scaling and messaging notes | Owned by Purpose and Architecture; only cited here |
| `docs/08-low-level-design/taxonomy.json` | Read by code; never moved or copied |
| `expanded-320.png` (Sprint 003) and `assistant-phone-dictation.png` (Sprint 005) | Written by the browser tests, so their folders stay; linked in place, not copied |

Handoffs and open questions are on the [next page](09-handoffs-and-open-questions.md).
