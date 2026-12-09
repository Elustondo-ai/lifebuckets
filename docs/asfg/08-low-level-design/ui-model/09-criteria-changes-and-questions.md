# Daily cycle model: changes to the criteria, and Pablo's answers

The daily cycle changes how a day opens and closes, so two Sprint 006 criteria no longer describe what LifeBuckets should do. This page proposes their new wording to 04, which owns criteria, and the use case changes to 03. 07 has since built S009-AC01 to AC16 from it ([page 25](../../07-planning/25-daily-cycle-sprint-criteria.md)), for 04 to adopt. It ends with Pablo's answers to its questions.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Not reviewed. 04's [page 14](../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md) and 03's use cases are unchanged until their owners decide.

```mermaid
flowchart LR
    subgraph now["S006-AC06 and AC07 today"]
        n1["No day open"] --> n2["The app opens the<br/>device's date by itself"]
        n3["Close day,<br/>any time"] --> n4["Next visit opens<br/>today by itself"]
    end
    subgraph prop["Proposed"]
        p1["No day open"] --> p2["New day: the user<br/>taps Open today"]
        p3["Close day, from Close,<br/>once checks pass"] --> pb["History rows and Day column<br/>reset, in one request"] --> p4["New day or day-closed;<br/>nothing opens by itself"]
    end
```

*Figure: What changes. Opening becomes a tap, and Close day becomes the end of the Close phase, keeping the day in History.*

## S006-AC06, for 04

- **Replace** its first sentence, "the app opens the current local date": when no day is open, the app shows New day and writes nothing. A day opens only when the user taps Open today, and it opens at Feel.
- **Keep** the rest: the open day is stored in the LifeBuckets tab, stays open across reloads, devices and later dates until Close day, and a Day color is refused when the day shown is no longer the open day.
- **Add**: the phase is stored with the day, and another device resumes at it. A transition from a device whose day, phase or revision is out of date writes nothing and answers 409.
- **Test change**: the fake-clock test must record no write on load. See [page 08](08-test-scenarios.md)'s DC-02, DC-06 and DC-07.

## S006-AC07, for 04

- **Add**: Close day is allowed only from the Close phase, once every check passes.
- **Keep**: it blanks every Day cell below the header, then ends the open day; a failed clear leaves the day open.
- **Replace** "no snapshot is taken": Close day appends the day to a History tab in the same atomic request that blanks the Day column and ends the day, so a failure leaves everything as it was (Pablo's "Yes, History tab", 9 December; 05's [page 20](../../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md)). Nothing else changes apart from the LifeBuckets tab and History.
- **Replace** the last sentence: the next visit shows New day, or `day-closed` if the day was closed today, with every action square white. Nothing opens by itself.

## Smaller changes, for 04

AC08: the saved copy includes the phase, and every event needs a connection. AC09: a date opens a day only when none is open, from 1 day before to 2 days after the server's UTC date. AC12: an unreadable phase or revision is a named problem, `bad_cycle`, and an old tab's open day reads as no day open, closed silently by the first open. AC19: an old page asks for a reload through 410 `reload_needed`. S006-AC15's day steps are retired; S009-AC14, a full day on dev, replaces them. AC01's one structural change becomes: create the LifeBuckets tab, create History once or fix its header while no rows are under it, and append rows to it (05).

## For 03

UC-07 (choose the first open day) becomes opening the day from New day, including the evening before. UC-08 (close the day) takes the Close phase, its checks and `day-left-open`. SC-03 still holds, and now the phase stays put too. SC-07's stale device is answered by the 409 rule; nothing is queued offline, so UC-09 stays out. Page 29's new use cases remain: start the day, check in, work the plan, and now go back to an earlier phase.

## Pablo's answers

All six are settled, by the GUI specs' answers of 8 December and Pablo's "Accept all" to the defaults on 9 December (07's D4).

1. **Back from Feel.** It undoes the opening, and shows only while the day has no marks (GQ-08).
2. **Planning ahead.** The next morning resumes where the evening left off. Pablo added no rule against starting Do early, so the model has none.
3. **An already open day.** Replaced on 9 December: it is closed silently, with no checks, and the app starts at New day ("start the next day from scratch clean"). The first Open today saves it to History first (page 03).
4. **An old day left open.** It must pass the same Close checks.
5. **Offline.** Only the last saved phase shows, read-only.
6. **After Close day.** Close day is final, "close is close": only tomorrow can open, and the day's History rows remain (GQ-09).

Page 29's questions 4 and 5 are answered too. The check-in's answers are saved in the tracker for that day, in LifeBuckets rows 8 to 10 ([page 03](03-tracker-layout.md)), as 05 agreed. Close day appends the day to the History tab in the same atomic request that resets the Day column. For Action squares, white is not planned, red, yellow and green are planned and still open, and blue is done; Status circles share only the tap order and keep their condition meaning (02's A-DCY1). "Not today" writes green, and only red and yellow block Close day ([GQ-06 and GQ-15](../gui-specs/11-open-questions.md)). The Assistant bar waits for a later sprint. Nothing here waits on Pablo or 05; Pablo's precursor History tab is fixed by the first close, as he asked. 06 still has to try Close day's batch on the dev copy and check prod's History tab.
