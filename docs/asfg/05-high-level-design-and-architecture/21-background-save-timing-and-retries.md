# Background saving: timing and retry defaults

08's v2.1 design (`gui-specs/v2`), made at Pablo's request, saves every tap at once on the phone and sends it to the tracker in background batches, with a chip for saved, waiting, syncing, offline or paused. 08 asked 05 for the timing, retry and conflict defaults. This page sets them as 05's architecture for v2.1.
**Status.** ASFG-05's architecture for v2.1. Proposed to 08 on 9 December 2026, and recorded on 10 December after Pablo chose "Queue on the device" (choice 3 on 08's [decisions page](../08-low-level-design/gui-specs/v2/06-decisions.md)). Code read at `d237d84`, and at `c272413`, `main` and `dev` for the rate limit. Sprint 010 built it on `dev` (`20df064`, `f7537f8`); `main` still runs release 1.
**Direction recorded.** Pablo chose that color marks queue on trusted devices and save in batches. That reverses two daily-cycle commitments for color marks: "nothing is queued" offline (DCY-OFFLINE) and "a screen changes only after the tracker's answer" (DCY-REQUEST-ONLY), as [page 19](19-daily-cycle-alignment-coverage.md) now records. An untrusted device keeps nothing on the phone, so its queue lives in memory only (UI model page 13). Cycle moves (open, next, back, close) stay immediate and online.

```mermaid
flowchart LR
    tap["Tap"] --> q[("Queue on the phone,<br/>one entry per cell")]
    q -->|"2 s quiet, up to 25,<br/>one batch in flight"| s["POST a batch:<br/>one request"]
    s --> l["Server, per-sheet lock:<br/>one read, check each cell,<br/>one write"]
    l -->|"per-change result<br/>and fresh rows"| q
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class q,s,l ours
```

*Figure: One batch replaces a write and a full read per tap. It costs one request, one Sheets read and one write.*

## Batches need one new route

Today a tap is two requests, `POST /api/tracker/status` then `GET /api/tracker` (`setColor` in `app/data/client.ts`). That is two Sheets reads and one write, and two of the 30 requests a minute a user may make (`RateLimiter`, `server/tracker.py`). The new route, `POST /api/tracker/changes`, takes up to 25 changes. Each names an Item ID, a field (Status, Day, or the item's reflection, [page 22](22-v2.1-check-in-and-reflections.md)), the value shown (`from`), the value chosen (`to`) and, for Day cells and reflections, the open day. It checks them under the sheet's lock after one read, writes the accepted ones in one atomic `spreadsheets.batchUpdate`, and answers with a result per change and the fresh rows. Taps on the same cell merge into one change, keeping the first value shown. Its body limit is 16 KB, against today's 4 KB, and the phone ends a batch early rather than pass it. `/status` stays for pages built before v2.1. UI Model's API page 07 specifies the fields and the answer; 05 keeps the name `/changes` rather than `/marks` because reflections travel too.

## Defaults

| Setting | Default |
| --- | --- |
| When to send | 2 s after the last tap, and no later than 5 s after the oldest waiting change |
| Batch size | Up to 25 changes and 16 KB; a longer queue goes in consecutive batches |
| Spacing | One batch in flight, and at least 4 s between batch starts, so at most 15 a minute, half the user limit |
| Send right away | Sync now; back online; app open, after the first read; asking the assistant (page 23); leaving the app (`pagehide` or hidden, `fetch` with `keepalive`); Close, which sends, waits for an empty queue, then closes |
| Network error, 502 or 503 | Retry the same batch after 5, 10, 20, 40 and 80 s, with 20% jitter. After the fifth failure, pause |
| 502 `unconfirmed` | Retry the same way. It is safe: a cell that already holds the chosen value counts as saved |
| 429 `rate_limited` | Wait 60 s (the server should send `Retry-After: 60`). After three in a row, pause |
| 401 | Refresh the ID token once and retry; then pause with "Sign in again" |
| 400 or 422 | Pause and show the server's message, with no retry |

**After a pause** nothing retries by itself. Sync now, reopening the app or coming back online resumes. The queue stays on the phone and is never dropped silently. Signing out with unsent changes asks first, because sign-out clears the phone's copy.

## Conflicts

Today's check stays, per change: the server writes only if the cell still holds the value the phone showed. If the cell already holds the chosen value, the change counts as saved, which makes retries harmless. Otherwise the change is refused: the tracker's value wins, the chip says how many changes were not applied, and nothing merges. A refused reflection's text stays on the phone, marked Not saved, until the user keeps or discards it. A Day change also carries the open day, so it is refused once the day has closed elsewhere. Close checks `still_open` only after the queue is empty.

## Which limit Pablo hit

The code at `c272413` (production), `main` and `dev` answers "Too many requests. Wait a minute and try again." only from LifeBuckets' own limit, before any Google call (`server/app.py`). Google throttling, a Sheets 429 or a Drive 403 with a rate reason, answers 502 `google_unavailable`, "Google Sheets is unavailable right now". In Cloud Run's logs, `tracker op=… code=rate_limited google=-` is ours, and `code=google_unavailable google=429` or `google=403` is Google's. **Verified:** 11 read dev's logs for 9 December, as 08 relays. It found exactly two `code=rate_limited google=-` lines, at 14:57:42 and 14:57:43, after 15 reads and 15 color writes in the 62 seconds before, all answered 200. Google refused nothing that day. Batching also eases Google's limit: the runtime identity's 60 reads and 60 writes a minute are shared by every user of an environment.
