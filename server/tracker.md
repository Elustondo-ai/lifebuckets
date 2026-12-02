# Tracker module

[Source: tracker.py](tracker.py) does each signed-in user's tracker work once [app.py](app.md) has checked sign-in, the verified email and the limits. It checks ownership, reads the Daily and LifeBuckets tabs, writes one color cell, and opens and closes the day. Specifications: 08's pages 23, 25 and 26 in `docs/asfg/08-low-level-design/`.

```mermaid
flowchart LR
    app["app.py routes"] --> t["Tracker"]
    t --> store["Link store:<br/>FirestoreLinkStore or MemoryLinkStore"]
    t --> g["Google:<br/>GoogleSheets or SimulatedTracker"]
    g -->|"production"| gs["Drive and Sheets APIs,<br/>as the runtime identity"]
    g -->|"local and tests"| sim["In-memory spreadsheets,<br/>every call and write recorded"]
    store -->|"lifebuckets-links database"| fs[("Firestore")]
```

*Figure: Tracker reaches Google through one of two interchangeable clients and finds the caller's sheet only in the link store.*

## Public classes

| Name | Responsibility |
| --- | --- |
| `Tracker(google, store, share_with, today=utc_today)` | `load`, `link`, `set_color`, `open_day` and `close_day`, each taking the verified `uid` and `email`. Raises `TrackerError(code)`. |
| `TrackerError(code, rows=())` | One of page 23's codes; `body(share_with)` gives `(status, {"error", "code", "shareWith"})`. Page 27 changed two messages: `not_linked` ("No tracker is linked to this account yet.") and `link_refused` ("…shared as Editor with the address above.") leave the address to the link screen's step 1; `not_editor` keeps it, because it shows on the map. |
| `GoogleSheets(timeout=10)` | The production client: `google.auth.default` with the `spreadsheets` and `drive.metadata.readonly` scopes, `AuthorizedSession` in `asyncio.to_thread`, no retries or cache. Failures become `GoogleError(status, reason)`: only the error's reason code is kept, never the body. After 10 seconds the caller gets a `timed_out` error, but the thread stays in `inflight` until it ends. Each call sets `GOOGLE_STATUS`, a per-request context variable for the log line. |
| `SimulatedTracker()` | The same eight calls on in-memory spreadsheets: one per synthetic account (`sim-<name>-tracker-sheet`), plus unshared, shared-drive, no-LifeBuckets-tab, hidden-owner and non-sheet files. `report()` and `control(body)` back the test-only routes. Holds the canary token and never returns it. |
| `MemoryLinkStore`, `FirestoreLinkStore(project)` | `get`, `sheet_uid`, `link` and `unlink` on `links/{uid}` and `sheets/{sheetId}`. The Firestore store accepts only the `lifebuckets-links` database and writes both records in one transaction. |
| `RateLimiter(clock)` | In memory: 30 requests a minute per user, and at most 5 link attempts in 10 minutes. |

## What happens

- **Ownership** (`owns`): Drive `files.get`; a Sheets file with exactly one owner whose email equals the caller's, ignoring case. A hidden owner email falls back to `permissions.list` and an `owner` role; a 404 or a refusing 403 there fails the check, while a throttled 403 (`userRateLimitExceeded` and similar) answers 502 and keeps the link. On a later request, a failure or a Drive 404 deletes both link records and answers `link_ended`; other Drive errors answer `google_unavailable` and keep the link.
- **Reading** (`read`): one `batchGet` of `Daily!A1:M1000` and `LifeBuckets!A1:B1`, unformatted. A Google 400 is resolved by the tab titles into `setup_needed` or `tab_missing`. `parse_daily` checks the headers (A to F and I), the size cap, levels, parents and unique Item IDs; `color` maps 2 to -2 and blank, and anything else to `unknown`.
- **Writes**: under one per-sheet lock (`guarded`), released only once every Google call still running for that sheet has ended, so a timed-out write cannot overlap the next one. Each write follows a fresh read. A color goes to `Daily!E<row>` or `F<row>` as a number, with `RAW`. Opening writes the date to `LifeBuckets!B1`. Closing blanks `Daily!F2:F1000`, then clears B1. Any failure there answers `close_incomplete`. A timed-out write answers `unconfirmed`, saying the change may not have been saved; a refusing 403 answers `not_editor`; a throttled 403 or 429 answers `google_unavailable`.
- **Linking**: strict link pattern, ownership, the sheet record not held by another account, the tab titles and a full read. Only then does it add the LifeBuckets tab, if missing, and store the link.

## Example

```python
tracker = Tracker(SimulatedTracker(), MemoryLinkStore(), SIMULATED_SHARE_WITH)
await tracker.link("fresh", "fresh@example.test", "https://docs.google.com/spreadsheets/d/sim-fresh-tracker-sheet/edit")
data = await tracker.load("fresh", "fresh@example.test")   # {"openDay": None, "rows": [...], "readAt": "..."}
```

Tests: [test_tracker.md](tests/test_tracker.md). Only the hosted check can show that the runtime identity gets both scopes (05's condition 1).
