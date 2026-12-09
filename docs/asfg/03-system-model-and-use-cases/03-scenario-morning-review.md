# SC-01 Start the day on a phone (proposed)

The user opens LifeBuckets in the morning to start a new day calmly. They open it with one tap, see what is urgent, say briefly how they feel, and then plan the day on the full map.
Illustrates the proposed [UC-12 Start the day](02-use-cases.md), [UC-13 Check in](02-use-cases.md) and [UC-02 Review the life map](02-use-cases.md), now shown in full only in Plan, in the [system model](01-system-model.md). **Status: not built.** It is the daily cycle as Pablo decided it on 8 and 9 December 2026, a proposed sprint (placeholder SPRINT-009). Until it ships, the built app still opens straight onto the full map, as this page's September version described; that version is in Git at `f21ce92`.

| 1 · New day | 2 · Feel | 3 · Check-in | 4 · Plan |
| --- | --- | --- | --- |
| <img src="../08-low-level-design/gui-specs/images/03-new-day.png" width="150" alt="MOCKUP. New day: the date Tuesday, Dec 8, the chip New day · not open yet, an Assistant card, a Before 10:00 commitments card and a dark Open today button"> | <img src="../08-low-level-design/gui-specs/images/05-feel.png" width="150" alt="MOCKUP. Feel: steps bar Feel, Plan, Do, Close; Commitments today; Urgent in your tracker with three red Status luckets; Back and Next: Check in"> | <img src="../08-low-level-design/gui-specs/images/06-check-in.png" width="150" alt="MOCKUP. Check-in: How are you today?, Energy 1 to 5, Mood chips and an optional note, with Back and Next: Plan"> | <img src="../08-low-level-design/gui-specs/images/07-plan.png" width="150" alt="MOCKUP. Plan: the full map with white Action squares, a count of planned luckets, and Next: Do"> |

*Figure: MOCKUPS by 08 Detailed Design, static HTML at 390 px, 8 December 2026; not the live app, with sample data. In this sprint the Assistant card and bar are deferred, and the commitments cards stay hidden until a source exists.*

## Setting

- **Actors:** the user; their tracker in Google Sheets, read and written by the LifeBuckets server; Firebase Authentication.
- **Trigger:** the user opens the app in the morning.
- **Preconditions:** a tracker is linked, yesterday was closed, so no day is open, and the phone is online.

## Main flow

1. The user signs in as today. The app reads the tracker and, with no day open, shows New day: "Tuesday, Dec 8", the chip "New day · not open yet" and Open today. Nothing is written, however often the page loads.
2. The user taps Open today. The tracker now holds 8 December as the open day, at Feel, and the steps bar shows Feel · Plan · Do · Close.
3. Feel lists every lucket whose Status is red, read-only and never trimmed. The user taps Next.
4. The check-in asks for energy from 1 to 5, mood chips and an optional note; every question may be skipped. Next saves the answers in rows 8 to 10 of the tracker's LifeBuckets tab and moves to Plan.
5. Plan is the only phase with the full map: categories open to buckets and sub-buckets, every Action square starts white, and a count shows planned luckets by color. A tap steps a square from white to yellow, green, then blue; a long press opens the palette.
6. Next moves to Do, which lists only the planned luckets.

## Alternatives and failures

- **An older day is still open:** New day names it and how long ago. Today can't open until that day is closed, and missed days are never created ([UC-11 (h)](16-tracker-sheet-life-map.md)).
- **A day still open from before the update:** the page shows New day, and Open today ends that day silently, sends it to History and starts today clean.
- **Today was already closed:** the page shows Closed, with its time, and offers only tomorrow. Close is final.
- **Back from Feel** cancels the opening while no Day cell holds a color, and is not offered afterwards.
- **Another device moved on:** a move answers "Your tracker changed elsewhere." and the page shows the stored phase. A double tap is refused the same way, and a busy mark takes no second tap.
- **Offline on a trusted device:** the saved phase shows read-only with its load time, and Open today waits for a connection.

## Observable outcome

The tracker holds today's date, its phase and the check-in answers. No Daily cell changes before the user marks luckets in Plan. Nowhere but Plan shows the full map; the other phases show only luckets that are not white.
Commitments shown: DCY-PHASES, DCY-OPEN-BY-TAP, DCY-BACK-KEEPS and DCY-OLDER-DAY; criteria S009-AC01, AC02, AC05, AC07, AC12 and AC16 on 04's [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md) (`c701b4a6ec26`), which Pablo approves at the sprint start.
