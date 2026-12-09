# Daily cycle model: what the page shows on load

When LifeBuckets loads, the stored open day and phase decide what the user sees. The device's date is used only to compare with the stored day, to say whether that day is today, earlier or later. Nothing opens or closes a day on load. The view names come from [page 01](01-phases-states-and-events.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Not reviewed; nothing is built.

```mermaid
flowchart TB
    a["Load, or back online"] --> r{"Server answer?"}
    r -- "unreachable" --> t{"Trusted saved copy?"}
    t -- no --> u["Cannot reach the server"]
    t -- "yes: read-only" --> d
    r -- "an error" --> e["Link or error page,<br/>as today"]
    r -- "the tracker" --> d{"Open day, against<br/>the device's date"}
    d -- "none" --> c{"Last closed day<br/>is the device's today?"}
    c -- yes --> dc["day-closed:<br/>rest, or open tomorrow"]
    c -- no --> nd["new-day:<br/>Open today"]
    d -- "the same" --> rs["resume:<br/>the stored phase"]
    d -- "earlier" --> lo["day-left-open:<br/>review and close it, or go back to it"]
    d -- "later" --> pa["planned-ahead:<br/>the stored phase, labelled with its day"]
```

*Figure: The decision on load. Each leaf is a view; the GUI specs draw its screen.*

## Rules

- **Inputs.** The answer of `GET /api/tracker`, or a trusted device's saved copy when the server cannot be reached, and the device's local date from `localDay()` in `app/data/model.ts`, as today.
- **No automatic open.** Today the browser opens the device's date by itself when no day is open (`read` in `app/data/client.ts`, S006-AC06). That goes: a day opens only through `open` (T1), from a tap.
- **new-day.** Offers to open the device's today.
- **day-closed.** The last Close day ended today, as the tab's Last closed day says. It shows when the day was closed and offers to open tomorrow, page 29's planning ahead. It does not offer today again: Close day is final, as Pablo decided on 9 December, and the server refuses it with 409 `already_closed`. Its rows remain in History, but nothing restores them.
- **resume.** Shows the stored phase. On another device that is the same phase, as page 29's rule 4 asks.
- **day-left-open.** Says which day is open and how long ago, for example "Saturday, Dec 5 is still open, 3 days ago". "Review and close it" sends `review` (T7), or just shows Close when that is already the stored phase. "Go back to it" shows the stored phase with a note naming the day, and writes nothing, so the next load asks again. Today cannot be opened until that day is closed, and it closes only after the same Close checks as any day (Pablo, 9 December).
- **The switchover.** A day still open under the old A1:B1 layout reads as no day open, so the page shows `new-day`, never `day-left-open`. Open today closes that day silently first ([page 03](03-tracker-layout.md)), as Pablo decided on 9 December.
- **After closing an old day.** New day offers the device's today. The days in between are not created (07's OD-04).
- **planned-ahead.** For a day opened the evening before. It shows the stored phase, labelled "Wednesday, Dec 9" for example. On that date it becomes `resume`, at whatever phase was stored, as Pablo accepted on 9 December.
- **Offline.** The same decision from the saved copy, read-only, with the time it was read ([page 05](05-devices-and-offline.md)).
- **What each view shows.** Which luckets appear follows the phase ([page 01](01-phases-states-and-events.md)): none on `new-day` and `day-closed`, the red-Status list on Feel, the whole map only on Plan, the luckets whose Day cell is not white on Do, and only the red and yellow ones on Close (S009-AC18).

## Worked cases

| Stored open day and phase | Last closed day | Device's date | View |
| --- | --- | --- | --- |
| None | Dec 7 | Dec 8 | `new-day`, for Dec 8 |
| Dec 1 under the old layout | None | Dec 9 | `new-day`, for Dec 9 |
| None | Dec 8 | Dec 8, 22:45 | `day-closed`, offering Dec 9 |
| Dec 8, Do | Dec 7 | Dec 8 | `resume`, at Do |
| Dec 7, Do | Dec 6 | Dec 8, morning | `day-left-open`, Dec 7, 1 day ago |
| Dec 5, Plan | Dec 4 | Dec 8 | `day-left-open`, Dec 5, 3 days ago |
| Dec 9, Plan | Dec 8 | Dec 8, 23:10 | `planned-ahead`, at Plan |
| Dec 9, Plan | Dec 8 | Dec 9, 07:00 | `resume`, at Plan |

*Table: Pablo's cases. The clock never decides alone: the same device date gives different views for different stored states.*
