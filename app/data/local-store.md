# The local store

[Source: local-store.ts](local-store.ts) keeps a local member's work in the browser, "Always keep" (UI model page 15, 05's page 25). It uses one IndexedDB database per uid and regId (`lifebuckets-local.v1.<uid>.<regId>`), holding the tracker, its queue and the closed days' snapshots. Sign-out keeps it, and two accounts never open each other's.

```mermaid
flowchart LR
    st["starterTracker()"] -- "first start" --> s[("IndexedDB, per uid and regId:<br/>tracker · queue · meta · cells · snapshot:&lt;id&gt;")]
    c["a change or phase event"] -- "save" --> s
    x["a local close"] -- "close: snapshot + reset,<br/>one transaction" --> s
    s -- "snapshots, markUploaded" --> d["Drive upload (drive.ts)"]
    s -- "destroy" --> k["Close account, local only"]
```

*Figure: Every write is one transaction; a quota error keeps nothing and throws StoreFull.*

| Name | Contract |
| --- | --- |
| `LocalBackend` | `read`, `readAll(prefix)`, `write(puts, deletes)` as one transaction, `destroy`. `indexedDbBackend(uid, regId)` for the app, `memoryBackend(quota)` for tests. |
| `LocalStore` | `tracker`, `queue`, `meta`, `snapshots` (oldest first), `seed`, `save`, `close`, `markUploaded`, `destroy`. Reads check what they load, so a broken record reads as missing. |
| `StoreFull` | A write the browser refused for lack of space; nothing of it was kept. |
| `localPresence(markers, hasTracker, count)` | `missing` or `behind` when the membership says this browser should hold more; the page then explains only. |
| `starterTracker()` | Seven categories with two buckets each, no day open: the fallback when the server's starter (`GET /api/registration/starter`) can't be had. |
| `trackerToSheets(t, base?)`, `sheetsToTracker`, `parseCells` | The tracker as T3's `{daily, lifebuckets}` rows and back. `base`, the starter's cells kept at `seed` (`cells()`), gives the header's labels and each item's other columns; only A to F and I come from the tracker. Daily's header and 13 cells per item, colors as numbers (an unknown value travels blank); LifeBuckets rows 1 to 13 with their labels, then reflections and outcomes ("Not today" and the color before). |
| `rememberRegId`, `recalledRegId`, `forgetRegId` | `{regId, state}` per uid in `localStorage`, so the page can open offline. |
| `askPersistence()` | `navigator.storage.persist()` at the first start; a refusal changes nothing. |

Snapshot IDs are never reused (`crypto.randomUUID`). An uploaded snapshot stays in the browser ("Keep in browser too"). Tests: [local-store.test.md](local-store.test.md).
