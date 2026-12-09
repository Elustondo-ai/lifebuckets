# What the documents say versus what the code does

The product documents were written in September 2026, mostly before Sprints 002–005. The code has since moved past several of them.
None of the documents read here is marked as approved: they say "proposed" or "PROPOSED". So *Intended* below means "documented intention", not an accepted baseline.

```mermaid
flowchart LR
    subgraph intended["What the documents intend"]
        i1["Intent: no AI automation"]
        i2["Roadmap: no editing before<br/>decisions OD-01, OD-02, OD-05"]
        i3["LB-004 row order:<br/>code, circle, square, name"]
        i4["Architecture: pending writes<br/>await server acknowledgement"]
        i5["Data contract: currentFocus,<br/>updatedAt fields"]
        i6["Architecture: shadcn/ui,<br/>LifeBucketsScreen, CompactHeader"]
        i7["Long term: one instance<br/>until state is durable"]
    end
    subgraph actual["What the code does"]
        c1["GPT Assistant with dictation"]
        c2["Color editing, local only"]
        c3["circle, square, code, name"]
        c4["No server writes at all"]
        c5["Production rows lack both;<br/>client ignores them"]
        c6["Hand-written CSS;<br/>LifeMap, ColorPicker"]
        c7["Cloud Run max 1 instance"]
    end
    i1 -->|"overtaken by Sprints 004-005"| c1
    i2 -->|"bounded local step, Sprint 002"| c2
    i3 -->|"changed in Sprint 003"| c3
    i4 -->|"no write path exists"| c4
    i5 -->|"unused"| c5
    i6 -->|"different structure"| c6
    i7 -->|"matches"| c7
    classDef drift fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class i1,i2,i3,i4,i5,i6,c1,c2,c3,c4,c5,c6 drift
    class i7,c7 ok
```

*Figure: Amber pairs differ and green pairs match. Sources are intent (`docs/02-intent/intent.md`, commit `5737a9b`), roadmap (`docs/07-planning/roadmap.md`, commit `5737a9b`), requirements (`docs/08-low-level-design/requirements.md`, commit `5737a9b`), architecture (`docs/05-high-level-architecture/architecture.md`, commit `5737a9b`), the data contract (`docs/05-high-level-architecture/data-model.md`, commit `5737a9b`), the long-term architecture (`docs/05-high-level-architecture/long-term-architecture.md`, commit `5737a9b`) and the code in `app/`, `server/` and `scripts/`.*

## Reading the gaps

- **Scope moved; the scope documents did not.** The intent still excludes "AI automation", yet two sprints delivered a GPT Assistant, and the operations records report it deployed. Purpose needs to decide whether the Assistant is part of LifeBuckets' purpose, and on what terms.
- **Editing arrived as a local-only step.** At `5737a9b` it showed a pending count and never wrote to the server, which avoided the history and conflict decisions (OD-05) without settling them; the Sprint 004 review counted 18 unsent changes on one device. Sprint 006 then wrote each change to the user's tracker, with a conflict check, and old local changes are erased at sign-out without being sent.
- **Detailed requirements lag the screen.** LB-004 still gives the old row order. LB-011 (pending versus acknowledged) is only half meaningful while there are no writes.
- **The architecture describes a design that was never built.** The component names, shadcn/ui and the write-acknowledgement flow do not appear in code. The real structure is in [`app/`](../../../app).
- **What still matched at `5737a9b`:** owner-scoped reads, an explicit open day, offline through a persistent cache plus a service worker, server-only provider credentials and a single chat instance.

Repository hygiene issues (broken paths, stale records) are listed in [repository drift](10-repository-drift.md).
