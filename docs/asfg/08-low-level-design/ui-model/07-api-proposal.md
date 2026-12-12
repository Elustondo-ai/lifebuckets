# Daily cycle model: API changes, a proposal for 05 and 09

The browser needs the stored phase when it reads the tracker, one route to ask for a transition, and in v2.1 one route for a batch of changes: color marks and reflections. This page sketches them, as changes to [page 23](../23-sprint-006-tracker-specs.md)'s routes. It is a proposal: 05 decides the architecture, and 09 the code.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's choices 3 and 5 ([decisions](../gui-specs/v2/06-decisions.md)): the batch route as 05's [page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md) records it, the check-in's four sliders and reflections, from 05's page 22. Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): `outcomes` in the read, the `outcome` change, and the codes that change; the new routes are on [page 22](22-accounts-api-proposal.md). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
flowchart LR
    g["GET /api/tracker"] -- "openDay, cycle, rows" --> b["Browser:<br/>page 06's decision"]
    b -- "event, shown state" --> c["POST /api/tracker/cycle"]
    c -- "200 new cycle,<br/>or 409 changed" --> b
    b -- "up to 25 queued changes" --> k["POST /api/tracker/changes"]
    k -- "a result per change,<br/>and fresh rows" --> b
    s["POST /api/tracker/status"] -. "kept for pages<br/>built before v2.1" .-> b
```

*Figure: One read, one transition route and one batch route. The single-mark route stays for older pages; Sprint 009 already retired the day routes with 410 `reload_needed`.*

## Reading: `GET /api/tracker`

Sprint 009's answer, with the check-in's new fields; `openDay`, `rows` and `readAt` are unchanged.

```json
{"openDay": "2026-12-08",
 "cycle": {"phase": "plan", "revision": 12, "changedAt": "2026-12-08T13:05:12Z", "openedAt": "2026-12-08T12:58:40Z",
           "lastClosedDay": "2026-12-07", "closedAt": "2026-12-08T03:41:09Z",
           "checkIn": {"energy": 4, "mood": 6, "stress": null, "motivation": null, "note": "Slept badly"}},
 "reflections": {"A1": "Wrote a page in my journal"}, "rows": [], "readAt": "2026-12-08T13:06:00Z"}
```

`phase` is `new-day` when `openDay` is null, which is also how an old tab's open day reads (page 03). A time or day the server cannot read is null. In `checkIn`, an unset or unreadable answer is null, and `checkIn` is null when no day is open. `reflections` maps each Item ID to its text for the open day, from LifeBuckets rows 14 to 1012; the first row wins if one appears twice (05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md)). From SPRINT-012 the read is `LifeBuckets!A1:D1012`, and the answer adds `outcomes`, such as `{"A2": {"outcome": "not today", "previous": "red"}}`, from C "Not today" and D ([page 20](20-not-today-outcomes.md)). The trusted device's saved copy keeps the whole answer, with the queue beside it.

## Transitions: `POST /api/tracker/cycle`

The body is `{"event", "shown": {"openDay", "phase", "revision"}}`, plus `date` for `open`, `to` for `back`, and `checkIn` for `next` from Feel. In `checkIn`, `energy`, `mood`, `stress` and `motivation` are each a whole number from 0 to 10, or null when not set, and `note` is up to 280 characters or null. A longer note is accepted only when it equals the stored B12, compared under the lock, so a migrated note survives Back to Feel; a new or edited note keeps the limit (05's page 22). Anything else in it answers 400 `invalid_request`. It answers 200 with `{"openDay", "cycle", "writtenAt"}`. Today's shared rules hold: the 4 KB limit, 400 for any unlisted field, and the `no-store` and `nosniff` headers. The codes are Sprint 009's:

| Code | When | The user sees (draft; final wording is the GUI specs') |
| --- | --- | --- |
| 400 `invalid_request` or `invalid_date` | Unknown event, a pair page 02 does not list, a bad answer, or a date outside the window | "Something went wrong. Reload and try again", or as today |
| 409 `changed` | The shown day, phase or revision is not what the tab holds | As today, and the page reads again |
| 409 `already_closed` | `open` with a date on or before Last closed day | "That day is already closed." |
| 409 `day_has_marks` | `cancel` while a Day cell holds a color, or a reflection or outcome is kept | "This day already has marks or reflections. Close it instead.", for the GUI specs to word |
| 409 `folder_needed` | `close`, or the first `open` of an old tab holding a day, while linked without a folder | [Page 16](16-connecting-a-folder.md)'s folder step first |
| 409 `still_open` | `close` while a Day cell is red or yellow; a white square with an outcome passes | "A planned lucket is still red or yellow. Resolve it, then close." |
| 422 `bad_cycle` | B2 or B3 unreadable (page 03); `history_layout` retires with the History tab (D3) | Sprint 009's message |
| 502 | `close_incomplete`, `unconfirmed` or `google_unavailable` | As today |

## Changes: `POST /api/tracker/changes`

- **Body:** `{"changes": [...]}`, up to 25, each `{"itemId", "field": "status", "day", "reflection" or "outcome", "from", "to"}`, plus `openDay` for a Day cell, a reflection or an outcome. An `outcome` change is `{itemId, field: "outcome", from, to, day, openDay}`, where `from` and `to` are null or "not today" and `day` is the square shown (05's page 27, [page 20](20-not-today-outcomes.md)). A reflection's `from` and `to` are text of up to 1,000 characters, and the body is at most 16 KB; the phone ends a batch early rather than go over.
- **Server:** one rate-limit count, then under the sheet's lock one read, today's `/status` check for each change, which a reflection's text meets the same way, and one atomic `spreadsheets.batchUpdate` for the accepted ones.
- **Answer 200:** `{"results": [{"itemId", "field", "outcome": "saved" or "refused", "code"}], "openDay", "cycle", "rows", "readAt"}`. A cell that already holds `to` is saved. A refused change carries `changed`, as `/status` does today, including a reflection for a day no longer open. The rest of the answer is GET's, so no second read follows.
- **Whole-batch errors** are page 23's: 400 and 422 pause the queue, 401 refreshes once, 429 waits 60 s, which the server states with `Retry-After: 60`, and 502 or 503 retry ([page 05](05-devices-and-offline.md)).

## Notes for 05 and 09

- **Logs.** `tracker op=cycle` and `op=changes` lines carry the code, the Google status and the batch size, never a check-in answer or a reflection.
- **Close's checks.** The server repeats only `still_open`. The queue check, empty with its last batch answered, stays in the browser.
- **The assistant** asks through 05's [page 23](../../05-high-level-design-and-architecture/23-v2.1-assistant-route.md)'s read-only `POST /api/chatkit/ask` and sends no event or change (choice 7). It reads the whole screen, the tracker rows and on Feel the check-in, and keeps nothing (Pablo, 10 December, choice 7). It stays owner-only, the route refuses a `local` member (D8), and it sends an item's outcome when the screen shows it. When it may act, later, its requests carry the same shown state and `from` values as a tap.
