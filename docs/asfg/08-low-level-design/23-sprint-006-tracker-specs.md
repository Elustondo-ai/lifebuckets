# Sprint 006 tracker: endpoints and errors

Each signed-in user links their own tracker spreadsheet. The life map reads that spreadsheet and writes the user's color edits and open day back to it. This page is for 09 Build and Test and covers the routes, their checks and their answers. Linking and ownership are on [page 26](26-sprint-006-tracker-linking-and-ownership.md), and reading and writing on [page 25](25-sprint-006-tracker-data-and-storage.md). The browser changes and tasks are on [page 24](24-sprint-006-tracker-browser-and-tasks.md).
**Status.** ASFG-08 proposed this on 1 December 2026. It builds in Pablo's decisions of that day and lines up with 05's [tracker design](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md) and 04's final [S006-AC01 to AC15](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md). Nobody has reviewed it, and nothing is built.

```mermaid
flowchart TB
    q["A request to /api/tracker"] --> a{"Verified Google<br/>sign-in, under<br/>the limit?"}
    a -- no --> x["401, 403 or 429,<br/>no Google call"]
    a -- "yes, link" --> l["Page 26:<br/>link checks"]
    a -- "yes, other" --> s{"Linked, and still<br/>the sheet's owner?"}
    s -- no --> n["409 not_linked<br/>or link_ended"]
    s -- yes --> r["Read that tracker"]
    r -- "bad or changed" --> e["422 or 409,<br/>nothing written"]
    r -- "as expected" --> ok["200, after at most<br/>guarded writes"]
```

*Figure: No Google call happens before sign-in, the email and the rate limit are checked. Every route except link uses only the caller's stored link, and every request re-checks the owner.*

## Routes

- **Checks.** All routes live in `create_app`, and any signed-in user may call them; the Assistant alone stays limited to `CHATKIT_OWNER_UID`. They check in this order: missing setup answers 503, a missing or refused ID token 401, and no verified Google email 403 (page 26). A caller over the limit gets 429, and a bad body 400. Then link runs page 26's steps. Every other route needs the caller's stored link and a passing ownership check before any Sheets call.
- **Shared rules.** Every answer carries chat's `no-store` and `nosniff` headers. Errors are `{"error": "<message below>", "code"}`. Bodies are at most 4 KB. Any unlisted field, such as a sheet ID or a range, gets 400.
- **`POST /api/tracker/link`** takes `{"link"}`. It must match `^https://docs\.google\.com/spreadsheets/d/([A-Za-z0-9_-]{20,100})(/.*)?$`, and the server takes the ID from it. It returns `{"linkedAt"}` and replaces any earlier link; a failure keeps the earlier link.
- **`GET /api/tracker`** returns `{"openDay": "<YYYY-MM-DD>" or null, "rows": [{"itemId", "level", "category", "bucket", "subBucket", "name", "status", "actionStatusDay", "currentFocus"}], "readAt"}`. `level` is `category`, `bucket` or `sub-bucket`, and each status is a color or `"unknown"`. Every error body adds `"shareWith"`, the address users share their tracker with.
- **`POST /api/tracker/status`** takes `itemId`, `field`, `expected` (the color the map showed) and `color`. `field` is `status`, which writes column E, or `actionStatusDay`, which writes column F; for F the body also needs `openDay`. It returns `{"itemId", "field", "color", "writtenAt"}`.
- **`POST /api/tracker/day/open`** takes `{"date"}`, the device's local date. While a day is open it writes nothing and returns that day. Otherwise the date must be real and within one day of the server's UTC date, and is then stored and returned as `{"openDay"}`.
- **`POST /api/tracker/day/close`** takes `{"openDay"}`, the day the map showed. If no day is stored, it writes nothing and answers `{"openDay": null}`, and if another day is stored, it answers 409. Otherwise it blanks column F below the header, then clears the stored day ([page 25](25-sprint-006-tracker-data-and-storage.md#closing-the-day)).

| Code | When | The user sees |
| --- | --- | --- |
| 400 `invalid_request` | The body is invalid | "Something went wrong. Reload and try again." |
| 400 `invalid_link` | The link does not match the pattern | "Paste the link of a Google Sheets spreadsheet." |
| 400 `invalid_date` | The date is more than a day from the server's | "Your device's date looks wrong. Check its date and time." |
| 401 `signed_out` | There is no token, or Firebase refuses it | "Sign in again to use your tracker." |
| 403 `email_unverified` | The token lacks a verified Google email | "Sign in with your Google account to use a tracker." |
| 409 `not_linked` | The caller has no stored link | "Share your tracker as Editor with `<shareWith>`, then paste its link here." |
| 409 `link_ended` | The owner check failed on a later request, so the link was deleted | "Your tracker is no longer shared with LifeBuckets, or has a new owner, so it was unlinked. Link it again." |
| 409 `changed` | A row, cell or open day no longer matches the map | "Your tracker changed. The map now shows its current value." |
| 422 `link_refused` | Link only: any ownership failure, or the sheet is linked to another account | "LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, shared as Editor with `<shareWith>`." |
| 422 `setup_needed` | There is no Daily tab | "Your tracker needs a tab named Daily." |
| 422 `tab_missing` | The LifeBuckets tab was removed after linking | "Your tracker's LifeBuckets tab is missing. Paste its link again to restore it." |
| 422 `layout_changed` | A Daily heading or LifeBuckets A1 is wrong | "Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab." |
| 422 `bad_open_day` | LifeBuckets B1 is not blank and not a date | "Your tracker's open day, cell B1 of the LifeBuckets tab, is not a date. Fix or clear it." |
| 422 `invalid_rows` | Rows break page 25's rules | "Some tracker rows cannot be placed: rows 12, 40." (up to 10) |
| 422 `too_large` | There are more than 999 rows, or a cell holds over 1,000 characters | "Your Daily tab is too large for LifeBuckets." |
| 422 `not_editor` | Sheets refuses a write with 403 | "LifeBuckets can only view your tracker. Share it as Editor with `<shareWith>`." |
| 429 `rate_limited` | More than 30 requests a minute, or more than 5 link attempts in 10 minutes, per user | "Too many requests. Wait a minute and try again." |
| 502 `google_unavailable` | Google answers 401, 429 or 5xx, does not answer within 10 seconds, or answers unexpectedly | "Google Sheets is unavailable right now. Try again." |
| 502 `close_incomplete` | Clearing column F or the open day failed | "Close day did not finish, so the day is still open. Some action colors may already be cleared. Try again." |
| 503 `not_configured`, `store_unavailable` | Setup is missing, or links cannot be read or stored | "Your tracker is unavailable right now. Try again later." |

**Logs.** No Google answer body, token, sheet ID, email, cell value or name reaches a log or a response. The `lifebuckets.tracker` logger writes only `tracker op=<route> code=<code> google=<HTTP status>`.
