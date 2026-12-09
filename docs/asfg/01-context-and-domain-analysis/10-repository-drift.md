# Repository drift

Some problems are not about product intent but about the repository itself. Code points at a folder that no longer exists, and the summary records disagree with the evidence.
They matter here because they decide which sources later specialists can trust without checking.

```mermaid
flowchart TB
    runs["npm run local, npm run test:e2e"]
    seed["scripts/fixtures/seed.mjs"]
    initp["scripts/production/<br/>initialize-owner.mjs"]
    spec["e2e/app.spec.ts"]
    old["docs/08-specifications-as-code/<br/>taxonomy.json: missing path"]
    tax["docs/08-low-level-design/<br/>taxonomy.json: the file that exists"]
    runs -->|"seed first"| seed
    seed -->|"reads"| old
    initp -->|"reads"| old
    spec -->|"reads"| old
    old -.->|"renamed to"| tax
    readme["README.md:<br/>local only, no deployment"]
    registry["Sprint registry:<br/>only Sprint 001"]
    ops["Operations records:<br/>deployed through Sprint 005"]
    readme -.->|"contradicts"| ops
    registry -.->|"contradicts"| ops
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef stale fill:#fef3c7,stroke:#b45309,color:#1f2937
    class old,seed,initp,spec,runs broken
    class readme,registry stale
```

*Figure: Red nodes depend on a path that does not exist. Amber records disagree with the operations evidence. Checked by reading the files and listing the folders; nothing was executed.*

## Findings

1. **The taxonomy path is broken in three code files.** [`seed.mjs`](../../../scripts/fixtures/seed.mjs), [`initialize-owner.mjs`](../../../scripts/production/initialize-owner.mjs) and [`e2e/app.spec.ts`](../../../e2e/app.spec.ts) read `docs/08-specifications-as-code/taxonomy.json`, but the file is now in `docs/08-low-level-design/`. The folder was already renamed when this repository's history begins (3 November 2026). *Inferred:* `npm run local` and `npm run test:e2e` would stop while seeding, and the owner initializer would stop before writing anything. Not confirmed by running. *Update, 8 December 2026:* at `2cf4df1` only `initialize-owner.mjs` still reads the old path; Sprint 006 fixed `seed.mjs`, and `e2e/app.spec.ts` now takes the path from it.
2. **The README is out of date.** It says Sprint 001 runs locally only, with "no live Firebase deployment". The operations records (`docs/11-operational-reality/production-environment.md`, commit `5737a9b`) report personal production since 11 September 2026 and Sprint 005 deployed on 13 September.
3. **The sprint registry is out of date.** The registry (`docs/07-planning/sprints/README.md`, commit `5737a9b`) lists only Sprint 001, as "review pending". Folders for Sprints 002–005 exist, and the records for 003–005 report deployment.
4. **Many document links are broken.** `docs/README.md` and many other pages (at commit `5737a9b`) link to old folder names: `00-sdlc2-governance`, `05-viable-proof-of-concept`, `06-solution-design-and-architecture`, `08-specifications-as-code`, `10-review-and-release`. Build evidence is split between `09-build-and-test/` and `09-engineering/`.
5. **Release history is missing.** The release commits cited in the evidence (`5799be0`, `0d4ccfa`, `a4026bb`) are not in this repository. Whether the code here is exactly the deployed code cannot be shown from this checkout.
6. **The release tooling is tied to an old branch.** [`deploy.py`](../../../scripts/chatkit/deploy.py) accepts only `codex/sprint-004-chatkit-poc`, yet Sprint 005 is recorded as released from its own branch. How that was done is not recorded.
7. **The example settings are incomplete.** [`.env.example`](../../../.env.example) omits `VITE_CHATKIT_DOMAIN_KEY`, which the production build requires.
8. **The shapes changed meaning in Sprint 003.** In Sprints 001–002, condition was a square and action a circle, as the Sprint 002 plan and report say and the screenshots show. That contradicted LB-004 even then. Sprint 003 switched to condition circles and action squares, which the code uses today ([design origins](16-life-map-design-origins.md)). Older records describe the old convention.
