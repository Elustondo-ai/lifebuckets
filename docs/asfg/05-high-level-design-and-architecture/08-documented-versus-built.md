# What the architecture documents said versus what was built

The September architecture documents were proposals written before most of the code. This page checks each architectural claim against the code at `5737a9b`, so readers know which old statements still hold.
It covers three files in `docs/05-high-level-architecture/` at commit `5737a9b`: `architecture.md` (first-screen architecture), `long-term-architecture.md` and `data-model.md` (data contract proposal). Product-level gaps are in [Context's documents versus code](../01-context-and-domain-analysis/09-documents-versus-code.md).

```mermaid
flowchart TB
    subgraph differs["No longer true"]
        d1["shadcn/ui: not used"]
        d2["Browser writes, pending until<br/>acknowledged: no writes exist"]
        d3["Target project unverified:<br/>now guarded production"]
    end
    subgraph partly["Partly true"]
        p1["Tailwind imported,<br/>but styles are hand-written"]
        p2["Some proposed modules exist<br/>inside LifeMap.tsx"]
        p3["A data module exists,<br/>as a store rather than a hook"]
        p4["Proposed fields currentFocus,<br/>updatedAt, schemaVersion unused"]
    end
    subgraph holds["Still holds"]
        h1["React, TypeScript, React Router<br/>with Vite, client rendering"]
        h2["Firebase Auth, Firestore, Hosting"]
        h3["Browser reads under<br/>owner-scoped rules"]
        h4["Persistent cache on trusted devices;<br/>separate service-worker shell"]
        h5["Python server, Secret Manager,<br/>one instance until state is durable"]
        h6["users and luckets collections,<br/>one document per row"]
    end
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef some fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef no fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class h1,h2,h3,h4,h5,h6 ok
    class p1,p2,p3,p4 some
    class d1,d2,d3 no
```

*Figure: Each claim from the three documents, sorted by how well the code still matches it. Checked by reading the code; nothing was run.*

## The partial matches, explained

- **Styling.** [`base.css`](../../../app/shell/base.css) imports Tailwind, but no component uses its utility classes; the look comes from named classes in `map.css` and `assistant.css`.
- **Modules.** `LucketRow` and `StatusIndicator` exist as functions inside [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), and the compact header is markup there. `LifeBucketsScreen` and `CategoryGroup` were never created; the `home.tsx` route and `LifeMap` play those parts. `ColorPicker` was added for editing.
- **Data access.** Instead of a focused hook, [`client.ts`](../../../app/data/client.ts) is a module-level store that both pages read, with [`model.ts`](../../../app/data/model.ts) doing validation and grouping.
- **Fields.** The client neither reads nor needs `currentFocus`, `updatedAt` or `schemaVersion`. Context reports production rows lack the first two. The field contract is in Stage 08's [data contract](../08-low-level-design/05-data-contract.md).

## The departures, explained

- **No writes.** The first-screen design planned normal browser writes under owner rules, shown as pending until the server acknowledged them. The rules deny every client write, and edits stay on the device. See the [life map data path](02-life-map-data-path.md).
- **Production.** The documents named `lifebuckets-bd43d` as an unverified target. The code now accepts that project only for hosted builds, and the operations records report it live.
- **The Assistant.** The first-screen design had no chat at all. The long-term proposal foresaw it, and Sprints 004–005 built it.

Treat the three source documents as history. Where this folder and they disagree, this folder reflects the code.
