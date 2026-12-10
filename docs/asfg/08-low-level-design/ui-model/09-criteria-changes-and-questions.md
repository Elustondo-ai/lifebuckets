# Daily cycle model: criteria, use cases and Pablo's answers

The daily cycle changed how a day opens and closes, and v2.1 changes how changes are saved and what Feel asks. 04 owns the acceptance criteria and 03 the use cases. This page maps 04's v2.1 criteria to the model's pages and scenarios, proposes the use case changes to 03, and ends with Pablo's answers and what is still open.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's seven choices of that day ([decisions](../gui-specs/v2/06-decisions.md)), and for 04's S010-AC21 to AC33 on its [page 17](../../04-benchmarks-and-eval-strategy/17-daily-cycle-v2.1-criteria.md). Sprint 009 built the earlier version, last at `d237d84`; SPRINT-009 keeps AC01 to AC20 as stored. Not reviewed.

```mermaid
flowchart LR
    subgraph now["Sprint 009: a tap waits"]
        n1["Tap"] --> n2["POST /status,<br/>then GET"] --> n3["The screen changes"]
    end
    subgraph v21["v2.1: a tap shows at once"]
        p1["Tap"] --> p2["The screen changes,<br/>with a dot"] --> p3["Queue on the device"] --> p4["One batch:<br/>saved, or Not saved"]
    end
```

*Figure: The largest change for the criteria. Phase events still wait for the tracker, as in Sprint 009.*

## SPRINT-010's v2.1 criteria, and where the model has them

| Criterion | What it covers | Model page | Scenarios |
| --- | --- | --- | --- |
| AC21, AC22 | Awareness first, then the four optional sliders and the note | [01](01-phases-states-and-events.md), [03](03-tracker-layout.md) | DC-20, DC-23 |
| AC23, AC24 | A to G with the square, and detailed thinking with reflections that write no color | [02](02-transitions-and-back.md), [03](03-tracker-layout.md) | DC-30 |
| AC25, AC26 | One workspace per bucket; phase events, steps, views and Return | [01](01-phases-states-and-events.md), [06](06-what-opens-on-load.md) | DC-24 |
| AC27, AC28 | The queue, batches, retries, the 60 s wait and conflicts | [05](05-devices-and-offline.md), [07](07-api-proposal.md) | DC-25, DC-26, DC-28, DC-29 |
| AC29 | Close sends the queue, reads again, then checks | [02](02-transitions-and-back.md) | DC-27 |
| AC30 to AC32 | A blue circle; the assistant; what each phase lists, with the tree only as a view | [01](01-phases-states-and-events.md), [02](02-transitions-and-back.md) | DC-23, DC-24 |
| AC13 | The suites run DC-01 to DC-31 | [08](08-test-scenarios.md) | All |

One difference for 04: refusing Undo opening once a reflection is kept, which 05 confirmed (DC-11), has no criterion yet.

## For 03

UC-07 and UC-08 stay as Sprint 009 has them. SC-07's device that is behind gets 409 for events, and for marks and reflections the tracker wins, with "Not saved". UC-09, changes made offline, comes back for marks and reflections on trusted devices. New use cases: notice what needs attention (Awareness), open a bucket for a look and return, and reflect on a bucket.

## Pablo's answers

- **Sprint 009, 8 and 9 December.** Back from Feel undoes the opening while the day has no marks. A day planned ahead resumes where it was left. A day open at the switchover closes silently. An older open day passes the same Close checks. Close day is final, and keeps the day in History. The check-in is saved in the tracker.
- **v2.1, 10 December**, the recommendation each time: (1) planning keeps the square, with no Concern or Act; (2) only Done for today writes blue; (3) marks queue on trusted devices, and phase events stay online; (4) Awareness is Feel's first step; (5) four optional sliders; (6) a blue circle is the best condition, never done; (7) the bottom bar, with read-only help for now. Added the same day: "Yes, queue offline" on trusted devices; the assistant reads the whole screen, the check-in included on Feel, and keeps nothing; and the sync chip shows at the top of every screen while changes wait, with their count.

## Still open

- **With Pablo: the release order.** If Sprint 009 reaches production before v2.1, its History tab needs one rename at the first v2.1 close (05's page 22).
- **For 06 on the dev copy:** Sprint 009's checks still apply, plus timing a 25-change batch under the lock.
