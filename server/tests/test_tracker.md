# Tracker tests

[Source: test_tracker.py](test_tracker.py) checks the tracker routes and module against `SimulatedTracker` and `MemoryLinkStore`, through the real FastAPI app. No live Google call happens.

```mermaid
flowchart LR
    t["Test"] --> c["httpx client<br/>(ASGI transport)"] --> app["create_app"]
    app --> v["Verifier fake:<br/>token names the account"]
    app --> tr["Tracker"] --> sim["SimulatedTracker:<br/>calls and writes"]
    tr --> mem["MemoryLinkStore:<br/>owner and other linked"]
    t -->|"asserts"| sim
```

*Figure: Each test drives the app over HTTP, then reads the simulation's recorded calls and writes.*

## Fixtures and helpers

- `env`: a fresh app with `SimulatedTracker`, `MemoryLinkStore`, a fake clock for the limits, and `env.moment`, the server's UTC date (1 December 2026) and time, which a test may move. `owner` and `other` are linked to their own sheets. `env.call(method, path, token, body)` sends a bearer token.
- `Verifier`: tokens `owner`, `other`, `fresh`, `shouty` (upper-case email), `twin` (owner's email, another account), `unverified` and `password`.
- Cycle helpers: `shown(day, phase, revision)`, `move(env, event, shown, **extra)`, `walk` for several moves, `put_cycle` for a v2.1 LifeBuckets tab with its thirteen rows and any reflection rows, `s009_lifebuckets` for a Sprint 009 tab, `set_day` for Day cells set elsewhere (the revision unchanged), and `b(env, row)` for a stored B cell.
- Batch helpers: `change(item, field, from, to, day)` for one queued change, `send(env, *changes)` for one batch, and `sheets_calls(env)` for the Sheets calls without Drive's ownership check.
- `Session`, `Slow`: fake HTTP sessions for `GoogleSheets`, so its URLs, parameters, timeout and error mapping are checked without the network.

## What is covered

| Criteria | Cases |
| --- | --- |
| S006 AC01 to AC05 | Linking, ownership refusals, reading every row in order, colors and open-day cells, one-cell writes found by Item ID, and 409 for stale cells, as before. |
| S006 AC09 to AC12 | 401 before Google on every route, the retired ones too; extra fields and query strings refused; 4 KB cap; limits; two users; canary token, row and check-in note absent from answers and logs; each named problem with no write; Google and store failures. |
| DC-01, DC-02 | A whole day writes only `LifeBuckets!A1:B13`, revision 1 to 4, then one Close day batch: History, a blank Day column, blank reflection rows, Last closed day. Loading writes nothing, and its answer carries `reflections`. |
| DC-04, DC-05 | An older open day blocks today until Review and Close day, and fills no gap. A closed day and every earlier one answer `already_closed`; tomorrow opens early and resumes at Plan; the window is 1 day before to 2 after. |
| DC-07 to DC-11 | Stale day, phase or revision answers `changed`; a repeat is refused and a timeout is `unconfirmed`; Back writes only the phase and keeps the reflections; every other pair answers 400; cancel only while every Day cell is white and no reflection is kept, else `day_has_marks`, and it blanks B8 to B12. |
| DC-14, DC-15 | The old tab reads as New day, and the first open ends its day into History in one batch, also for today's date, writing the thirteen labels; with no day it writes only the block. B2 and B3 rules, `bad_cycle`, `layout_changed`, sliders off the scale read as not set and are written back as read, a note past 280 characters read as stored, and a tab without check-in labels. |
| DC-16, DC-17, DC-18 | A rejected close changes nothing; History under other headings answers `history_layout`; an unconfirmed close is never appended twice; a mark for a day closed elsewhere answers 409; the day routes answer 410 with no Google call. |
| DC-19 to DC-22 | Linking adds the thirteen labels and revision 0; the four sliders and the note in the same write as Plan, as text, never logged; words alone accepted; an unset slider blanks its cell; every slider off 0 to 10, and a new 281-character note, refused; History's 20 headings with the user's own names, each reflection in its item's Note, a row for a reflection whose item has left Daily, the check-in row's five answers; the precursor header replaced and widened to 20, later closes below; red and yellow block Close day, green doesn't. |
| DC-25, DC-26 | A batch is one request: a result per change and GET's body, with the cells written in one `batchUpdate`; once the tab IDs are known, a batch is one Sheets read and one write; 25 changes fit and 26 are refused. A cell changed elsewhere is refused and the tracker's value wins; a cell already holding `to` is saved with no write; a Day color or reflection for a day no longer open is refused; a resent change after an unconfirmed batch counts as saved. A rejected batch changes nothing and forgets the tab IDs; a view-only tracker answers `not_editor`. |
| DC-30 | A reflection goes to the first free row from 14 with its Item ID in A, as text even when it starts with "=", trimmed, changing no color or revision; a second device reads it; edits stay in its row, a stale `from` is refused, clearing blanks both cells, and an unknown item is refused; Done writes blue. A short tab grows in the same request. No log line carries the text, and the batch line carries its size. |
| DC-31 | A Sprint 009 tab reads its sliders as not set and keeps its note; the first move writes the thirteen labels, blanks B8 to B11 and puts "Energy 3 of 5 · Calm · " before the note, also when Feel sends a new one; that note passes unchanged past 280 characters, and an edited one is refused. A History tab with rows under Sprint 009's 18 headings answers `history_layout`. |
| Batch bodies | An empty or non-list batch, `openDay` on a Status color or missing on a Day color, an unknown field or color, `unknown` as `from`, a reflection over 1,000 characters or not text, an extra field, an empty Item ID and two changes for one cell are refused before Google. The route takes 16 KB, counts once against the limit, and its 429 carries `Retry-After: 60`. |
| S012-AC09, AC08 | Not today writes Day 0 with "Not today" in C and the replaced number in D, in one write, and GET returns it in `outcomes`; clearing restores red or yellow and otherwise yellow, and frees the row; any other Day change clears C and D and keeps the reflection; Done, Not today and Done on one item are three changes in queue order, in one write, ending blue with C and D blank (DC-50); a stale square or an old day is refused, a resent outcome counts as saved; a kept outcome blocks cancel; the close reset blanks A14:D1012; outcome bodies outside the shape are refused before Google. Member trackers, `grant_ended`, `tracker_too_new` and the close into a copy are in [test_day_copy.md](test_day_copy.md). |
| S009-AC20 | A whole day touches no other tab and adds no row or column to Daily or LifeBuckets, which keeps its thirteen rows. |

Page 27: `not_linked` and `link_refused` leave the address out while `shareWith` carries it, and `not_editor` keeps it (AC16); the `assistant` flag is true for the owner and false for anyone else, whose answer never holds the owner's UID, and true for everyone with no owner set, matching the chat route's 403 (AC18).

10's review fixes: a timed-out write keeps the sheet locked until its thread ends and answers `unconfirmed` (M1), and a failed Close day answers `unconfirmed`, `not_editor` or `close_incomplete` by how it failed; a throttled 403 from `permissions.list` keeps the link and only the error reason is read (L1); the `lifebuckets` lines reach stderr while the root logger stays at WARNING (L3); concurrent requests log their own Google status (N1).

DC-03, DC-06, DC-12 and DC-13 are browser scenarios only (UI model page 08); they belong to `e2e/daily-cycle/`.
The ask route's tests are in `test_chat.py`, beside the chat's: owner-only and signed in before any read, the server's own read of only the Item IDs shown, Current Focus, reflections and the check-in only where the screen shows them, every other body refused, 8 KB and 10 questions a minute, codes-only logs, a sanitized provider failure, and the OpenAI call's `store=False` and 256-token limit.
DC-25 to DC-30 also have browser parts, in `e2e/daily-cycle/`.
Run with `npm run test:chat`, or `server/.venv/bin/python -m pytest server/tests -q`. Passing simulated tests is not hosted acceptance (S010-AC14, AC33).
