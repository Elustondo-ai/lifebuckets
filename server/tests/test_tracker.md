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

- `env`: a fresh app with `SimulatedTracker`, `MemoryLinkStore`, a fake clock for the limits and a fixed UTC date of 1 December 2026. `owner` and `other` are linked to their own sheets. `env.call(method, path, token, body)` sends a bearer token.
- `Verifier`: tokens `owner`, `other`, `fresh`, `shouty` (upper-case email), `twin` (owner's email, another account), `unverified` and `password`.
- `Session`, `Slow`: fake HTTP sessions for `GoogleSheets`, so its URLs, parameters, timeout and error mapping are checked without the network.

## What is covered

| Criteria | Cases |
| --- | --- |
| AC01 | Owned sheets link; the LifeBuckets tab is added only when missing; hidden owner email; every ownership failure gives the same refusal and reads no tab; bad links, missing Daily, wrong header, bad rows and unverified emails store and create nothing; relinking. |
| AC02, AC03 | Every data row in sheet order, levels, Current Focus, no write on load, sheet edits seen on the next read. |
| AC04 | Every value from 2 to -2, blank, 3, 0.5, TRUE, text and `+1`; open-day cells. |
| AC05 | One numeric cell; the row found by Item ID after rows move; white writes 0; stale, unknown and missing cells answer 409. |
| AC06, AC07 | Opening keeps the first date; wrong dates; stale squares; Close day clears F then B1 and nothing else; a partway failure leaves the day open. |
| AC09 to AC12 | 401 before Google on every route; extra fields and query strings refused; 4 KB cap; limits; two users; canary token and row absent from answers and logs; each named problem with no write; ended links; Google and store failures. |

Page 27: `not_linked` and `link_refused` leave the address out while `shareWith` carries it, and `not_editor` keeps it (AC16); the `assistant` flag is true for the owner and false for anyone else, whose answer never holds the owner's UID, and true for everyone with no owner set, matching the chat route's 403 (AC18).

10's review fixes: a timed-out write keeps the sheet locked until its thread ends and answers `unconfirmed` (M1); a throttled 403 from `permissions.list` keeps the link and only the error reason is read (L1); the `lifebuckets` lines reach stderr while the root logger stays at WARNING (L3); concurrent requests log their own Google status (N1).

Run with `npm run test:chat`, or `server/.venv/bin/python -m pytest server/tests -q`. Passing simulated tests is not hosted acceptance (AC15).
