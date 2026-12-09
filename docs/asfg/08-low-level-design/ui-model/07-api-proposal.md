# Daily cycle model: API changes, a proposal for 05 and 09

The browser needs the stored phase when it reads the tracker, and one route to ask for a transition. This page sketches both, as changes to [page 23](../23-sprint-006-tracker-specs.md)'s routes. It is a proposal: 05 decides the architecture, and 09 the code.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Not reviewed; nothing is built.

```mermaid
flowchart LR
    g["GET /api/tracker"] -- "openDay, cycle, rows" --> b["Browser:<br/>page 06's decision"]
    b -- "event, shown state" --> c["POST /api/tracker/cycle"]
    c -- "200 new cycle,<br/>or 409 changed" --> b
    b -- "a color, as today" --> s["POST /api/tracker/status"]
    o["POST /day/open and /day/close"] -. "retired: 410 reload_needed" .-> b
```

*Figure: One read and one transition route. Colors keep their own route; the two day routes go.*

## Reading: `GET /api/tracker`

Today's answer gains a `cycle` object; `openDay`, `rows` and `readAt` are unchanged.

```json
{"openDay": "2026-12-08",
 "cycle": {"phase": "plan", "revision": 12, "changedAt": "2026-12-08T13:05:12Z", "openedAt": "2026-12-08T12:58:40Z",
           "lastClosedDay": "2026-12-07", "closedAt": "2026-12-08T03:41:09Z",
           "checkIn": {"energy": 3, "moods": ["Calm", "Tired"], "note": null}},
 "rows": [], "readAt": "2026-12-08T13:06:00Z"}
```

`phase` is `new-day` when `openDay` is null, which is also how an old tab's open day reads (page 03). A time or day the server cannot read is null. In `checkIn`, a skipped or unreadable answer is null, or an empty list for `moods`, and `checkIn` is null when no day is open. The trusted device's saved copy keeps the whole answer, `cycle` included.

## Transitions: `POST /api/tracker/cycle`

The body is `{"event", "shown": {"openDay", "phase", "revision"}}`, plus `date` for `open`, `to` for `back`, and `checkIn` for `next` from Feel: `energy` from 1 to 5 or null, `moods` a list of distinct labels from the GUI specs' six, and `note` of up to 280 characters or null. Anything else in it answers 400 `invalid_request`. For example `{"event": "back", "to": "feel", "shown": {"openDay": "2026-12-08", "phase": "do", "revision": 12}}`.
It answers 200 with `{"openDay", "cycle", "writtenAt"}`. Today's shared rules hold: the 4 KB limit, 400 for any unlisted field, and the `no-store` and `nosniff` headers.

| Code | When | The user sees (draft; final wording is the GUI specs') |
| --- | --- | --- |
| 400 `invalid_request` | Unknown event, or a pair page 02 does not list | "Something went wrong. Reload and try again." |
| 400 `invalid_date` | `open` with a date outside 1 day before to 2 days after the server's UTC date | As today |
| 409 `changed` | The shown day, phase or revision is not what the tab holds | As today, and the page reads again |
| 409 `already_closed` | `open` with a date on or before Last closed day | "That day is already closed." |
| 409 `day_has_marks` | `cancel` while a Day cell holds a color | "This day already has marks. Close it instead." |
| 409 `still_open` | `close` while a Day cell is red or yellow | "Some planned luckets are still red or yellow." |
| 410 `reload_needed` | An old page calls `/day/open` or `/day/close` | "LifeBuckets was updated. Reload to continue." |
| 422 `history_layout` | Close day, or the first open on an old tab with a day, finds History rows under other headings in row 1 (page 03) | "Your tracker's History tab already holds rows under other headings. Rename that tab, then close the day." |
| 422 `bad_cycle` | LifeBuckets B2 or B3 cannot be read (page 03) | "Your tracker's phase or revision, cells B2 and B3 of the LifeBuckets tab, cannot be read. Fix or clear them." |
| 502 | `close_incomplete`, now when Close day's request is rejected and nothing changed; `unconfirmed` and `google_unavailable` as today | As today |

All of page 23's other answers, from 401 to 503, apply unchanged, and the log line is `tracker op=cycle code=<code> google=<status>`, never with the check-in's answers.

## Notes for 05 and 09

- **The date window.** T1 widens today's check of 1 day either side to 1 day before and 2 days after the server's UTC date, so a device ahead of UTC can open tomorrow in the evening.
- **Retiring the day routes.** After the release, a tab still on the old page would open a day by itself. Answering 410 `reload_needed` shows the old page's message line, which S006-AC19 allows ("asks for a reload").
- **Names in code.** `State.phase` in `app/data/client.ts` already means signed-out, loading, ready and so on. The cycle's phase lives in `view.cycle.phase`.
- **Server-side Close checks.** 05 keeps the one the server can see, no red or yellow Day cell, as `still_open` (05's A1). Pending writes stay a browser check.
- **The History tab.** Close day appends the day to it in the same atomic `spreadsheets.batchUpdate` as the clear and the block write, with no new scope. Pablo's precursor History tab, only a header on dev, is fixed by the first close; 06 checks prod's tab too (05's [page 20](../../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md)).
- **The Assistant bar: deferred.** Pablo moved the bar and the Assistant's cards to a later sprint on 9 December (07's D2). When it returns, it sends no cycle event and no color while it only answers (GQ-17). If it may act, its requests need the same shown day, phase and revision as a tap.
