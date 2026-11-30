# Migration record: detailed design from the old folders

On 30 November 2026 the detailed design scattered across the old `docs/` folders was brought into this folder and checked against the code at commit `5737a9b`. The old files were left exactly as they were.
This page records what moved where, what was left behind and why, and what other stages should pick up.

```mermaid
flowchart LR
    q["old 08 requirements.md"] --> n1["01 Requirements"]
    g["old 08 acceptance/*.feature"] -- "copied into acceptance/" --> n3["03 Acceptance scenarios"]
    t["old 08 taxonomy.json"] -- "described, not moved" --> n4["04 Taxonomy"]
    dm["old 05 data-model.md"] --> n5["05 Data contract"]
    c1["Sprint 001 contracts"] --> n6["06 Session states"]
    c2["Sprint 002 contracts"] --> n7["07 Local color editing"]
    c3["Sprint 003 contract"] --> n2["02 Screen and rows"]
    c4["Sprint 004 integration design"] --> n8["08 and 09 Assistant"]
```

*Figure: Old sources on the left, the pages that replace them on the right. Each page cites its source by path at commit `5737a9b`, so the citation survives deletion of the old folders. Nothing old was approved, so no approval label carries over.*

The folder stands on its own: the Sprint 003 screenshot is copied into [images/](images/) and the Gherkin scenarios into [acceptance/](acceptance/). The only live link into the old tree is `taxonomy.json`, which stays because code reads it; its proposed home is in [the taxonomy page](04-taxonomy.md).

## Left behind

| Source | Reason |
| --- | --- |
| Old 08 README and `docs/templates/specification.md` | Superseded by this folder's README and the ASFG documentation standard. |
| Screenshot folders written by the end-to-end tests (`docs/09-build-and-test/sprint-003-evidence/`, `docs/09-engineering/sprint-004/` and `sprint-005/`) | Test output, owned by 09. **Proposed:** tests write to an untracked output folder, and a deliberate capture is copied into the stage that cites it, as this folder did. Until the test paths change, deleting those folders only means the next run recreates them. |
| Sprint task lists in `docs/07-planning/sprints/` | Execution history of finished sprints. They stay with their sprint records; no open story needs tasks now. |
| Sprint 001 component catalogue (owned paths) | Component boundaries are architecture; see handoffs. |
| Sprint 004 runtime choice and hosted deployment plan | Architecture and operations decisions, not interface contracts. |
| Data proposal's storage strategy and future fields (weekly actions, effort, friction, links) | Storage strategy is architecture; the future fields have no requirement behind them. |
| Sprint 005 acceptance criteria S005-AC01–07 | Sprint acceptance stays with its plan; the dictation interface is in [the endpoint page](08-assistant-endpoint.md). |
| Category matrix mockup | The implemented screenshot in [screen and rows](02-screen-and-rows.md) replaces it. |

## Handoffs (proposals; the coordinator routes them)

- **09 Build and Test:** move `taxonomy.json` beside its readers and fix their path; redirect test screenshots; the error-message proposal in [Assistant errors](09-assistant-errors-and-configuration.md).
- **05 Architecture:** the component catalogue as built, the storage strategy, thread persistence and scaling, and the Sprint 004 runtime choice.
- **07 Planning:** the sprint contract files now have living versions here; this folder cites OD IDs from your [open decisions](../07-planning/05-open-decisions.md) page; whether a server write-path story is planned; the status of OD-12 (approved component boundaries).
- **03 Use Cases and 04 Benchmarks:** whether the Gherkin scenarios become executable, are retired in favor of the Playwright suites, or move to their stages.
- **00 Governance and 01 Context:** the old `docs/08-low-level-design/` holds nothing else worth keeping once `taxonomy.json` has moved.

## Open questions for the owner

1. Adopt the proposed LB-004 wording: circle, square, code, name?
2. Does the Assistant link above the map break LB-007's "header holds only" rule?
3. Drop `currentFocus` and `updatedAt` from the contract?
4. Who should own the LB requirements and Gherkin scenarios long term: 08, or 03 and 04?
