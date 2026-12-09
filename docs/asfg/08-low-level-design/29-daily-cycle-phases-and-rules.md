# The daily cycle: phases, rules and decisions

This page states the daily cycle that the [storyboard](28-daily-cycle-storyboard.md) draws. A LifeBuckets day moves through five phases: New day, Feel, Plan, Do and Close. Each phase asks less of the user than a full map, except Plan, which is deliberately the thinking step.
**Status.** ASFG-08's proposal of 8 December 2026, based on Pablo's spoken description. Updated on 9 December with his answers to every question below, as 00 relayed them; 07 records his words on its pages [24](../07-planning/24-daily-cycle-sprint-proposal.md) and [26](../07-planning/26-daily-cycle-sprint-open-items.md). It is not reviewed and changes no criterion by itself.

## Phases

| Phase | Purpose | The screen shows | The user leaves by |
| --- | --- | --- | --- |
| New day | Start calmly; no day is open | Today's date and Open today, with no map. The Assistant's message and commitments come in a later sprint | Open today |
| Feel | Get grounded before planning | Luckets with a red Status, read-only, then the check-in, asked by default | Continue to Plan; every question can be skipped |
| Plan | Choose what to attend today | The whole map, the only phase that shows it. Action squares start white; a counter shows the planned luckets | Continue to Do |
| Do | Work through the plan | Only the luckets whose Action square isn't white, in map order, with their Current Focus | Continue to Close |
| Close | Confirm nothing is left over | Planned, done and still-open counts, the checks, and Close day | Close day, once every check passes |

## Rules

1. **One open day.** At most one day is open at a time. It stays open across reloads, devices and later dates until the user closes it, as today (03's SC-03).
2. **Opening.** A day opens only when the user taps "Open today" on New day, never by itself (Pablo, 8 December).
3. **A day left open.** If the open day is earlier than today, New day says so and how old it is, and offers to close it or go back to it. Today can't open until that day is closed, and it must pass the same checks to close.
4. **Going back.** While a day is open, the user can return to any phase already visited. The current phase is saved with the day, so another device resumes at the same phase.
5. **Closing.** Close day is enabled only when every check passes and no Action square is red or yellow. In one request, it adds the day's rows, each with the date, to the History tab, resets every Action square to white and ends the day. If the request fails, nothing changes and the day stays open. Close is final: it can't be undone, and the backup remains.
6. **Planning ahead.** After Close day, the Closed page offers to open tomorrow early. A day planned ahead resumes at the phase where it was left.
   **The switchover.** A day still open from before this update is an anomaly. The app shows New day, and the first Open today closes that day silently, with no checks: it appends that day to History, with no check-in row, and clears the Day column, so the new day begins clean (Pablo, in 08's chat; [UI model page 06](ui-model/06-what-opens-on-load.md)).
7. **The map.** The whole map shows only in Plan. New day and Closed show none. Feel lists red-Status luckets, read-only. Do shows only luckets whose Action square isn't white, and Close lists only the red and yellow ones, still open.
8. **Colors.** A white Action square is not planned; red, yellow or green is planned and still open; blue is done. A tap moves it white, yellow, green, then blue, and red comes only from the palette for now. Status circles step in the same order but keep their meaning, the lucket's condition, and never mean done (02's A-DCY1).

```mermaid
flowchart LR
    app["The user opens<br/>the app"] --> q1{"Is a day open?"}
    q1 -- no --> q0{"Was today<br/>closed?"}
    q0 -- yes --> cl["Closed: offers<br/>only tomorrow"]
    q0 -- no --> nd["New day: today"]
    q1 -- yes --> q2{"Which day?"}
    q2 -- "today, or tomorrow<br/>planned ahead" --> ph["Resume its saved phase:<br/>Feel, Plan, Do or Close"]
    q2 -- "an older day" --> late["New day: close the older<br/>day first, or go back to it"]
```

*Figure: Which page opens. The saved open day and its phase decide it, never the clock alone.*

**Stored in the tracker (proposal).** The LifeBuckets tab holds the open day, its phase and a revision in rows 1 to 7, and the check-in's energy, moods and note in rows 8 to 10 ([UI model page 03](ui-model/03-tracker-layout.md)). Everything the user gives during a day is saved in the tracker for that day, which always represents the current day. Close day's backup goes in one History tab in the same tracker: the day's rows and check-in, each with the date. Pablo chose this over one tab per day or one file per day, which the server can't own: "Yes, History tab". 05 redesigns the details on its [page 20](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md).
**Criteria this changes.** S006-AC06 opens the date by itself, and rule 2 replaces that with a tap. S006-AC07 blanks the Day column with no snapshot; rule 5 adds checks and a backup, reversing DCY-CLEAR-NO-SNAPSHOT. The day steps of S006-AC15 are retired. 04's [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md) states S009-AC01 to AC20, which replace them.
**For 03, in the sprint align.** UC-02 becomes Plan, the only phase with the whole map. UC-07 and UC-08 take on rules 2, 3 and 5, including the backup. New use cases: start the day, check in, work the plan, and go back. SC-01 becomes New day, then Feel.

## Questions for Pablo, all answered on 8 and 9 December

1. Where commitments come from: no source yet, so their cards stay hidden until one exists (GQ-10).
2. Planning colors: rule 8. Close's "Not today" writes green, and only red and yellow block Close day (the GUI specs' [GQ-06 and GQ-13 to GQ-15](gui-specs/11-open-questions.md)).
3. Planning ahead and gaps: a day planned ahead resumes where it was left, and after Close only tomorrow can open. 07's S009-AC05 and AC10 draft the rest, including the date window.
4. The check-in: kept, asked by default after Open today, with every question skippable and no setting to turn it off ("as it is"). Its answers are saved in the tracker for that day, in LifeBuckets rows 8 to 10, as 05 agreed. Whether the Assistant may read them waits with the Assistant.
5. Close's checks and snapshot: rule 5. 07's S009-AC09 drafts the checks: no red or yellow square, no pending or failed write, and a fresh read that matches the counts.
6. A lucket's time of day, for Do's order: deferred. Do follows map order.
7. The sensible range in Plan and the Assistant's morning message: deferred. The Assistant bar and cards wait for a later sprint.
