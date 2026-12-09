# Trusted offline copy

[Source: tracker-cache.ts](tracker-cache.ts) keeps the last tracker answer per account in `localStorage`, on a device marked trusted at sign-in, so the map can open offline, read-only, with the time it was loaded (S006-AC08). The answer includes the daily cycle: the open day, its phase, revision and times, and the check-in's answers (S009-AC11). A copy saved before the cycle no longer parses, so it is ignored until the next successful read replaces it.

```mermaid
flowchart LR
    c["client.ts: successful read,<br/>trusted device"] --> s["saveTracker"] --> ls[("localStorage<br/>lifebuckets.tracker-cache.v1.&lt;uid&gt;")]
    ls --> l["loadTracker:<br/>offline only"] --> c2["client.ts: read-only view"]
    o["sign-out, untrusted sign-in, boot without trust"] --> x["clearTrackers"] --> ls
```

*Figure: Written after each successful read, read only when the server cannot be reached, cleared at sign-out.*

| Function | Contract |
| --- | --- |
| `saveTracker(storage, uid, data, now)` | Stores `{savedAt, data}` under `CACHE_PREFIX + uid`. |
| `loadTracker(storage, uid)` | Returns `{savedAt, data}` only if it parses and passes `parseTracker`; otherwise null. |
| `clearTrackers(storage)` | Removes every key with the prefix, for every account, and nothing else. |

It holds tracker rows and check-in answers, which may include personal text, and never a token. The service worker does not cache `/api/`, so this copy is the only offline source. Tests: [tracker-cache.test.md](tracker-cache.test.md).
