# Sources and provenance

Every claim in this package comes from one of three kinds of source, and they differ in how far they can be trusted.
The code was read in full. The product documents state intentions. The sprint evidence reports what agents observed in September 2026, and no one has checked it independently.

```mermaid
flowchart TB
    subgraph outside["Outside this repository or missing"]
        direction LR
        gpt["GPT product suggestion<br/>pasted in a 2026-09 task"]
        guide["Sprint One implementation guide<br/>Google Doc, not read here"]
        aishop["AI Shop methodology<br/>commit a13c2c5"]
        hist["Original Git history<br/>absent here"]
    end
    subgraph repo["In this repository"]
        direction LR
        base["Product baseline and taxonomy<br/>docs/reference, docs/08"]
        docs["Product documents 01-08<br/>2026-09, proposed"]
        code["Code at 5737a9b<br/>read in full"]
        evidence["Sprint evidence 09-11<br/>2026-09, agent-written"]
    end
    pkg["This context package<br/>2026-11-30"]
    gpt --> base
    guide --> base
    aishop --> docs
    base --> docs
    docs --> code
    code --> evidence
    hist -.->|"would link evidence to code"| evidence
    code -->|"observed"| pkg
    docs -->|"documented intent"| pkg
    evidence -->|"reported, not re-verified"| pkg
    classDef external fill:#e5e7eb,stroke:#6b7280,color:#1f2937,stroke-dasharray:4 3
    class gpt,guide,aishop,hist external
```

*Figure: Where each kind of knowledge came from. Gray dashed nodes are outside this repository or missing from it.*

## What was read

| Source | Scope | Strength |
| --- | --- | --- |
| Application code | Every tracked file in `app/`, `server/`, `scripts/`, `tests/` and `e2e/`, plus `firebase.json`, `firestore.rules`, `package.json`, Vite, React Router, Vitest, Playwright, TypeScript and ignore files. Branch `asfg/team/001`, commit `5737a9b`. | **Code shows.** Static reading only: no build, test or run, because `node_modules` and `server/.venv` are not installed here. |
| Product documents | Context (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`), intent (`docs/02-intent/intent.md`, commit `5737a9b`), architecture folder (`docs/05-high-level-architecture/README.md`, commit `5737a9b`), requirements (`docs/08-low-level-design/requirements.md`, commit `5737a9b`), [taxonomy](../../08-low-level-design/taxonomy.json), planning (`docs/07-planning/README.md`, commit `5737a9b`), references (`docs/reference/README.md`, commit `5737a9b`). | **Documents report.** All say "proposed"; none records a human approval. |
| Sprint evidence | Selected reports in `docs/09-*`, `docs/10-qa-review/` and `docs/11-operational-reality/` at commit `5737a9b`, plus two screenshots (copied into [`images/`](images/)). | **Documents report.** Written by implementing agents. Cloud state was not inspected. |
| ASFG state | `.asfg/project.json`, `sprint.json`, `lifecycle.json`, and `asfg status` on 2026-11-30. | Project "new", no active sprint, embedded ASFG 0.3.0-pilot.4. |

## History of the repository

The original LifeBuckets history is not here. This repository begins with "Initial corporate baseline from current LifeBuckets files" on 3 November 2026, then the ASFG installation, the team setup and the asdg-to-asfg rename.
The older documents describe a repository with its own `dev` branch and sprint branches. Those commits and branches are absent, so no claim tying evidence to code can be checked here.
