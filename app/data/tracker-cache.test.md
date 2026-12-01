# Offline copy tests

[Source: tracker-cache.test.ts](tracker-cache.test.ts) uses an in-memory `Storage` stand-in, with no browser.

| Case | What it shows |
| --- | --- |
| Round trip | The saved copy comes back with its save time, and only for its own account. |
| Untrusted copies | Broken JSON, a missing or bad time, or invalid rows give null instead of a wrong map. |
| Clearing | Every account's copy goes, other keys stay, and the canary row name is gone. |

```mermaid
flowchart LR
    t["Test"] --> m["memory() Storage"] --> f["saveTracker, loadTracker, clearTrackers"]
```

*Figure: The functions run against a plain map, so the tests are fast and need no browser.*

Run with `npm run test:unit`. The real browser behavior, offline and after sign-out, is covered in [app.spec.md](../../e2e/app.spec.md).
