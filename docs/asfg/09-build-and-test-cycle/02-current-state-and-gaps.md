# Current state and gaps

The last recorded test run was on 13 September 2026. This page says what can be known about the code in this repository on 30 November 2026, and what cannot.
Nothing was installed or run to write it: `node_modules` and `server/.venv` are absent from this worktree.

```mermaid
flowchart TB
    tested["Files tested in September<br/>listed in source manifests"]
    import["Baseline import, 3 Nov 2026<br/>commit 7073524"]
    head["Commit 5737a9b<br/>app, e2e, server, tests and scripts<br/>unchanged since the import"]
    tax["Missing path<br/>docs/08-specifications-as-code/taxonomy.json"]
    seed["scripts/fixtures/seed.mjs"]
    spec["e2e/app.spec.ts"]
    init["scripts/production/initialize-owner.mjs"]
    gates["npm run local and<br/>npm run test:e2e"]
    tested -.->|"tested commits absent;<br/>Sprint 001: 14 of 30 files identical;<br/>Sprint 002: 3 of 10 identical"| import
    import --> head
    head --> seed
    head --> spec
    head --> init
    seed -->|"reads"| tax
    spec -->|"reads"| tax
    init -->|"reads"| tax
    gates -->|"seed before tests"| seed
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef unknown fill:#fef3c7,stroke:#b45309,color:#1f2937
    class tax,seed,spec,init,gates broken
    class tested,import unknown
```

*Figure: Red parts depend on a path that no longer exists. Amber parts cannot be matched to the code that was tested. Checked by reading and hashing files on 30 November 2026.*

## What is known

- **The test code has not changed since it arrived.** `git log` shows `app/`, `e2e/`, `server/`, `tests/` and `scripts/` untouched since the 3 November import, commit `7073524`.
- **The tested source is not here.** None of the baselines cited in the sprint records (for example `b967e41`, `a2a4fdd`, `48ecb80`) or the release commits (`5799be0`, `0d4ccfa`, `a4026bb`) exist in this repository.
- **Most files changed after the earliest runs.** Against the [Sprint 001 manifest](evidence/sprint-001-source-sha256.txt), 14 of 30 current files are identical; against the [Sprint 002 manifest](evidence/sprint-002-source-sha256.txt), 3 of 10. Sprints 003–005 left no manifest.
- **The taxonomy path is broken.** Three files read `docs/08-specifications-as-code/taxonomy.json`; the file now lives in `docs/08-low-level-design/`. 01 Context reported this first, in [repository drift](../01-context-and-domain-analysis/10-repository-drift.md). The fix is tracked as a [follow-up for coding](15-follow-up-taxonomy-path.md).

## What follows, by inference only

- `npm run local` and `npm run test:e2e` would stop while seeding, before any browser test runs; `e2e/app.spec.ts` would also fail on its own read.
- `npm run test:unit`, `test:rules` and `test:chat` do not touch that path and may still pass.
- None of this is confirmed. Installing, running and fixing need an active sprint, and none is active.

## Other gaps

- **Source companions:** no Markdown companion sits beside any source or test file, as the ASFG standard requires.
- **Runtime drift:** Sprint 003 ran on Node 26.7.0, outside the declared `>=22.12 <25`; Sprint 004 reran on Node 24.21.0.
- **Browser coverage:** Chromium only. No Safari, Firefox, physical-phone or assistive-technology run is recorded.
