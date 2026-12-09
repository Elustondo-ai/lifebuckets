# Where the taxonomy came from

The seven categories and 49 luckets come from the owner's existing tracker, by way of the Sprint One implementation guide. They were frozen into a JSON specification in September 2026.
The same list created every owner's rows in Firestore. For the real production account, the deployment record (`docs/11-operational-reality/production-deployment-2026-09-11.md`, commit `5737a9b`) describes a create-only initializer that matches `initialize-owner.mjs`.
Since Sprint 006 the map no longer reads those rows: it reads the codes and names straight from each user's tracker. The list now feeds only the simulated trackers of local tests and the old initializer, which still expects a path that no longer exists.

```mermaid
flowchart TB
    tracker["Owner's Google Sheets tracker<br/>existing codes and names"]
    guide["Sprint One implementation guide<br/>Google Doc appendix"]
    json["docs/08-low-level-design/taxonomy.json<br/>level one only, status proposed"]
    seed["scripts/fixtures/seed.mjs<br/>local test accounts"]
    sim[("Simulated trackers<br/>Daily tab, local tests only")]
    initp["scripts/production/initialize-owner.mjs<br/>one production owner, once"]
    fs[("Firestore rows, 56 per owner<br/>no longer read by the map")]
    tracker -.->|"source per the documents;<br/>mapping never verified, OD-11"| guide
    guide -->|"snapshot, 2026-09-10"| json
    json -->|"read from its real path<br/>since Sprint 006"| seed
    json -->|"read from the old path,<br/>now missing"| initp
    seed -->|"since Sprint 006"| sim
    initp -->|"2026-09-11, reported"| fs
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class initp broken
```

*Figure: The taxonomy's path from the tracker to the September rows and today's test trackers, at `2cf4df1`. The red script reads `docs/08-specifications-as-code/taxonomy.json`, which no longer exists (see [repository drift](10-repository-drift.md)). The seed script was fixed in Sprint 006.*

## What the specification says about itself

[`taxonomy.json`](../../08-low-level-design/taxonomy.json) declares version 1 and status "proposed". It covers level one only, and array order is display order.
It calls itself "not a Firestore seed or live tracker export", and its source is the Sprint One guide in Google Docs. That guide was not read for this package.
The prior context says deeper nodes exist but that the guide's appendix does not enumerate them, and no file in this repository lists them. Validating them is open decision OD-11.
This package does not copy the list, because the JSON is the authoritative file and code reads it. The [domain model](04-domain-model.md) gives the shape and counts.

## Things a reader should know

- **The codes are identities and the names are labels.** The client requires every code to be unique but allows repeated names.
- **One name is used twice.** "LifeBuckets" appears as A7 under Life and as F4 under Beyond, so screens and conversations need the code to tell them apart.
- **Names are free-form.** They include characters such as `+`, `=` and `/` (for example D1 "Friends+", C8 "BePro=Learn", F5 "SDLC/ESA2"). Only category A starts its numbering at 0 (A0 "Awareness").
- **Stored rows carry display paths.** A category row stores `"A — Life"` with an em dash, and a lucket row stores `"A1 Mind"`. Renaming an item would mean rewriting those paths in every row (see the data contract, `docs/05-high-level-architecture/data-model.md`, commit `5737a9b`).
- **No tracker data came across in September.** Production started from this list with blank colors and no legacy import (`docs/11-operational-reality/production-environment.md`, commit `5737a9b`). Since Sprint 006 no mapping is needed: the map shows the tracker's own rows, so its codes can differ from this list.

Sources: migrated from the vocabulary notes in `docs/01-context-and-domain-analysis/context.md` and from the product baseline, `docs/reference/product-baseline.md`, both at commit `5737a9b`, checked against `taxonomy.json` and the two scripts.
