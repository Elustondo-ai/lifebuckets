# Sprint 006 tracker: reading and writing

This page is for 09 Build and Test. It says how the server reads a user's linked tracker, writes one cell, and opens and closes the day. It also proposes the tracker mapping that OD-11 asks for. The routes are on [page 23](23-sprint-006-tracker-specs.md), linking on [page 26](26-sprint-006-tracker-linking-and-ownership.md) and the browser on [page 24](24-sprint-006-tracker-browser-and-tasks.md).

| Tab | Cell or column | The server reads it as | The server writes it |
| --- | --- | --- | --- |
| Daily | A Item ID | The row's key, unique in the tab | Never |
| Daily | B Category, C Bucket, D Sub-bucket | The row's level and parents | Never |
| Daily | E Status | The circle's color | One cell, when the user picks a color |
| Daily | F Action Status - Day | The square's color for the open day | One cell, when the user picks a color; blanked from row 2 down at Close day |
| Daily | I Current Focus | Read-only text | Never |
| LifeBuckets | A1, "Open day" | A heading check | Once, when linking creates the tab |
| LifeBuckets | B1 | The open day; blank means none | On open; cleared on close |

*Table: The only cells the server touches. Description, Friction, Effort Points, Main Link and the Week and Month columns are never read out.*

## Reading

- Every request first passes page 26's ownership check. Then one `values:batchGet` reads `Daily!A1:M1000` and `LifeBuckets!A1:B1` with `valueRenderOption=UNFORMATTED_VALUE`.
- If Google answers 400, one `spreadsheets.get` for the tab titles shows which tab is missing. A missing Daily tab answers `setup_needed`. A missing LifeBuckets tab answers `tab_missing`, because only linking creates that tab, and pasting the link again restores it.
- After trimming, Daily's header cells A to F and I must read Item ID, Category, Bucket, Sub-bucket, Status, Action Status - Day and Current Focus, and LifeBuckets A1 must read Open day; otherwise the server answers `layout_changed`. B1 must be blank, text in `YYYY-MM-DD` form, or a date cell; otherwise it answers `bad_open_day`.
- A later Daily row is skipped if A to D are all blank. Otherwise it is invalid without an Item ID or Category. A row with no Bucket is a category, one with no Sub-bucket is a bucket, and any other row is a sub-bucket. A row's parent must exist, and each Item ID may appear once. A row's name is the label at its own level, and rows keep their sheet order.
- A value in row 1000, or a returned cell over 1,000 characters, answers `too_large`.

## Colors (OD-01)

| Cell | 2 | 1 | 0 | -1 | -2 | Blank | Anything else |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Map | blue | green | white | yellow | red | white | unknown, read-only |

A value may be a number or trimmed text; TRUE, FALSE and 0.5 are unknown. Picking white writes 0, and a blank cell stays blank until a color is picked. `TRACKER_COLORS` in `server/tracker.py` holds this table, and the five colors in `app/data/model.ts` already match it.

## Writing

Every write goes to the caller's own linked sheet only, under an `asyncio.Lock` for that sheet, and starts with a fresh read. Any 422 from that read, a changed header included, writes nothing. If Sheets answers a write with 403, the server answers `not_editor`. A failed write is never retried.
1. **A color.** Find the row by Item ID, even if it has moved, and compare its cell's color with `expected`, and for F the open day too. A missing row or any difference answers 409. Otherwise PUT `values/Daily!E<row>` (or F) with `valueInputOption=RAW`. If Google's answer does not report exactly that cell updated, answer 502.
2. **Opening the day.** PUT the date to `values/LifeBuckets!B1` with `valueInputOption=RAW`. Nothing else changes.

## Closing the day

This is the widest write, so 05 guards it. After the fresh read, B1 must hold the day the map showed, or the server answers 409.
1. One `values:batchClear` request blanks the values of `Daily!F2:F1000`, from the row below the header down to the size cap. No other column is named.
2. Only if that request succeeds does `values/LifeBuckets!B1:clear` clear the open day.
3. If either request fails, the server answers 502 `close_incomplete`, so the day stays open. Some F cells may already be blank. Closing again is safe, because blanking a blank cell changes nothing.

The old F values are not saved; the History snapshot is deferred.

## Google calls, settings and the simulated tracker

- **Google calls.** They use `google.auth.default` with the `spreadsheets` and `drive.metadata.readonly` scopes and an `AuthorizedSession` run in `asyncio.to_thread`. They have no retries and no cache. Only the hosted check can show that the runtime identity gets these scopes (05's condition 1).
- **Limits.** Rate limits and locks live in memory, which is safe because Cloud Run stays at one instance. All users share the identity's Sheets quota of 60 reads and 60 writes a minute (05).
- **Settings.** `LIFEBUCKETS_TRACKER` is `google` or `simulated`, and outside production it defaults to `simulated`. `LIFEBUCKETS_TRACKER_SHARE_WITH` is the address the link screen shows, which deploy sets to the runtime identity's. There is no sheet ID setting, and the date check uses a clock that tests can replace.
- **The simulated tracker.** `SimulatedTracker` replaces only the Sheets and Drive calls, so the same code runs. It holds one spreadsheet owned by each synthetic account, plus one each that is unshared, in a shared drive, without a LifeBuckets tab, or has a hidden owner email (one with the owner permission visible, one without). The tabs include buckets, sub-buckets, a blank, an unknown value, a canary row name and a canary token. Every write is recorded.
- **Test-only routes.** `GET` and `POST /api/tracker/simulated` exist only with `simulated`. GET returns the spreadsheets and the writes. POST takes `{"sheet": "<ID>", "tabs": {...}}`, `{"sheet": "<ID>", "owner": "<email>" | null}` (null unshares it), `{"fail": "unavailable" | "close_partway" | null}` or `{"reset": true}`. `close_partway` fails the B1 clear after column F is blanked.
