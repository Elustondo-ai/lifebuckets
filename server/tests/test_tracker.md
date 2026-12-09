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
- Cycle helpers: `shown(day, phase, revision)`, `move(env, event, shown, **extra)`, `walk` for several moves, `put_cycle` for a ten-row LifeBuckets tab, `set_day` for Day cells set elsewhere (the revision unchanged), and `b(env, row)` for a stored B cell.
- `Session`, `Slow`: fake HTTP sessions for `GoogleSheets`, so its URLs, parameters, timeout and error mapping are checked without the network.

## What is covered

| Criteria | Cases |
| --- | --- |
| S006 AC01 to AC05 | Linking, ownership refusals, reading every row in order, colors and open-day cells, one-cell writes found by Item ID, and 409 for stale cells, as before. |
| S006 AC09 to AC12 | 401 before Google on every route, the retired ones too; extra fields and query strings refused; 4 KB cap; limits; two users; canary token, row and check-in note absent from answers and logs; each named problem with no write; Google and store failures. |
| DC-01, DC-02 | A whole day writes only `LifeBuckets!A1:B10`, revision 1 to 4, then one Close day batch: History, a blank Day column, Last closed day. Loading writes nothing. |
| DC-04, DC-05 | An older open day blocks today until Review and Close day, and fills no gap. A closed day and every earlier one answer `already_closed`; tomorrow opens early and resumes at Plan; the window is 1 day before to 2 after. |
| DC-07 to DC-11 | Stale day, phase or revision answers `changed`; a repeat is refused and a timeout is `unconfirmed`; Back writes only the phase; every other pair answers 400; cancel only while every Day cell is white, else `day_has_marks`. |
| DC-14, DC-15 | The old tab reads as New day, and the first open ends its day into History in one batch, also for today's date; with no day it writes only the block. B2 and B3 rules, `bad_cycle`, `layout_changed`, unknown shown cells written back as read, and a tab without check-in labels. |
| DC-16, DC-17, DC-18 | A rejected close changes nothing; History under other headings answers `history_layout`; an unconfirmed close is never appended twice; a mark for a day closed elsewhere answers 409; the day routes answer 410 with no Google call. |
| DC-19 to DC-22 | Linking adds the ten labels and revision 0; the check-in in the same write as Plan, as text, never logged, and every out-of-range answer refused; History's 18 headings with the user's own names, the precursor header replaced and widened, later closes below; red and yellow block Close day, green doesn't. |
| S009-AC20 | A whole day touches no other tab and adds no row or column to Daily or LifeBuckets. |

Page 27: `not_linked` and `link_refused` leave the address out while `shareWith` carries it, and `not_editor` keeps it (AC16); the `assistant` flag is true for the owner and false for anyone else, whose answer never holds the owner's UID, and true for everyone with no owner set, matching the chat route's 403 (AC18).

10's review fixes: a timed-out write keeps the sheet locked until its thread ends and answers `unconfirmed` (M1), and a failed Close day answers `unconfirmed`, `not_editor` or `close_incomplete` by how it failed; a throttled 403 from `permissions.list` keeps the link and only the error reason is read (L1); the `lifebuckets` lines reach stderr while the root logger stays at WARNING (L3); concurrent requests log their own Google status (N1).

DC-03, DC-06, DC-12 and DC-13 are browser scenarios only (UI model page 08); they belong to `e2e/daily-cycle/`.
Run with `npm run test:chat`, or `server/.venv/bin/python -m pytest server/tests -q`. Passing simulated tests is not hosted acceptance (S009-AC14).
