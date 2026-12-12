# SC-01 Start the day on a phone

The user opens LifeBuckets in the morning to start a new day calmly. They open it with one tap, see what they should know about today, say briefly how they are arriving, and then look at their whole life before planning.
Illustrates [UC-12 Start the day](02-use-cases.md), [UC-13 Check in](02-use-cases.md) and [UC-02 Review the life map](02-use-cases.md) in the [system model](01-system-model.md). **Status:** this is GUI v2.1, which Pablo approved on 10 December 2026, built in Sprint 010 and on dev. Under SPRINT-012, a new user first registers and starts locally ([page 19](19-sprint-012-register-and-connect.md)). The September version of this page, the built map seen at once, is in Git at `f21ce92`.

| 1 · Before opening | 2 · Awareness | 3 · Feel | 4 · Overview |
| --- | --- | --- | --- |
| <img src="../08-low-level-design/gui-specs/v2/images/01-before-opening.png" width="150" alt="MOCKUP v2.1. Before opening: today's date, the day not open yet, and Open today"> | <img src="../08-low-level-design/gui-specs/v2/images/02a-awareness-summary.png" width="150" alt="MOCKUP v2.1. Awareness: What should I know about today?, Time-critical today: nothing in your tracker, In poor condition now: 6 areas have a red status, A-Life 2, B-Things 3, C-Work 1, then Show the 6 areas, Undo opening and Continue: Feel"> | <img src="../08-low-level-design/gui-specs/v2/images/03-feel.png" width="150" alt="MOCKUP v2.1. Feel: How am I arriving today?, Energy 4 of 10, Mood 6 of 10, Stress and Motivation not set, In your own words with a small microphone, then Start planning"> | <img src="../08-low-level-design/gui-specs/v2/images/04a-overview-before.png" width="150" alt="MOCKUP v2.1. Whole-life overview before planning: every category with its circles and white squares, and a color key"> |

*Figure: MOCKUPS by 08 Detailed Design for GUI v2.1, with one set of sample data; not the live app. Every screen shares the menu, the sync chip and the assistant's round microphone in the bottom bar.*

## Setting

- **Actors:** the user; their tracker in Google Sheets, read and written by the LifeBuckets server; Firebase Authentication. The Assistant answers only if asked.
- **Trigger:** the user opens the app in the morning.
- **Preconditions:** a tracker is linked, yesterday was closed, so no day is open, and the phone is online.

## Main flow

1. The user signs in. With no day open, the page shows today's date, "not open yet" and Open today. Nothing is written, however often it loads.
2. The user taps Open today. The tracker now holds today as the open day, in its first phase, and the steps bar reads Opening · Plan · Do · Close.
3. Awareness asks "What should I know about today?". It says plainly that nothing is time-critical, because no deadline source exists yet, and counts the areas in poor condition: "6 areas have a red status". "Show the 6 areas" lists each under its category, with no invented reason or ranking. Red is a poor condition, not a deadline.
4. The user taps Continue: Feel, which writes nothing. Feel asks "How am I arriving today?". They set Energy to 4 of 10 and Mood to 6, leave Stress and Motivation not set, and say a few words into the field's small microphone.
5. Start planning saves the check-in with the day and moves to Plan. An unset slider saves nothing, and words alone would have been enough.
6. Plan opens with the whole-life overview: every category's circles and squares, all squares white before planning, and a color key. Planning continues in [SC-10](18-scenario-plan-the-day.md).

## Alternatives and failures

- **Undo opening**, on Awareness, ends the day while no Day cell holds a color, and is not offered afterwards.
- **An older day still open:** the page names it and how long ago. Today can't open until it is closed, and missed days are never created ([UC-11 (h)](16-tracker-sheet-life-map.md)). A day open from before the update ends silently at the first Open today, goes to History, and today starts clean.
- **Today already closed:** the page shows Closed, with its time, and offers only tomorrow. Close is final.
- **Looking elsewhere:** once the day is open, the menu opens any screen, such as the tree, as a view with Return. A view writes no phase event, and in the Opening group its rows are read-only. Before opening, the menu shows no tree.
- **Another device moved on, or offline:** a phase event answers "Your tracker changed elsewhere." and shows the stored phase. Phase events always need a connection.

## Observable outcome

The tracker holds today's date, its phase and the check-in values that were set. No Daily cell has changed yet, and nothing on these screens ranked or invented urgency.
Commitments shown: DCY-PHASES, DCY-OPEN-BY-TAP and DCY-OLDER-DAY; criteria S009-AC01, AC02, AC05, AC12 and AC16 on 04's [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), which describe the Sprint 009 version. 04 is updating them for v2.1.
