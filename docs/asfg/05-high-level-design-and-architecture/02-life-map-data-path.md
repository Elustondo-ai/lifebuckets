# The life map data path

**Superseded.** Since Sprint 006 (release 1, 2 December 2026) the map reads each user's tracker sheet through the server, as the [tracker sheet design](17-sprint-006-tracker-sheet-design.md) describes. This page records the earlier Firestore path at commit `5737a9b`.

Everything the life map shows comes straight from Cloud Firestore into the owner's browser. No LifeBuckets server sits in between.
This page explains how the browser reads that data, holds it for offline use, layers local color edits on top and clears it all at sign-out.

```mermaid
flowchart TB
    fs[("Firestore<br/>users/uid and luckets where ownerId = uid")]
    cache[("IndexedDB cache<br/>trusted devices only")]
    client["client.ts<br/>session and data store"]
    model["model.ts<br/>validate, sort, group"]
    overlay["local-colors.ts<br/>overlay unsent edits"]
    pending[("localStorage<br/>unsent color edits")]
    ui["LifeMap and ColorPicker"]
    fs -->|"live snapshots, reads only"| client
    cache <-->|"offline copy"| client
    client --> model
    model -->|"server view"| overlay
    pending --> overlay
    overlay -->|"view the owner sees"| ui
    ui -->|"setLocalColor"| client
    client -->|"save edit"| pending
    classDef local fill:#fef3c7,stroke:#b45309,color:#1f2937
    class cache,pending local
```

*Figure: Arrows show data flow in the built code. Amber stores live on the device. Nothing flows back to Firestore: there is no write path.*

## Who is responsible for what

| Part | Responsibility | Works with |
| --- | --- | --- |
| [`client.ts`](../../../app/data/client.ts) | Owns the Firebase app, sign-in, the trusted-device choice, live reads and sign-out cleanup. Publishes one state object that both pages read through React's `useSyncExternalStore`. | Firebase Auth, Firestore, `model.ts`, `local-colors.ts` |
| [`model.ts`](../../../app/data/model.ts) | Rejects rows owned by someone else or with a broken hierarchy, sorts them and groups luckets under categories. Shows an action only when its day equals the open day. | `client.ts` |
| [`local-colors.ts`](../../../app/data/local-colors.ts) | Keeps a versioned, owner-scoped list of unsent edits and overlays it on the server view. Never sends anything. | `client.ts`, browser storage |
| [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), [`ColorPicker.tsx`](../../../app/features/life-map/ColorPicker.tsx) | Draw categories, the mark matrix, rows and the palette; report a chosen color. | `client.ts` |
| [`OfflineShell.tsx`](../../../app/shell/OfflineShell.tsx) and `sw.js` | Register the service worker that a build step generates; it caches the app shell and never touches `/api/`. | Browser cache |
| [`firestore.rules`](../../../firestore.rules) | Lets a signed-in user read their own profile and rows; denies all writes. | Firebase Auth |

## Behavior worth knowing

- **Trusted devices** keep sign-in and a multi-tab Firestore cache in IndexedDB. Otherwise both live in memory and vanish with the tab.
- **Offline**, cached data is shown and labelled as cached. An empty cache never counts as "no rows": after 2.5 seconds the page says the data is unavailable offline.
- **Several tabs** stay consistent: Web Locks serialize sign-in, edits and cleanup, and a cleanup marker plus a session epoch in `localStorage` invalidate other tabs.
- **Sign-out** warns about unsent edits, then clears the IndexedDB cache, the unsent edits and the device flags.
- **Data shape**: one `users/{uid}` profile holds the explicit open day; each `luckets` document is one spreadsheet-style row carrying `ownerId`. The field contract is detailed design, in Stage 08's [data contract](../08-low-level-design/05-data-contract.md).

## What changed from the proposal

The first-screen architecture (`docs/05-high-level-architecture/architecture.md` at commit `5737a9b`) planned browser writes that stay "pending" until the server acknowledges them. Code shows no writes at all: "pending" now means "not sent".
That sidesteps, but does not settle, the history and conflict question (OD-05 in `docs/07-planning/open-decisions.md` at commit `5737a9b`). Edits already saved on the owner's devices have no route to the server.
