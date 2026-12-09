# Daily cycle model: phases, events and views

LifeBuckets keeps two facts about the user's day in the tracker spreadsheet: which day is open, and which phase of that day the user is in. This page names the five phases, the six events that move between them, and the views the page can open on. [Page 02](02-transitions-and-back.md) lists every transition with its guards and effects, and [page 03](03-tracker-layout.md) the cells that store them. The [GUI specs](../gui-specs/README.md) use exactly these names.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, from Pablo's description that day and [page 29](../29-daily-cycle-phases-and-rules.md), updated on 9 December for his answers. Nobody has reviewed it, and nothing is built.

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

*Figure: The phases and events. Back may also skip to any earlier phase, from Close straight to Feel for example. Review jumps from Feel, Plan or Do to Close when an older day is still open; only its Do edge is drawn.*

## Phases

| Phase | API and code value | Tracker cell B2 | Day open? | Luckets shown | Next | Back |
| --- | --- | --- | --- | --- | --- | --- |
| New day | `new-day` | blank, and B1 blank | No | None | `open`: opens a day at Feel | None: nothing comes before it |
| Feel | `feel` | `feel` | Yes | Those with a red Status, read-only | `next` to Plan | `cancel`: back to New day, only while no Day cell is colored |
| Plan | `plan` | `plan` | Yes | The whole map | `next` to Do | `back` to Feel |
| Do | `do` | `do` | Yes | Those whose Day cell is not white | `next` to Close | `back` to Plan or Feel |
| Close | `close` | `close` | Yes | Only those whose Day cell is red or yellow, which block Close day | `close`: Close day, back to New day | `back` to Do, Plan or Feel |

The check-in (storyboard screen 4) is part of Feel, not a phase. Feel asks it by default, and its answers are stored with Feel's Next ([page 03](03-tracker-layout.md), rows 8 to 10); which Feel screen shows is not stored. Which luckets a phase shows, as Pablo placed them on 9 December, is worked out from the Daily rows; New day and `day-closed` show none. In code the field is `cycle.phase`, because the browser's `State.phase` in `app/data/client.ts` already means signed-out, loading, ready and so on.

## Events

- **`open`**, with a date: opens that day at Feel. Offered on New day for the device's today, or for tomorrow right after a Close day.
- **`next`**: one phase forward; from Feel it carries the check-in's answers. On Close it is called `close` instead.
- **`back`**, with `to`: to any earlier phase while the day is open, Feel at the earliest.
- **`cancel`**: from Feel to New day. It undoes the opening, so the day was never open.
- **`review`**: from Feel, Plan or Do straight to Close, to finish an older day that is still open.
- **`close`**: Close day. Allowed only from Close, once every check passes. In one request it appends the day to the History tab, resets the Day column and ends the day, and nothing undoes it.

Every event carries the state the device showed: open day, phase and revision. If the tracker no longer holds it, the server writes nothing and answers 409 ([page 05](05-devices-and-offline.md)).

## Views on load

The stored day and phase choose the page. The device's date only adds a note ([page 06](06-what-opens-on-load.md)).

| View | When | Storyboard screen |
| --- | --- | --- |
| `new-day` | No day is open | 1 |
| `day-closed` | No day is open, and the last day closed is the device's today | 8 |
| `day-left-open` | The open day is earlier than the device's date | 2 |
| `resume` | The open day is the device's date: its stored phase | 3 to 7 |
| `planned-ahead` | The open day is later than the device's date: its stored phase, labelled with that day | 3 to 5 |

Any view can also be **offline**: shown from the trusted device's saved copy, read-only, with the time it was read.
