# Daily cycle browser journeys

[Source: cycle.spec.ts](cycle.spec.ts) runs the UI model's browser scenarios (page 08) in Chromium against the simulated tracker: whole days, older open days, several devices, offline, the check-in and Close day's History. Every test reads the simulated tracker's recorded writes and cells as well as the screen.

```mermaid
flowchart LR
    t["Test"] -->|"setTabs: F-BASE Daily + a LifeBuckets block"| sim["SimulatedTracker"]
    t --> a["Device A"] & b["Device B, own context"]
    a & b -->|"/api/tracker, /cycle, /status"| sim
    t -->|"report(): writes, LifeBuckets, History"| sim
```

*Figure: Each scenario sets the tracker, drives one or more devices on the same account, then checks the tracker itself.*

## Setup

GUI page 14's F-BASE Daily rows, with Day cells set per test, and a LifeBuckets block in the ten-row layout. Every browser runs in UTC at 375 × 812, its clock fixed at noon of the real UTC date (or another hour where a scenario needs it), because the server has no clock hook and `open` accepts only 1 day before to 2 days after its own date. The page's re-read when shown again is triggered by moving the fixed clock past 10 seconds and sending `visibilitychange`. A persistent profile uses the project's browser channel when the config sets one.

| Test | Criteria |
| --- | --- |
| DC-01: a whole day writes only `LifeBuckets!A1:B10`, revision 1 to 4, then Close day sends one batch that creates History and ends the day | S009-AC01, AC02, AC09, AC17 |
| DC-02: no day open shows New day and writes nothing, after a reload and on a second device | S009-AC01 |
| DC-03, DC-04: an older open day says "yesterday" or "3 days ago"; Go back writes nothing and the next load asks again; Review and Close day, then only today opens and no gap is filled | S009-AC05 |
| DC-05: after Close day only tomorrow is offered; it opens labelled Planned ahead and resumes next morning at Plan | S009-AC10, AC19 |
| DC-06, DC-07: a device shown again reads and shows the new phase; a stale device's Next is refused with the changed notice and no write | S009-AC02, AC04 |
| DC-09: Back from Do writes only the phase and keeps the done marks | S009-AC03 |
| DC-11: Back on Feel cancels while no Day cell is colored, and is not offered once one is | S009-AC03 |
| DC-12: a trusted device offline shows Plan read-only with every control disabled, writes nothing, and shows Do once back online | S009-AC11 |
| DC-13: a device not marked trusted says it cannot reach the server and keeps no row or check-in in storage | S009-AC11 |
| DC-17: a Done from a device still on Do after another closed the day writes nothing, and it shows Closed | S009-AC04 |
| DC-20: the check-in is stored with the move to Plan, read back on Feel and on another device, cleared when skipped, and a note starting with "=" stays text | S009-AC16 |
| DC-21: Close day with the check-in answered creates History's 18 headings, the day's rows and the Check-in row, blanks the cells and offers only tomorrow | S009-AC17, AC19 |
| Close day that Google rejects, or that meets other History headings above data, keeps the day open and says why | S009-AC17 |
| A move the server cannot confirm shows the server's message, sends once and shows what the tracker holds | S009-AC04 |
| The switchover: an old A1:B1 tab holding a day shows New day, and Open today ends that day into History with no Check-in row | S009-AC12 |

DC-08, DC-10, DC-14 to DC-16, DC-18, DC-19 and DC-22 are Python only, in `server/tests/test_tracker.py`. Run with `npm run test:e2e`.
