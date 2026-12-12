# The queue on the device and its batches

[Source: queue.spec.ts](queue.spec.ts) checks that taps and reflections are kept on the device and reach the tracker in batches, with 05's timing, retries and pauses, and that Close day sends them first. It runs the UI model's DC-25 to DC-29 and GUI page 15's GS-15 to GS-19 for S010-AC27 to AC29, with AC27's network cut and its untrusted device.

```mermaid
sequenceDiagram
    participant P as Page
    participant Q as Queue
    participant S as POST /api/tracker/changes
    P->>Q: taps, each shown at once with a dot
    Q->>S: one batch, 2 s after the last tap
    S-->>Q: 200, or 502 / 429 / 401 / 422
    Q-->>P: saved, retry in n s, or Paused
```

*Figure: Tests answer the batch route themselves, with `page.route`, to drive each branch.*

## Setup

GUI page 14's fixtures (F-PLAN, F-V21, F-V21P, and F-FOUR at Close). The page signs in at noon UTC. Tests that wait minutes install Playwright's fake clock and move it with `fastForward`; the others only fix the date. `batches(page)` records each batch with the time it left, by the test's own clock, and `page.route` answers the batch route with 502, 429 (`Retry-After: 60`), 401 or 422, or changes the simulated tracker just before a batch or close lands. Two tests use a persistent profile in the project's browser channel, because the offline page needs the service worker.

| Test | Shows | Criteria |
| --- | --- | --- |
| DC-25, GS-15 | Eighteen quick taps show at once and go in at most three batches, at least 4 s apart, every answer 200, no "Too many requests" and no extra read | S010-AC27, AC33's rate |
| DC-26, GS-16 | A change whose cell moved elsewhere is refused: the tracker's blue wins, the row says "Not saved", the chip counts it and its panel names it; it is never retried | S010-AC28 |
| DC-27, GS-19 | Close day says the queued changes go first, sends one batch, then the close; the day's copy in History holds both blue squares, and no History tab is made | S010-AC29; S012-AC05 |
| DC-27 | A refused change stops that Close day attempt with "A change was not saved", and the day stays open; after a reload, a yellow set elsewhere after the batch answers `still_open` | S010-AC09, AC29 |
| DC-28 | Five failed batches retry at 5, 10, 20, 40 and 80 s, then Paused; Sync now resumes and saves | S010-AC28 |
| GS-18, DC-28 | A 429 waits 60 s and Sync now waits too; three in a row pause | S010-AC28 |
| DC-28 | A 401 refreshes the sign-in once, then pauses with Sign in again; a 422 pauses with the server's message and no retry, the change still marked | S010-AC28 |
| DC-29, GS-17 | A trusted device keeps marking and reflecting offline, keeps the dots through a reload, disables Start Do, and sends all six changes in one batch when it opens online again | S010-AC11, AC27 |
| AC27 | A device not marked trusted keeps no queue or tracker copy in storage (no `lifebuckets.queue.` or `lifebuckets.tracker-cache.` key, no entries, no Item ID), sends its tap at once on leaving the app, and makes no mark offline | S010-AC27 |
| R1 M1 | A change made elsewhere while Close day sends the queue stops the close: the tiles show the new counts (planned, done, under control, not today, to resolve), no `close` is sent, and the next tap closes | S010-AC09, AC29 |
| R1 L3 | While a refusal is unseen, the chip shows "1 not saved" and still counts the change waiting, in its text and its name | S010-AC27 |
| R1 L4 | After the third 429, Sync now still waits out the 60 s; after a 422 pause, a phase move sends nothing and the queue stays paused | S010-AC28 |
| R1 L5 | Back online, a batch refused whole still ends with a fresh read: the offline banner goes and the page shows the stored phase, Do, with the queue paused | S010-AC11 |
| R1 L2 | Signing out online sends the queue first; offline it asks "1 change hasn't reached your tracker. Sign out and lose it?", Stay signed in keeps the change, and Sign out and lose it drops it and its saved queue | S010-AC11, AC27 |

The R1 rows are the tests for 10's Sprint 010 R1 findings, which Pablo chose to fix on 10 December 2026. AC33's 20 squares in a minute on dev is Pablo's check, not a test. Run with `npm run test:e2e`.

Since SPRINT-012 each Close row's Done is the "Done for today" choice of its For today group, and Sign out is in the Account menu.
