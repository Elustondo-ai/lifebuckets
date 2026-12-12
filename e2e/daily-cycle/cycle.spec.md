# Daily cycle browser journeys

[Source: cycle.spec.ts](cycle.spec.ts) runs the UI model's browser scenarios (page 08) for GUI v2.1 in Chromium against the simulated tracker: whole days, older open days, several devices, offline, the check-in's sliders and Close day's 20-column History. Every test reads the simulated tracker's recorded writes and cells as well as the screen.

```mermaid
flowchart LR
    t["Test"] -->|"setTabs: F-BASE Daily + a LifeBuckets tab"| sim["SimulatedTracker"]
    t --> a["Device A"] & b["Device B, own context"]
    a & b -->|"/api/tracker, /cycle, /changes"| sim
    t -->|"report(): writes, LifeBuckets; driveReport(): the copy"| sim
```

*Figure: Each scenario sets the tracker, drives one or more devices on the same account, then checks the tracker itself.*

## Setup

GUI page 14's F-BASE Daily rows, with Day cells set per test, and a LifeBuckets tab in v2.1's thirteen-row layout, with any reflection rows from row 14. Every browser runs in UTC at 375 × 812, its clock fixed at noon of the real UTC date (or another hour where a scenario needs it), because the server has no clock hook and `open` accepts only 1 day before to 2 days after its own date. The page's re-read when shown again is triggered by moving the fixed clock past 10 seconds and sending `visibilitychange`. A persistent profile uses the project's browser channel when the config sets one. Each screen is found by its `.cycle-screen[data-screen]`, and a step or view is reached through the address, as `/?step=thinking` or `/?step=planning&category=a`. `toDo` reaches Do from any Plan step through the end of detailed thinking, where Start Do sends `next`.

| Test | Criteria |
| --- | --- |
| DC-01: Open today, Awareness, Feel, Start planning, Start Do and Go to Close each write only `LifeBuckets!A1:B13`, revision 1 to 4, then Close day makes one verified copy in History and ends the day in one reset batch, with no History tab made (SPRINT-012) | S010-AC01, AC02, AC09, AC21; S012-AC05 |
| DC-02: no day open shows New day with no rows and writes nothing, after a reload and on a second device | S010-AC01, AC32 |
| DC-03, DC-04: an older open day says "yesterday" or "3 days ago"; Go back opens its stored phase's first step and writes nothing, and the next load asks again; Review and Close day, then only today opens, at Awareness, and no gap is filled | S010-AC05 |
| DC-05: after Close day only tomorrow is offered, with "Saved to History as …"; it opens at Awareness labelled Planned ahead and resumes next morning at Plan's overview | S010-AC10, AC19 |
| DC-06, DC-07: a device shown again reads and shows the new phase; a stale device's Start Do is refused with the changed notice and no write | S010-AC02, AC04 |
| DC-09: Back to Plan from Do writes only the phase, lands at the end of detailed thinking, and keeps the done marks and the reflection | S010-AC03, AC26 |
| DC-11: Undo opening on Awareness cancels while no Day cell is colored, blanking the check-in, and is not offered once one is | S010-AC03, AC21 |
| DC-12: a trusted device offline keeps its phase with the offline banner, disables Back to Feel and Start Do with "Moving the day needs a connection.", writes nothing, and shows Do once back online | S010-AC11 |
| DC-13: a device not marked trusted makes no mark offline, says it cannot reach the server, and keeps no row, check-in or queue in storage | S010-AC11, AC27 |
| DC-17: a Done from a device still on Do after another closed the day is refused by the batch, writes nothing, and the device shows Closed | S010-AC04, AC28 |
| DC-20: the four sliders and the note go with Start planning into B8 to B12, an unset slider blank; they read back on Feel and on another device; a cleared slider blanks its cell, and a note starting with "=" stays text | S010-AC16, AC22 |
| DC-21: Close day with the check-in and a reflection keeps both in the day's copy, blanks the cells and reflection rows, makes no History tab, and offers only tomorrow | S010-AC19, AC24; S012-AC05 |
| Close day whose reset Google rejects, or whose copy is refused, keeps the day open and says why; the retry makes one copy | S010-AC17; S012-AC06 |
| A move the server cannot confirm shows the server's message, sends once and shows what the tracker holds | S010-AC04 |
| The switchover: an old A1:B1 tab holding a day shows New day, and Open today ends that day into a copy in History (DC-53), with no History tab, and writes the thirteen labels | S010-AC12; S012-AC05 |

"Planned ahead" shows only on screens that name the day, such as Awareness and Do, and not on the overview, which shows no date; Pablo confirmed this on 10 December 2026 ("Yes (Rec.)"). DC-05 checks it on Awareness, and the tracker suite's Kiritimati test on Do.

DC-08, DC-10, DC-14 to DC-16, DC-18, DC-19, DC-22 and DC-31 are Python only, in `server/tests/test_tracker.py`. DC-23 and DC-24 are in [guided.spec.md](guided.spec.md); DC-25 to DC-29 in [queue.spec.md](queue.spec.md). Run with `npm run test:e2e`.
