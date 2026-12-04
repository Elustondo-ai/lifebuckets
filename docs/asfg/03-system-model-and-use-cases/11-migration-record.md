# What was migrated from the old documents, and what was not

The old `docs/01-` to `docs/12-` folders were left unchanged, and the owner plans to remove them. Here is which old documents fed which new pages, and which were not migrated and why.
Old "proposed", "approved" or commit-hash labels were not carried over. Every old source is cited by its path at commit `5737a9b`, so the citations survive the removal.

```mermaid
flowchart LR
    f1["screen.feature"] --> s1["SC-01, SC-02"]
    f2["business-day.feature"] --> s3["SC-03, SC-07"]
    f3["offline-and-ownership"] --> s4["SC-04, SC-05, SC-07"]
    p2["Sprint plans, design notes"] --> s6["SC-01, SC-02, SC-05, SC-06"]
    i1["Intent, context, LB IDs"] --> m["System model, use cases"]
    k1["Placeholders, template"] --> x["Not migrated"]
    classDef skip fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class k1,x skip
```

*Figure: Old sources on the left, new pages on the right. The gray row stands for the old `03` README, the use-case template and the `04` and `05` placeholder READMEs, none of which was migrated. The tables below give full paths.*

## Migrated

| Old source | New page | What moved |
| --- | --- | --- |
| `docs/08-low-level-design/acceptance/screen.feature` | [SC-01](03-scenario-morning-review.md), [SC-02](04-scenario-record-a-color.md) | Scanning, expanding, row layout, compact header, matrix, local color update |
| `docs/08-low-level-design/acceptance/business-day.feature` | [SC-03](05-scenario-open-day-stays-put.md), [SC-07](09-scenario-close-the-day-proposed.md) | Events the open day survives, the no-open-day state, the stale-device conflict |
| `docs/08-low-level-design/acceptance/offline-and-ownership.feature` | [SC-04](06-scenario-reopen-offline.md), [SC-05](07-scenario-sign-out-and-clear.md), SC-07 | Offline restart, honest missing data, owner isolation, pending versus acknowledged |
| Sprint 002 (`docs/07-planning/sprints/sprint-002-local-color-editing/01-sprint-plan.md`), 003 (`docs/07-planning/sprints/sprint-003-category-status-matrix/01-sprint-plan.md`), 004 (`docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`) and 005 (`docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md`) plans | SC-01, SC-02, SC-05, SC-06 | User-visible acceptance criteria, rewritten as flows and outcomes |
| Assistant (`docs/05-high-level-architecture/mockups/assistant-chatkit.md`) and dictation (`docs/05-high-level-architecture/mockups/assistant-dictation.md`) design notes | [SC-06](08-scenario-chat-and-dictate.md) | Intended interaction and error states, checked against the code |
| Intent (`docs/02-intent/intent.md`), context (`docs/01-context-and-domain-analysis/context.md`), requirements (`docs/08-low-level-design/requirements.md`) | [System model](01-system-model.md), [use cases](02-use-cases.md) | Actors, boundary, intended outcomes and the LB numbers used for tracing |

Four screenshots are displayed but not copied: `expanded-320.png`, `palette-320.png` and `offline-restart.png` in `docs/09-build-and-test/sprint-003-evidence/`, and `assistant-phone-dictation.png` in `docs/09-engineering/sprint-005/`. The e2e tests write these folders, so by the lead's instruction they stay in place, and the scenarios link to them live. A test run replaces them; each caption describes the copy at `5737a9b`.

## Not migrated

| Old source | Why |
| --- | --- |
| Old `03` README (`docs/03-system-model-and-use-cases/README.md`) | Template text, plus a link to a `system-model.md` that never existed. This package supersedes it. |
| Use-case template (`docs/templates/use-case.md`) | Empty headings. The ASFG scenario contract covers the same fields. |
| `docs/04-benchmarks-test-strategy-and-success-criteria/use-cases/README.md` | Describes benchmark experiments, not system use cases, and records no evidence. Left for 04 EvalStrategy. |
| `docs/05-high-level-architecture/uml/README.md` | A one-line placeholder with no diagrams. |
| Category matrix design note (`docs/05-high-level-architecture/mockups/category-status-matrix.md`) | Component design detail for Architecture and Detailed Design. SC-01 shows the built matrix instead. |
| Assistant mockup images and HTML (`docs/05-high-level-architecture/mockups/assistant-*`) | Superseded by real screenshots of the built Assistant. Design history only. |
| Sprint task, deployment and verification records; architecture documents; test strategy (`docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md`) | These are planning, build, operations, architecture or test-strategy material, owned by other stages. |
| Test reports, reviews and deployment records cited as evidence (`docs/09-build-and-test/`, `docs/09-engineering/`, `docs/10-qa-review/`, `docs/11-operational-reality/`) | Quoted by path and commit only. They belong to Build and Test, Review and Operations. |
| Open decisions, roadmap and backlog (`docs/07-planning/`) | Cited by decision number. Planning owns them. |
| `docs/08-low-level-design/taxonomy.json` | Read by code. It was not copied; the scenarios cite only its counts. |
| Product baseline (`docs/reference/product-baseline.md`) | Provenance, already covered by Context's [sources page](../01-context-and-domain-analysis/11-sources-and-provenance.md). |

Questions and proposals for other stages are in [open questions and handoffs](12-open-questions-and-handoffs.md).
