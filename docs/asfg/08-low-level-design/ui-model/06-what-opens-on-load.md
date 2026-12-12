# Daily cycle model: what the page shows on load

When LifeBuckets loads, the stored open day and phase decide what the user sees, and the URL chooses the step within that phase. The device's date is used only to compare with the stored day, to say whether that day is today, earlier or later. Nothing opens or closes a day on load. The names come from [page 01](01-phases-states-and-events.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's choices of that day ([decisions](../gui-specs/v2/06-decisions.md)): the step from the URL, views and Return, from [page 11](11-v2.1-phase-events-and-navigation.md), and the queue on startup, from [page 13](13-v2.1-saving-at-once.md). Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): the registration state is decided before the day ([page 14](14-registration-states.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
flowchart TB
    a["Load, or back online"] --> q["Trusted device: show the saved copy<br/>with its queue laid over"]
    q --> r{"Server answer?"}
    r -- "unreachable" --> t{"Trusted saved copy?"}
    t -- no --> u["Cannot reach the server"]
    t -- "yes: offline" --> d
    r -- "an error" --> e["Link or error page,<br/>as today"]
    r -- "the tracker, then<br/>send the queue" --> d{"Open day, against<br/>the device's date"}
    d -- "none" --> c{"Last closed day<br/>is the device's today?"}
    c -- yes --> dc["day-closed:<br/>rest, or open tomorrow"]
    c -- no --> nd["new-day:<br/>Open today"]
    d -- "the same" --> rs["resume: the stored phase,<br/>at the URL's step or its first"]
    d -- "earlier" --> lo["day-left-open:<br/>review and close it, or go back to it"]
    d -- "later" --> pa["planned-ahead:<br/>the stored phase, labelled with its day"]
```

*Figure: The decision on load. Each leaf is a load view; the GUI specs draw its screens. Queued marks never change the decision.*

## Rules

- **Registration first.** `none` shows Register and Log in; `local` makes this page's decision from the local store ([page 15](15-local-storage.md)), or shows `local-missing`; `linked` and `linked_no_folder` go on as below.
- **Inputs.** The answer of `GET /api/tracker`, or a trusted device's saved copy when the server cannot be reached; the device's local date from `localDay()` in `app/data/model.ts`; and the step or view named in the URL.
- **No automatic open.** A day opens only through `open` (T1), from a tap. Sprint 009 removed the browser's automatic open, and v2.1 keeps it removed.
- **new-day.** Offers to open the device's today, which lands on Awareness.
- **day-closed.** The last Close day ended today, as the tab's Last closed day says. It shows when the day was closed and offers to open tomorrow. It does not offer today again: Close day is final, as Pablo decided on 9 December, and the server refuses it with 409 `already_closed`.
- **resume.** Shows the stored phase. On another device that is the same phase, at its first step, as page 29's rule 4 asks.
- **day-left-open.** Says which day is open and how long ago, for example "Saturday, Dec 5 is still open, 3 days ago". "Review and close it" sends `review` (T7), or is a step to Close when that is already the stored phase. "Go back to it" is a step to the stored phase's first step, with a note naming the day, and writes nothing, so the next load asks again. Today cannot be opened until that day is closed, after the same Close checks as any day.
- **The switchover.** A day still open under the old A1:B1 layout reads as no day open, so the page shows `new-day`. Open today closes that day silently first ([page 03](03-tracker-layout.md)), as Pablo decided on 9 December; from SPRINT-012 into a copy, after the folder step for a user linked without a folder. The days in between are not created (07's OD-04).
- **planned-ahead.** For a day opened the evening before, labelled "Wednesday, Dec 9" for example. On that date it becomes `resume`, at whatever phase was stored.
- **Offline.** The same decision from the saved copy, with the time it was read; events are disabled, and marks and reflections still work and queue until the connection is back ([page 05](05-devices-and-offline.md)).
- **What each phase shows.** None on `new-day` and `day-closed`; Awareness's count of red Status circles, and the red luckets on request, on Feel; the whole map on Plan; the luckets whose Day cell is not white on Do; and only the red and yellow ones on Close.

## The step, views, and the queue on load

- **The step.** A step in the URL that belongs to the stored phase opens there, such as `planning` at category `c`. A step of another phase opens as a view. With no step, or one that no longer exists, such as a lucket since deselected, the stored phase's first step opens.
- **A view in the URL** opens as a view. With no screen behind it, Return goes to the stored phase's current step.
- **The queue on startup.** A trusted device shows its saved queue, marks and reflections, over the saved copy at once, then sends it after the first read. An entry refused because its day closed elsewhere shows "Not saved", and the page shows what the tracker holds.

## Worked cases

| Stored open day and phase | Last closed day | Device's date, and URL | View |
| --- | --- | --- | --- |
| None | Dec 7 | Dec 8 | `new-day`, for Dec 8 |
| Dec 1 under the old layout | None | Dec 9 | `new-day`, for Dec 9 |
| None | Dec 8 | Dec 8, 22:45 | `day-closed`, offering Dec 9 |
| Dec 8, Do | Dec 7 | Dec 8 | `resume`, at Do |
| Dec 8, Plan | Dec 7 | Dec 8, URL at `planning`, category `c` | `resume`, at category C of daily planning |
| Dec 8, Do | Dec 7 | Dec 8, URL at `planning` | Daily planning as a view; Return goes to Do |
| Dec 5, Plan | Dec 4 | Dec 8 | `day-left-open`, Dec 5, 3 days ago |
| Dec 9, Plan | Dec 8 | Dec 8, 23:10 | `planned-ahead`, at Plan |
| Dec 9, Plan | Dec 8 | Dec 9, 07:00 | `resume`, at Plan |

*Table: Pablo's cases, and two for the URL. The clock never decides alone, and the URL never moves the day.*
