# Trusted offline copy

[Source: tracker-cache.ts](tracker-cache.ts) keeps, on a device marked trusted at sign-in, the last tracker answer per account and the queue of changes the tracker does not have yet, in `localStorage` (S006-AC08, S010-AC11). The map can then open offline with the time it was loaded, and a closed tab or a restart loses no change (UI model page 05). The answer includes the open day, its phase, revision and times, the check-in's answers and the reflections. A copy saved before the cycle, or with Sprint 009's check-in, no longer parses, so it is ignored until the next read replaces it.

```mermaid
flowchart LR
    c["client.ts: read or batch answer,<br/>trusted device"] --> s["saveTracker"] --> ls[("localStorage<br/>lifebuckets.tracker-cache.v1.&lt;uid&gt;")]
    q["queue.ts: every change,<br/>trusted device"] --> sq["saveQueue"] --> lq[("localStorage<br/>lifebuckets.queue.v1.&lt;uid&gt;")]
    ls & lq --> l["loadTracker, loadQueue:<br/>at sign-in and offline"] --> c2["client.ts: the view,<br/>with the queue laid over"]
    o["sign-out, untrusted sign-in, boot without trust"] --> x["clearTrackers"] --> ls & lq
```

*Figure: The copy is written after each answer and the queue after each change; both are read at sign-in and offline, and cleared at sign-out.*

| Function | Contract |
| --- | --- |
| `saveTracker(storage, uid, data, now)` | Stores `{savedAt, data}` under `CACHE_PREFIX + uid`. |
| `loadTracker(storage, uid)` | Returns `{savedAt, data}` only if it parses and passes `parseTracker`; otherwise null. |
| `saveQueue(storage, uid, queue)` | Stores `{entries, notSaved}` under `QUEUE_PREFIX + uid`, or removes the key when both are empty. |
| `loadQueue(storage, uid)` | Returns the queue only if `parseSaved` accepts every entry; otherwise null. |
| `clearTrackers(storage)` | Removes every key with either prefix, for every account, and nothing else. |

It holds tracker rows, check-in answers, reflections and queued text, which may be personal, and never a token. An untrusted device saves neither. The service worker does not cache `/api/`, so this copy is the only offline source. Tests: [tracker-cache.test.md](tracker-cache.test.md).
