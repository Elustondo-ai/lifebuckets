# Offline copy tests

[Source: tracker-cache.test.ts](tracker-cache.test.ts) uses an in-memory `Storage` stand-in, with no browser.

| Case | What it shows |
| --- | --- |
| Round trip | The saved copy comes back with its save time, its cycle, the four measures and the reflections, and only for its own account. |
| Older copy | A copy saved without reflections or outcomes reads as having none. |
| Untrusted copies | Broken JSON, a missing or bad time, invalid rows, a copy saved before the cycle or with Sprint 009's check-in, or a bad phase give null instead of a wrong map. |
| Queue | The queue comes back per account; an empty one removes its key; a broken or unknown one gives null. |
| Clearing | Every account's copy and queue go, other keys stay, and the canary row, note, reflection and queued text are gone. |

```mermaid
flowchart LR
    t["Test"] --> m["memory() Storage"] --> f["saveTracker, loadTracker,<br/>saveQueue, loadQueue, clearTrackers"]
```

*Figure: The functions run against a plain map, so the tests are fast and need no browser.*

Run with `npm run test:unit`. The real browser behavior, offline and after sign-out, is covered in [app.spec.md](../../e2e/app.spec.md).
