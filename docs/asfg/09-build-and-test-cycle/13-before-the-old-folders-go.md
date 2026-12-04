# Before the old folders go

The old `docs/` folders are due to be deleted once the migration is done. This page shows what this folder copied so that it stands alone, and which code still writes into the old folders.
That code needs a sprint before the folders can safely go. Read from the code at commit `5737a9b`; nothing was run.

```mermaid
flowchart LR
    app["e2e/app.spec.ts"]
    colors["e2e/colors.spec.ts"]
    matrix["e2e/matrix.spec.ts"]
    assistant["e2e/chatkit/assistant.spec.ts"]
    hosted["e2e/chatkit/hosted.spec.ts"]
    live["e2e/chatkit/live-check.mjs"]
    seed["scripts/fixtures/seed.mjs<br/>scripts/production/initialize-owner.mjs"]
    s3["docs/09-build-and-test/<br/>sprint-003-evidence/"]
    s4["docs/09-engineering/sprint-004/"]
    s5["docs/09-engineering/sprint-005/"]
    tax["docs/08-specifications-as-code/<br/>taxonomy.json, already missing"]
    app -->|"writes"| s3
    colors -->|"writes"| s3
    matrix -->|"writes"| s3
    assistant -->|"writes"| s5
    hosted -->|"writes"| s4
    live -->|"writes"| s4
    app -->|"reads"| tax
    seed -->|"reads"| tax
    classDef old fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class s3,s4,s5 old
    class tax broken
```

*Figure: Test code saves screenshots, and one JSON result, into three old evidence folders. Three files read a taxonomy path that no longer exists.*

## What the code does

| Code | Writes or reads |
| --- | --- |
| `e2e/app.spec.ts` | Collapsed, expanded and offline screenshots into `sprint-003-evidence/`; reads the missing taxonomy path |
| `e2e/colors.spec.ts`, `e2e/matrix.spec.ts` | `palette-320.png` and `boundaries-*.png` into `sprint-003-evidence/` |
| `e2e/chatkit/assistant.spec.ts` | Dictation, phone and desktop chat screenshots into `docs/09-engineering/sprint-005/` |
| `e2e/chatkit/hosted.spec.ts`, `live-check.mjs` | Recovery and live screenshots plus `live-result.json` into `docs/09-engineering/sprint-004/` |
| `scripts/fixtures/seed.mjs`, `scripts/production/initialize-owner.mjs` | Read `docs/08-specifications-as-code/taxonomy.json`; the real file is `docs/08-low-level-design/taxonomy.json` |

*Inferred, not run:* deleting the evidence folders would not stop the tests, because Playwright creates missing folders when saving a screenshot. The next run would quietly recreate the old folders. The taxonomy file in `docs/08-low-level-design/` must stay until the code points at its new home.
A sprint should send these outputs somewhere that survives and fix the taxonomy path, which is tracked as a [follow-up for coding](15-follow-up-taxonomy-path.md). Where they go is for 07 Planning, 08 Detailed Design and the owner to decide.

## What was copied here

- **`images/`**: the six screenshots the pages show, from Sprints 001–005.
- **`evidence/`**: the Sprint 001 and 002 source manifests, the Sprint 001 dependency audit and the Sprint 004 live result.
Each copy was checked byte for byte against its original with SHA-256. Captions name the original path. Everything else is cited by path at commit `5737a9b`; see the [inventory](14-old-folder-inventory.md).
