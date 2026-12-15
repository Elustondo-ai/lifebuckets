# Tracker module

[Source: tracker.py](tracker.py) does each signed-in user's tracker work once [app.py](app.md) has checked sign-in, the verified email and the limits. It checks ownership, reads the Daily tab and the LifeBuckets tab, writes one color cell or a batch of queued changes, and moves the daily cycle, including Close day's History. For a SPRINT-012 member it reaches the member's own tracker under the member's grant, keeps outcomes, and closes into a [verified copy](day_copy.md) instead of History rows. Specifications: 08's pages 23, 25 and 26, and the daily cycle's UI model pages 02 to 04 and 07 in `docs/asfg/08-low-level-design/`, with 05's pages 20 to 22 for History, the batch route and v2.1's check-in and reflections.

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

`GoogleError`, `GOOGLE_STATUS`, `RATE_LIMIT_REASONS` and `error_reason` now come from [the integration package](gwi/README.md), shared with a member's own Google calls, so one error type and one log status serve both.

## Public classes

| Name | Responsibility |
| --- | --- |
| `Tracker(google, store, share_with, today=utc_today, now=now_iso)` | `load`, `link`, `set_color`, `changes` and `cycle`, each taking the verified `uid` and `email`; the ask route also calls `linked_sheet` and `read`. `today` and `now` are the server's UTC date and time, replaceable in tests. `grids` keeps each sheet's tab IDs and grid sizes in memory for the batch route. Raises `TrackerError(code)`. |
| `TrackerError(code, rows=(), **extra)` | One of page 23's codes, plus the cycle's `already_closed`, `day_has_marks`, `still_open`, `reload_needed`, `bad_cycle` and `history_layout`, and SPRINT-012's `grant_ended` (403, with `reason`), `outside_root` (403), `operation_not_allowed` (403), `folder_needed` (409), `close_in_progress` (409), `changed_during_close` (409), `copy_failed` (502, with `kept: [{id, name}]`) and `tracker_too_new` (422). `body(share_with)` gives `(status, {"error", "code", "shareWith", ...extra})`. |
| `Cycle`, `parse_lifebuckets(values)` | `LifeBuckets!A1:D1012` as read: the open day, phase, revision and `raw` B1 to B13, in v2.1's rows; `reflections` and `reflection_rows` by Item ID from row 14, the first row winning, and `used_rows`; `outcomes`, each item whose C reads "Not today", with the value in D. A Sprint 009 tab reads its note into B12's place and its energy and moods into `carried`. An old A1:B1 tab reads as no day open, revision 0, with its day kept in `legacy_day`. `public()` is the `cycle` answer; `kept_reflections()` the open day's reflections that hold text; `kept_outcomes()` the open day's outcomes as `{itemId: {outcome: "not today", previous}}`. |
| `GoogleSheets(timeout=10)` | The production client: `google.auth.default` with the `spreadsheets` and `drive.metadata.readonly` scopes, in `asyncio.to_thread`, no retries or cache. Calls: `file_meta`, `owner_permissions`, `tab_titles`, `read_ranges`, `write_cell`, `write_range` (RAW), `sheet_grid` (tab IDs and sizes, no cells), `batch_update` and `add_lifebuckets_tab`. Failures keep only the HTTP status and reason; after 10 seconds the caller gets `timed_out`, and the thread stays in `inflight`. |
| `SimulatedTracker()` | The same calls on in-memory spreadsheets, one per synthetic account plus the special files. `batch_update` applies all requests to a copy or none, and rejects any outside a tab's grid. `control` sets tabs and grid sizes, or a failure: `unavailable`, `write_late`, `batch_rejected` or `batch_late`. Never returns its canary token. |
| `MemoryLinkStore`, `FirestoreLinkStore(project)` | `links/{uid}` and `sheets/{sheetId}`; Firestore uses only the `lifebuckets-links` database and one transaction. |
| `RateLimiter(clock)` | In memory: 30 requests a minute per user, and at most 5 link attempts in 10 minutes. |

## What happens

- **Whose tracker** (`resolve`, SPRINT-012): with no membership, or for a member `linked_no_folder`, the link store's sheet and the runtime identity, as before. A `local` member answers `not_linked`. A `linked` member's recorded tracker is reached through [MemberSheets](gwi/sheets.md) under the member's own grant, inside the root (or the recorded tracker by ID when `trackerOutside`); a disconnected member answers `grant_ended` with reason `disconnected`. The client is kept per request in a context variable, and every Sheets call goes through `self.g`. A member's tracker is checked against `SCHEMA_VERSION` (2) at most every 10 minutes: newer answers `tracker_too_new`, and a tracker with none gets 2.

- **Ownership** (`owns`): Drive `files.get`, one owner whose email equals the caller's, ignoring case, with the `permissions.list` fallback; a failure later deletes the link and answers `link_ended`.
- **Reading** (`read`): one `batchGet` of `Daily!A1:M1000` and `LifeBuckets!A1:D1012`, unformatted. `parse_daily` checks Daily as before. A2 to A13 must hold v2.1's thirteen labels, Sprint 009's (A8 Energy, A9 Moods, A10 Note, with A11 to A13 blank), only the seven cycle labels, or nothing at all (the old tab); anything else answers `layout_changed`. B2 reads trimmed and without case, and blank as `plan`; B3 reads blank as 0. Either unreadable answers `bad_cycle`. Times show as unknown when unreadable. B8 to B11 read as a whole number from 0 to 10, or as not set; B12 reads as stored, even past 280 characters. A read never writes. `GET /api/tracker` answers with `answer_body`: `openDay`, `cycle`, `reflections` (the open day's, by Item ID), `outcomes` (the open day's Not today items, with the color each replaced), `rows` and `readAt`.
- **Moves** (`cycle`): under the sheet's lock, a fresh read; the shown day, phase and revision must match (`changed`); the event must fit the stored phase (`invalid_request`); then its guard. Open takes 1 day before to 2 days after the UTC date (`invalid_date`) and nothing on or before Last closed day (`already_closed`). Feel's `next` writes the four sliders and the note to B8 to B12; a note over 280 characters passes only when it equals the stored B12. Cancel needs every Day cell white and no reflection or outcome kept (`day_has_marks`). Close needs no red or yellow Day cell (`still_open`). Each move adds 1 to the revision and writes the whole block `LifeBuckets!A1:B13`, labels included, in one `values.update`. On a Sprint 009 tab the first move writes the v2.1 labels, blanks B8 to B11 and puts the old answers before the note, such as "Energy 3 of 5 · Calm · …".
- **Batches** (`changes`): under the sheet's lock, one fresh read, then for each change `/status`'s check: the cell must hold `from` (saved without a write if it already holds `to`), and a Day color or a reflection must name the open day. A reflection takes its Item ID's row, or the first row from 14 whose A is blank. An `outcome` change also names the square shown (`day`): Not today writes Day 0, C "Not today" and D the number it replaced; clearing it writes Day red or yellow if D held one, else yellow, and blanks C and D. Any other Day change clears C and D in the same write. Each item's row is written whole, A to D, and freed only when B, C and D are all blank. Changes run in queue order, so Done, Not today and Done on one item are three changes. Refused changes carry `changed`. The accepted ones go in one `batchUpdate` of `updateCells`, after an `appendDimension` when a reflection needs a row past a short tab's grid, and another when the grid is narrower than column D. Neither the phase nor the revision is checked or changed. The tab IDs come from `grids`, read once with `sheet_grid` and again after Google refuses a batch, so a later batch costs one Sheets read and one write. The answer is a result per change plus GET's body as read and written, so no second read follows.
- **A member's close** (SPRINT-012): a `linked` member's Close day, and the first open on an old tab still holding a day, go through [DayCopy](day_copy.md): copy, verify, recheck, then `_end_day` with `history=False`, which appends no History row; the answer adds `copy: {id, name}`. A member `linked_no_folder` answers `folder_needed` and nothing changes.
- **Close day** (`_end_day`): reads the tab sizes and History's rows 1 and 2, then one `batchUpdate` creates History or fixes its header to 20 columns, appends one row per Daily item with its reflection in Note, a row for each reflection whose Item ID has left Daily, and a `Check-in` row with the five answers; it blanks `Daily!F2:F1000` and `LifeBuckets!A14:D1012` (as far as the grid's columns go), and writes the block. Fourteen headings are checked; other headings above data, such as Sprint 009's 18 columns, answer `history_layout`. A rejected batch answers `close_incomplete`; a timeout, `unconfirmed`.
- **The switchover**: the first open on an old tab still naming a day ends that day the same way, with no checks and no `Check-in` row.
- **Linking** checks the link, ownership, the sheet record, the tab titles and a full read, then adds a LifeBuckets tab with the thirteen labels and revision 0 if missing, and stores the link.

## Example

```python
tracker = Tracker(SimulatedTracker(), MemoryLinkStore(), SIMULATED_SHARE_WITH)
await tracker.link("fresh", "fresh@example.test", "https://docs.google.com/spreadsheets/d/sim-fresh-tracker-sheet/edit")
data = await tracker.load("fresh", "fresh@example.test")   # {"openDay": None, "cycle": {"phase": "new-day", ...}, ...}
shown = {"openDay": None, "phase": "new-day", "revision": 0}
await tracker.cycle("fresh", "fresh@example.test", "open", shown, "2026-12-01")   # Feel, revision 1
await tracker.changes("fresh", "fresh@example.test", [
    {"itemId": "A2", "field": "day", "from": "white", "to": "yellow", "openDay": "2026-12-01"},
    {"itemId": "A2", "field": "reflection", "from": "", "to": "Walked at noon", "openDay": "2026-12-01"}])
# {"results": [{"itemId": "A2", "field": "day", "outcome": "saved", "code": None}, ...], "openDay": ..., "rows": ...}
```

Tests: [test_tracker.md](tests/test_tracker.md). Only the hosted check can show that the runtime identity gets both scopes (05's condition 1), that a close lands as one edit (06's checks), and that Google accepts the `LifeBuckets!A1:D1012` read on a tab of fewer than 1,012 rows or 4 columns; the simulation cannot.

**SPRINT-013's routing.** A linked member's `MemberDrive` gets the component's `account` in the constrained flow, so the tracker LifeBuckets made is read and written on the member's grant and an adopted one, until its migration, as the integration account (05's page 41).
