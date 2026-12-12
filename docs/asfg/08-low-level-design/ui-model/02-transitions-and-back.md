# Daily cycle model: transitions, guards and Back

Every move between phases is one transition. The server checks it and writes it to the tracker's LifeBuckets tab in a single request, after a fresh read under the sheet's lock. This page lists all eight transitions. The names come from [page 01](01-phases-states-and-events.md), the cells from [page 03](03-tracker-layout.md), and the write itself is on [page 04](04-writing-a-transition.md). Steps, views and color marks are not transitions.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's choices of that day ([decisions](../gui-specs/v2/06-decisions.md)): the check-in's five cells, reflections, where Back lands, the queue before Close, and the color rules. Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): T6 also waits for no outcome, T8 resets only after a verified copy, and Not today writes white with its outcome ([page 20](20-not-today-outcomes.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

## Transition table

Every transition has one guard in common: the open day, phase and revision that the device showed must still be what the tab holds. Otherwise the server writes nothing and answers 409 `changed`. The table lists only the other guards. Every transition also adds 1 to the revision (B3) and stores the time in Changed at (B4). The check-in's cells, B8 to B12, are written back as they were unless the table says otherwise.

| # | From | Event | Server guard | Page guard | To | LifeBuckets tab | Elsewhere |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | New day | `open`, with a date | No day is open; the date is real and from 1 day before to 2 days after the server's UTC date; it is after Last closed day (B6), otherwise 409 `already_closed` | The date is the device's today, or tomorrow from the `day-closed` view | Feel, on Awareness | B1 = the date, B2 = `feel`, B5 = now, B8 to B12 blank | Nothing, unless an old tab still holds a day: then it goes to History and F2:F1000 is blanked in the same request ([page 03](03-tracker-layout.md)) |
| T2 | Feel | `next`, with the check-in | The answers are valid ([page 07](07-api-proposal.md)) | None; every slider and the note may be left unset | Plan, on the overview | B2 = `plan`; B8 to B12 = the answers sent | Nothing |
| T3 | Plan | `next` | None | None; the sensible range is deferred | Do | B2 = `do` | Nothing |
| T4 | Do | `next` | None | None | Close | B2 = `close` | Nothing |
| T5 | Plan, Do or Close | `back`, with `to` | `to` is an earlier phase, Feel at the earliest | None | `to` | B2 = `to` | Nothing undone |
| T6 | Feel | `cancel` | Every Day cell, F2 to F1000, is blank or 0, and no reflection or outcome is kept, since blanking one would lose it with no copy | Shown only when no Day cell is colored and no reflection or outcome is kept | New day | B1, B2, B5 and B8 to B12 blank | Nothing |
| T7 | Feel, Plan or Do | `review` | None | Offered only in the `day-left-open` view | Close | B2 = `close` | Nothing |
| T8 | Close | `close` | No Day cell is red or yellow, otherwise 409 `still_open` (05's A1); a white square with an outcome passes | Every Close check passes, the queue first | New day | B1, B2, B5 and B8 to B12 blank; B6 = the closed day, B7 = now | From SPRINT-012, only after a verified copy in the History folder: Daily F2:F1000 and LifeBuckets A14:D1012 blanked, and no History row ([page 17](17-close-with-a-copy.md)) |

Any other pair, such as `next` from Close or `back` from Feel, answers 400 `invalid_request` and writes nothing; the page never offers it. T6 answers 409 `day_has_marks` when a Day cell holds a color, or a reflection or outcome is kept; the page also hides Undo opening while either waits in the queue. A reflection still queued at a cancel is refused later, because its open day no longer matches, and stays on the phone as Not saved. Close's checks hold for an older day too: no Day cell red or yellow, the queue empty with its last batch answered ([page 05](05-devices-and-offline.md)), and a fresh read matching the counts. Close day sends a waiting queue first, then reads, then checks. The server repeats the first check, because a color set on another device does not move the revision. Close day is final, and its copy remains. No request ever blanks Day cells without a verified copy of that day ([page 18](18-close-recovery.md)).

## What Back keeps

```mermaid
flowchart LR
    b["Back: Do to Plan"] --> p["LifeBuckets B2<br/>do becomes plan"]
    b -. "unchanged" .-> f["Daily column F<br/>plan and done marks"]
    b -. "unchanged" .-> s["Daily column E<br/>Status circles"]
    b -. "unchanged" .-> c["LifeBuckets B8 to B12<br/>the check-in"]
    b -. "unchanged" .-> q["The device's queue<br/>of marks"]
```

*Figure: Back moves only the phase. It writes no Daily cell and leaves the queue alone, so every mark made in a later phase stays.*

- **Plan back to Feel** keeps the plan's marks and the check-in. The Back button lands on the check-in, Feel's last step; the steps bar lands on Awareness, its first. Feel's Next sends the answers again, changed or not.
- **Do back to Plan** keeps Do's done marks and lands on the end of detailed thinking's list, where Start Do is. Plan shows the marks, and the user may change any of them there.
- **Close back to Do** keeps everything. Close writes nothing until Close day.
- **Feel back to New day** is `cancel`, from Awareness. It is safe only because nothing was marked or written yet, so it is refused once a Day cell holds a color or a reflection is kept.

Back undoes nothing because Plan and Do mark the same Day cells, and undoing would need earlier values that the tracker does not keep.

## Marks are not transitions

The 8 December rule stands, and v2.1 changes no color's meaning. For Action squares, white is not planned; red, yellow and green are planned and still open; blue is done. Status circles share only the tap order and keep their condition meaning (02's A-DCY1): a blue circle is the best condition, never done (choice 6). Planning keeps the square, with no Concern or Act (choice 1). Done, in Do or Close, and Done for today write blue; Not today writes white and records its outcome, and Still to do today restores the earlier color (D5, [page 20](20-not-today-outcomes.md)); a reflection writes no color, and its text is kept for the day ([page 03](03-tracker-layout.md), choice 2).

A mark keeps today's check: the cell must still hold the color the page showed, and a Day cell's open day must still match ([page 23](../23-sprint-006-tracker-specs.md)). It checks neither the phase nor the revision, and does not change the revision. In v2.1 marks and reflections queue on the device and go in batches ([page 07](07-api-proposal.md)); the [GUI specs](../gui-specs/README.md) place the controls.
