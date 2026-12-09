# Daily cycle model: transitions, guards and Back

Every move between phases is one transition. The server checks it and writes it to the tracker's LifeBuckets tab in a single request, after a fresh read under the sheet's lock. This page lists all eight transitions. The names come from [page 01](01-phases-states-and-events.md), the cells from [page 03](03-tracker-layout.md), and the write itself is on [page 04](04-writing-a-transition.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Not reviewed; nothing is built.

## Transition table

Every transition has one guard in common: the open day, phase and revision that the device showed must still be what the tab holds. Otherwise the server writes nothing and answers 409 `changed`. The table lists only the other guards. Every transition also adds 1 to the revision (B3) and stores the time in Changed at (B4). The check-in's cells, B8 to B10, are written back as they were unless the table says otherwise.

| # | From | Event | Server guard | Page guard | To | LifeBuckets tab | Elsewhere |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | New day | `open`, with a date | No day is open; the date is real and from 1 day before to 2 days after the server's UTC date; it is after Last closed day (B6), otherwise 409 `already_closed` | The date is the device's today, or tomorrow from the `day-closed` view | Feel | B1 = the date, B2 = `feel`, B5 = now, B8 to B10 blank | Nothing, unless an old tab still holds a day: then it goes to History and F2:F1000 is blanked in the same request ([page 03](03-tracker-layout.md)) |
| T2 | Feel | `next`, with the check-in's answers | The answers are valid ([page 07](07-api-proposal.md)) | None; every answer may be skipped | Plan | B2 = `plan`; B8 to B10 = the answers sent | Nothing |
| T3 | Plan | `next` | None | None; the sensible range is deferred | Do | B2 = `do` | Nothing |
| T4 | Do | `next` | None | None | Close | B2 = `close` | Nothing |
| T5 | Plan, Do or Close | `back`, with `to` | `to` is an earlier phase, Feel at the earliest | None | `to` | B2 = `to` | Nothing undone |
| T6 | Feel | `cancel` | Every Day cell, F2 to F1000, is blank or 0 | Shown only when no Day cell is colored | New day | B1, B2, B5 and B8 to B10 blank | Nothing |
| T7 | Feel, Plan or Do | `review` | None | Offered only in the `day-left-open` view | Close | B2 = `close` | Nothing |
| T8 | Close | `close` | No Day cell is red or yellow, otherwise 409 `still_open` (05's A1) | Every Close check passes | New day | B1, B2, B5 and B8 to B10 blank; B6 = the closed day, B7 = now | In the same atomic request, the day appended to History and Daily F2:F1000 blanked |

Any other pair, such as `next` from Close or `back` from Feel, answers 400 `invalid_request` and writes nothing; the page never offers it. T6 answers 409 `day_has_marks` when a Day cell holds a color. Close's checks are settled (07's [page 25](../../07-planning/25-daily-cycle-sprint-criteria.md), S009-AC09), for an older day too: no Day cell red or yellow, no write pending or failed, and a fresh read matching the counts. The server repeats the first, because a color set on another device does not move the revision. Close day is final: nothing undoes it, and its History rows remain. No request ever blanks Day cells without appending that day to History in the same request (05).

## What Back keeps

```mermaid
flowchart LR
    b["Back: Do to Plan"] --> p["LifeBuckets B2<br/>do becomes plan"]
    b -. "unchanged" .-> f["Daily column F<br/>plan and done marks"]
    b -. "unchanged" .-> s["Daily column E<br/>Status circles"]
    b -. "unchanged" .-> c["LifeBuckets B8 to B10<br/>the check-in"]
```

*Figure: Back moves only the phase. It writes no Daily cell, so every mark made in a later phase stays.*

- **Plan back to Feel** keeps the plan's marks and the check-in. Feel shows the saved answers, and its Next sends them again, changed or not.
- **Do back to Plan** keeps Do's done marks. Plan shows them, and the user may change any mark there.
- **Close back to Do** keeps everything. Close writes nothing until Close day.
- **Feel back to New day** is `cancel`. It is safe only because nothing was marked yet, so it is refused once a Day cell holds a color.

Back undoes nothing because Plan and Do mark the same Day cells. Pablo settled what Day colors mean on 8 December (page 29's question 2): white is not planned; red, yellow and green are planned and still open; blue is done. "Planned" and "done" apply to Action squares only: Status circles share the tap order but keep their condition meaning, and a circle never means done (02's A-DCY1). Undoing would need earlier values that the tracker does not keep, and many cell writes.

## Marks are not transitions

A color is written by today's `POST /api/tracker/status`, in any phase, with today's check: the cell must still hold the color the page showed, and for a Day cell the open day must still match ([page 23](../23-sprint-006-tracker-specs.md)). A mark checks neither the phase nor the revision, and does not change the revision. Which luckets each phase shows is on [page 01](01-phases-states-and-events.md); the [GUI specs](../gui-specs/README.md) place the color controls.
