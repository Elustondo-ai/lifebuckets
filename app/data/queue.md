# Changes queue and sync loop

[Source: queue.ts](queue.ts) holds the changes the device has and the tracker does not: color marks on Status and Day cells, and reflection text. Each shows at once and goes to `POST /api/tracker/changes` in batches, so planning no longer hits the limit of 30 requests a minute. Specifications: UI model pages 05, 07 and 13, 05's page 21, GUI page 24, S010-AC27 and AC28. The module is pure: [client.ts](client.md) gives it the clock, the network and the saved copy.

```mermaid
stateDiagram-v2
    direction LR
    Saved --> Waiting: add
    Waiting --> Syncing: 2 s quiet, 5 s oldest, syncNow, leave, drain
    Syncing --> Saved: every change answered
    Syncing --> Waiting: taps meanwhile, retry or 429 wait
    Waiting --> Offline: online() false
    Offline --> Syncing: syncNow when back online
    Syncing --> Paused: 6th failure, 3rd 429, 2nd 401, 400, 422 or other refusal
    Paused --> Syncing: syncNow
```

*Figure: The states `status()` reports for the sync chip. Every state keeps the queue; only an answered change leaves it.*

## Functions and the loop

| Name | Contract |
| --- | --- |
| `Change`, `Entry` | `{itemId, field: 'status' \| 'day' \| 'reflection' \| 'outcome', from, to, openDay?, day?}`; an entry adds its queue time `at` and a sequence number `seq`. Colors are names; reflections are text up to 1,000 characters, `''` for none; an outcome is null or "not today", with `day`, the square shown. |
| `addChange` | Tap order (UI model page 20): a change merges only into the item's newest entry, when that entry is for the same field and day; otherwise it is a new entry. When `to` returns to `from` the entry goes, unless it is in flight. |
| `takeBatch`, `dueAt` | Up to 25 changes and 16,000 bytes of body, at least one, ending before a cell the batch already holds. Due 2 s after the last tap, within 5 s of the oldest entry, and at least 4 s after the last start. |
| `retryDelay` | 5, 10, 20, 40 and 80 s, each within 20%; null after the fifth retry, which pauses. |
| `settle` | Each result settles the entry it was sent from, by `seq`. Saved leaves the queue, or keeps a later tap with the saved value as its `from`. Refused leaves the queue as a `NotSaved` with the latest value chosen. An unanswered change goes again. |
| `overlayTracker`, `overlayRows`, `overlayReflections` | The tracker as read, with the queue laid over it in order: what the screens draw. A Day change clears the outcome; Not today turns the square white and keeps the square shown; clearing it writes Still to do's color. |
| `parseSaved` | A saved queue, or null if any entry fails its check. |
| `createSync(deps, saved)` | The loop: `add`, `syncNow`, `kick` (a phase event: send soon, never lift a pause or skip a wait), `leave`, `drain`, `status`, `entries`, `acknowledge`, `forget`, `clearRefusedMarks` and `stop`. |

## Behavior worth knowing

- **One batch in flight**, and at least 4 s between starts, so at most 15 a minute. `leave()` skips the 4 s wait, with `keepalive`, but not a batch in flight, a pause or a 429 wait.
- **Failures.** A network error, 502, 503 or 504 retries the same batch. A 429 waits 60 s, and `syncNow` waits with it, even after the third 429 has paused the queue. A 401 refreshes the token once and resends. Anything else pauses with the server's message. Paused never retries until `syncNow`.
- **Offline** (`online()` false): nothing is scheduled, and a waiting `drain` ends as `offline`. The client calls `syncNow` when the browser is back online.
- **`drain`** sends now and resolves `saved` once the queue is empty, or ends at the first failed batch, offline or on its time limit. A paused queue answers `paused` at once and stays paused. Close day, signing out and the assistant use it.
- **A saved queue** waits for `syncNow`; client.ts calls it after the first read.
- `save` runs after every change; on an untrusted device client.ts makes it a no-op, so the queue lives in memory.

Tests: [queue.test.md](queue.test.md).
