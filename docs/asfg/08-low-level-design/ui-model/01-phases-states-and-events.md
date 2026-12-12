# Daily cycle model: phases, events, steps and views

LifeBuckets keeps two facts about the user's day in the tracker spreadsheet: which day is open, and which phase of that day the user is in. This page names the five phases, the six events that move between them, the steps inside a phase, and the views that open any screen for a look. [Page 02](02-transitions-and-back.md) lists every transition with its guards and effects, and [page 03](03-tracker-layout.md) the cells that store them. The [GUI specs](../gui-specs/README.md) use exactly these names.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, from Pablo's description and [page 29](../29-daily-cycle-phases-and-rules.md), updated on 9 December for his answers. Updated on 10 December for v2.1, on Pablo's choices of that day ([decisions](../gui-specs/v2/06-decisions.md)): Awareness, the steps and the views, from [page 11](11-v2.1-phase-events-and-navigation.md). Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): the registration state comes before any phase ([page 14](14-registration-states.md)), Close day saves a copy ([page 17](17-close-with-a-copy.md)), and Not today is an outcome ([page 20](20-not-today-outcomes.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
stateDiagram-v2
    direction LR
    state "New day" as new_day
    [*] --> new_day
    new_day --> feel: open
    feel --> plan: next
    plan --> do: next
    do --> close: next
    close --> new_day: close (Close day)
    feel --> new_day: cancel
    plan --> feel: back
    do --> plan: back
    close --> do: back
    do --> close: review
```

*Figure: The phases and events, unchanged in v2.1. Back may also skip to any earlier phase. Review jumps from Feel, Plan or Do to Close when an older day is still open; only its Do edge is drawn.*

## Phases

| Phase | Value, and cell B2 | Steps, in order | Luckets shown | Next | Back |
| --- | --- | --- | --- | --- | --- |
| New day | `new-day`; B1 and B2 blank | `new-day` | None | `open`: opens a day at Feel | None |
| Feel | `feel` | `awareness`, then `check-in` | Awareness: red Status circles counted by category, and the red luckets on request, read-only. Check-in: none | `next` to Plan, with the check-in | `cancel`: back to New day, only while no Day cell is colored |
| Plan | `plan` | `overview`, `planning` by category `a` to `g`, then `thinking`, one selected lucket at a time | The whole map | `next` to Do | `back` to Feel |
| Do | `do` | `do` | Those whose Day cell is not white | `next` to Close | `back` to Plan or Feel |
| Close | `close` | `close` | Only those whose Day cell is red or yellow, which block Close day | `close`: Close day, back to New day | `back` to Do, Plan or Feel |

Awareness is Feel's first step, as Pablo chose on 10 December (choice 4), so the stored phase stays `feel` and the model gains no phase. The check-in is Feel's second step: four optional sliders and a note (choice 5), stored with Feel's Next ([page 03](03-tracker-layout.md), rows 8 to 12). Which luckets a step shows is worked out from the Daily rows. In code the field is `cycle.phase`, because the browser's `State.phase` in `app/data/client.ts` already means signed-out, loading, ready and so on.

## Events

- **`open`**, with a date: opens that day at Feel, on Awareness. Offered on New day for the device's today, or for tomorrow right after a Close day.
- **`next`**: one phase forward; from Feel it carries the check-in. On Close it is called `close` instead.
- **`back`**, with `to`: to any earlier phase while the day is open, Feel at the earliest. **`cancel`**: from Feel to New day, which undoes the opening.
- **`review`**: from Feel, Plan or Do straight to Close, to finish an older day that is still open. **`close`**: Close day, only from Close once every check passes. It saves a verified copy of the whole Sheet in the History folder, then resets the Day column and ends the day ([page 17](17-close-with-a-copy.md)); in local mode a browser snapshot takes the copy's place. Nothing undoes it.

Every event carries the open day, phase and revision the device showed. If the tracker no longer holds them, the server writes nothing and answers 409 ([page 05](05-devices-and-offline.md)). Events always need a connection.

## Steps, views and what is not an event

- **A step** moves between screens of the stored phase, with a step name and, where needed, a category or a lucket. It writes nothing. The step is kept in the URL, so a reload returns to it, and another device opens the stored phase's first step.
- **A view** opens any screen for a look: from the menu, a lucket's name, a child on a parent's workspace, or a link to a step of another phase. It records where it came from. A view sends no phase event and shows no Next or Back, only Return, which restores its origin at the same scroll, one view at a time. With nothing behind it, Return goes to the stored phase's current step. Rows in a view follow the stored phase's rules, read-only during Feel. The tree, as 08 proposes, opens only as a view while a day is open: read-only in Feel, Do and Close, editable in Plan. The menu is an overlay, not a view.
- **Color marks, reflections and outcomes** are neither events nor steps. They never move the day; they queue and save in batches ([page 05](05-devices-and-offline.md)), or write the local store at once ([page 15](15-local-storage.md)).
- **The assistant** reads the whole screen, the tracker rows and on Feel the check-in, and keeps nothing (Pablo, 10 December, choice 7). It sends no phase event and no change.

## Load views

The stored day and phase choose the page; the device's date only adds a note ([page 06](06-what-opens-on-load.md)). These names choose the guided screen; they are not views opened for a look.

| View | When | Storyboard screen |
| --- | --- | --- |
| `new-day` | No day is open | 1 |
| `day-closed` | No day is open, and the last day closed is the device's today | 8 |
| `day-left-open` | The open day is earlier than the device's date | 2 |
| `resume` | The open day is the device's date: its stored phase, at the step in the URL or the first | 3 to 7 |
| `planned-ahead` | The open day is later than the device's date: its stored phase, labelled with that day | 3 to 5 |

Any of these can also be **offline**: shown from the trusted device's saved copy, with the time it was read. Events are disabled, while marks and reflections still work and queue (Pablo, "Yes, queue offline").
