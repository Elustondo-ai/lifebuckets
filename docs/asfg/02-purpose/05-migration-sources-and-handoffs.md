# Migration record: sources, skipped material and handoffs

On 30 November 2026 the Team 001 lead asked each specialist to move documents worth keeping from the old `docs/` folders into `docs/asfg/`. This page records what Purpose took, what it left and why.
The old folders are expected to be deleted after the migration, so the Purpose pages do not link to them. Every old source is cited by its path at commit `5737a9b`, where it can still be read with `git show 5737a9b:<path>`.
The old files were left exactly as they were. No old status label, approval or commit reference carries over to the new pages.

```mermaid
flowchart LR
    intent["02-intent/intent.md"] --> p["New Purpose pages"]
    ctx["01-context.../context.md"] --> p
    base["reference/product-baseline.md"] --> p
    sprints["Sprint 003 to 005 plan goals"] --> p
    backlog["07-planning/backlog.md"] --> p
    rest["Planning, design, test<br/>and architecture records"] -.->|"cited, not copied"| p
    stub["02-intent/README.md,<br/>templates/intent.md, docs/README.md"] -.->|"skipped"| x["Not migrated"]
    classDef src fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    classDef skip fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class intent,ctx,base,sprints,backlog src
    class rest,stub,x skip
```

*Figure: Solid arrows are migrated content, rewritten. Dotted arrows are material cited where it helps or skipped.*

## Migrated

| Source | What was kept | Where |
| --- | --- | --- |
| `docs/02-intent/intent.md` | Outcomes, boundaries, exclusions and what success means | [01](01-purpose.md), [02](02-outcomes-and-boundaries.md), [03](03-acceptance-questions.md) |
| `docs/01-context-and-domain-analysis/context.md` | Whose problem it is, the three review rhythms, the tools the User keeps by hand | [01](01-purpose.md) |
| `docs/reference/product-baseline.md` | Provenance: the intent came from a User-supplied product suggestion and an implementation guide, and was always a proposal | This page |
| `docs/07-planning/sprints/sprint-003-category-status-matrix/01-sprint-plan.md` | The goal of a truthful view, with no averages or rankings | [01](01-purpose.md) |
| `01-sprint-plan.md` in `docs/07-planning/sprints/sprint-004-chatkit-poc/` and `sprint-005-assistant-dictation/` | Why the Assistant was built, as documented | [04](04-old-intent-versus-code.md) |
| `docs/07-planning/backlog.md` | Planned Drive and Sheets work that conflicts with the intent | [03](03-acceptance-questions.md), [04](04-old-intent-versus-code.md) |

## Skipped

| Source | Reason |
| --- | --- |
| `docs/02-intent/README.md` | A navigation stub; replaced by this stage's README. |
| `docs/templates/intent.md` | A blank template; the ASFG Purpose contract replaces it. |
| `docs/README.md` | Navigation only, with broken links; no purpose content. |
| `docs/reference/methodology-adaptation.md` | A record of methodology setup, not product purpose. |
| `docs/07-planning/roadmap.md` and `open-decisions.md`, `docs/08-low-level-design/requirements.md`, `docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md`, `docs/05-high-level-architecture/long-term-architecture.md` | Owned by Planning, Detailed Design, Benchmarks and Architecture. Read as evidence; the purpose-relevant points are restated in pages 02 to 04. |

## Handoffs

| To | Proposal |
| --- | --- |
| 07 Planning | D2 is decided for Drive read only ([30 November 2026](03-acceptance-questions.md#d2-for-google-drive-decided-30-november-2026)): this is the answer [blocker B1](../07-planning/11-sprint-006-blockers.md) asked Purpose to record. Drive writes are not covered. Hold the Sheets candidate until it is decided with Sprint 007. Once the Purpose is accepted, quote its why in the epics. Planning's draft names Purpose as the owner of OD-01 (color meanings): agree whether Purpose sets the colors or only the states they must show. |
| 03 Use Cases | Assistant and editing scenarios depend on D1 and D3. Drive read of approved resources is now in the purpose, so its scenario can be written. |
| 04 Benchmarks | Map the acceptance questions, including the new question 8 on approved Drive resources, to the evaluation of ordinary personal review. |
| 05 Architecture | The proposed future agent services assume an AI purpose that D1 has not settled. For Drive, the purpose covers reading approved resources only; nothing in it needs write access. |
| 00 Governance | Exact-hash receipts were deferred by the owner and not written. |
