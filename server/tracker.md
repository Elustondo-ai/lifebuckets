# Tracker module

[Source: tracker.py](tracker.py) does each signed-in user's tracker work once [app.py](app.md) has checked sign-in, the verified email and the limits. It checks ownership, reads the Daily tab and the LifeBuckets block, writes one color cell, and moves the daily cycle, including Close day's History. Specifications: 08's pages 23, 25 and 26, and the daily cycle's UI model pages 02 to 04 and 07 in `docs/asfg/08-low-level-design/`, with 05's page 20 for History.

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
| `Tracker(google, store, share_with, today=utc_today, now=now_iso)` | `load`, `link`, `set_color` and `cycle`, each taking the verified `uid` and `email`. `today` and `now` are the server's UTC date and time, replaceable in tests. Raises `TrackerError(code)`. |
| `TrackerError(code, rows=())` | One of page 23's codes, plus the cycle's `already_closed`, `day_has_marks`, `still_open`, `reload_needed`, `bad_cycle` and `history_layout`. `body(share_with)` gives `(status, {"error", "code", "shareWith"})`. |
| `Cycle`, `parse_lifebuckets(values)` | `LifeBuckets!A1:B10` as read: the open day, phase, revision and `raw` B1 to B10. An old A1:B1 tab reads as no day open, revision 0, with its day kept in `legacy_day`. `public()` is the `cycle` answer. |
| `GoogleSheets(timeout=10)` | The production client: `google.auth.default` with the `spreadsheets` and `drive.metadata.readonly` scopes, in `asyncio.to_thread`, no retries or cache. Calls: `file_meta`, `owner_permissions`, `tab_titles`, `read_ranges`, `write_cell`, `write_range` (RAW), `sheet_grid` (tab IDs and sizes, no cells), `batch_update` and `add_lifebuckets_tab`. Failures keep only the HTTP status and reason; after 10 seconds the caller gets `timed_out`, and the thread stays in `inflight`. |
| `SimulatedTracker()` | The same calls on in-memory spreadsheets, one per synthetic account plus the special files. `batch_update` applies all requests to a copy or none, and rejects any outside a tab's grid. `control` sets tabs and grid sizes, or a failure: `unavailable`, `write_late`, `batch_rejected` or `batch_late`. Never returns its canary token. |
| `MemoryLinkStore`, `FirestoreLinkStore(project)` | `links/{uid}` and `sheets/{sheetId}`; Firestore uses only the `lifebuckets-links` database and one transaction. |
| `RateLimiter(clock)` | In memory: 30 requests a minute per user, and at most 5 link attempts in 10 minutes. |

## What happens

- **Ownership** (`owns`): Drive `files.get`, one owner whose email equals the caller's, ignoring case, with the `permissions.list` fallback; a failure later deletes the link and answers `link_ended`.
- **Reading** (`read`): one `batchGet` of `Daily!A1:M1000` and `LifeBuckets!A1:B10`, unformatted. `parse_daily` checks Daily as before. A2 to A10 must hold the ten labels, all be blank (the old tab), or leave only A8 to A10 blank. B2 reads trimmed and without case, and blank as `plan`; B3 reads blank as 0. Either unreadable answers `bad_cycle`. Times and check-in answers that can't be read show as unknown.
- **Moves** (`cycle`): under the sheet's lock, a fresh read; the shown day, phase and revision must match (`changed`); the event must fit the stored phase (`invalid_request`); then its guard. Open takes 1 day before to 2 days after the UTC date (`invalid_date`) and nothing on or before Last closed day (`already_closed`). Cancel needs every Day cell white (`day_has_marks`). Close needs no red or yellow Day cell (`still_open`). Each move adds 1 to the revision and writes the whole block, labels included, in one `values.update`.
- **Close day** (`_end_day`): reads the tab sizes and History's rows 1 and 2, then one `batchUpdate` creates History or fixes its header, appends one row per Daily item and a `Check-in` row, blanks `Daily!F2:F1000` and writes the block. Other headings above data answer `history_layout`. A rejected batch answers `close_incomplete`; a timeout, `unconfirmed`.
- **The switchover**: the first open on an old tab still naming a day ends that day the same way, with no checks and no `Check-in` row.
- **Linking** checks the link, ownership, the sheet record, the tab titles and a full read, then adds a LifeBuckets tab with the ten labels and revision 0 if missing, and stores the link.

## Example

```python
tracker = Tracker(SimulatedTracker(), MemoryLinkStore(), SIMULATED_SHARE_WITH)
await tracker.link("fresh", "fresh@example.test", "https://docs.google.com/spreadsheets/d/sim-fresh-tracker-sheet/edit")
data = await tracker.load("fresh", "fresh@example.test")   # {"openDay": None, "cycle": {"phase": "new-day", ...}, ...}
shown = {"openDay": None, "phase": "new-day", "revision": 0}
await tracker.cycle("fresh", "fresh@example.test", "open", shown, "2026-12-01")   # Feel, revision 1
```

Tests: [test_tracker.md](tests/test_tracker.md). Only the hosted check can show that the runtime identity gets both scopes (05's condition 1), and that a close lands as one edit (06's checks).
