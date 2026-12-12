# Local store tests

[Source: local-store.test.ts](local-store.test.ts) runs the store on the in-memory backend, in Vitest's Node environment; the IndexedDB backend is the browser journeys' to check.

```mermaid
flowchart LR
    t["LocalStore"] --> m["memoryBackend(quota)"] --> e["expect: records, transactions"]
```

*Figure: The same store, on memory, with a quota to make writes fail.*

| Case | What it shows | Spec |
| --- | --- | --- |
| Starter | Seven categories, two buckets each, a valid tracker with no day open. | UI model 15 |
| Sheet rows | A tracker to rows and back: levels, names, colors, the cycle, reflections and outcomes; a starter's blank block reads as no day open. | T3 |
| Kept cells | The starter's header labels and other columns survive; only A to F and I come from the tracker; bad cells are refused; `seed` keeps them. | 09's answer 7 |
| Names | One database per uid and regId. | AC03 |
| Seed and save | The started date; the tracker and queue together. | UI model 15 |
| Close | A snapshot under a new ID and the reset in one transaction; StoreFull keeps nothing. | UI model 17 |
| Snapshots | Oldest first; marked uploaded and kept; a broken record reads as missing. | D6 |
| Destroy | Only this account's database goes. | UI model 19 |
| Presence | New, missing, behind and present from the membership's markers. | UI model 15 |
| Remembered regId, persistence | `{regId, state}` per uid; `persist` never throws. | UI model 15 |

Run with `npm run test:unit`.
