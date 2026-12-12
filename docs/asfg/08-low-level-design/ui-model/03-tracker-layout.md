# Daily cycle model: the LifeBuckets tab

The tracker's LifeBuckets tab is where LifeBuckets keeps its own notes about the spreadsheet. Before the daily cycle it held one row: "Open day" in A1 and the date in B1 ([page 25](../25-sprint-006-tracker-data-and-storage.md)). The cycle adds rows below it, in the same label-and-value shape, so a person reading the sheet sees what LifeBuckets stores. In v2.1 there are six for the cycle, five for the day's check-in, and a Reflections heading with one row per reflection under it. The transitions that write these cells are on [page 02](02-transitions-and-back.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for the check-in and the History tab (05's [page 20](../../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md)). Updated on 10 December for v2.1, on Pablo's choices 5 and 2 ([decisions](../gui-specs/v2/06-decisions.md)): five check-in cells, reflections in rows 14 to 1012, a 20-column History, and how Sprint 009's cells migrate, as 05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md) records them. Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): columns C and D beside each reflection hold Not today's outcome ([page 20](20-not-today-outcomes.md)), the read widens to A1:D1012, and Close day no longer writes History ([page 17](17-close-with-a-copy.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
flowchart LR
    old["A1:B1 tab<br/>production today"] -- "read: no day open" --> mem["Cycle state<br/>in the server"]
    s9["Sprint 009's A1:B10<br/>dev trackers only"] -- "read: old sliders not set,<br/>the note kept" --> mem
    mem -- "first transition writes<br/>A1:B13 in one request" --> new["v2.1 tab: thirteen<br/>labelled rows, then reflections"]
    new -- "every later read" --> mem
```

*Figure: Migration happens on the first transition, not on a read. Reading the tracker never writes to it.*

## Layout

| Row | A: label | B: value | Format | Written by |
| --- | --- | --- | --- | --- |
| 1 | Open day | The open day | `YYYY-MM-DD` text; blank when no day is open | T1, T6, T8 |
| 2 | Phase | The phase of the open day | `feel`, `plan`, `do` or `close`; blank when B1 is blank | Every transition |
| 3 | Revision | Counts the cycle writes, for conflicts | A whole number, 0 or more | Every transition, plus 1 |
| 4 | Changed at | The time of the latest cycle write | UTC text, `YYYY-MM-DDTHH:MM:SSZ` | Every transition |
| 5 | Opened at | When the open day was opened | UTC text; blank when no day is open | T1; cleared by T6 and T8 |
| 6 | Last closed day | The day the latest Close day ended | `YYYY-MM-DD` text | T8 |
| 7 | Closed at | When that Close day happened | UTC text | T8 |
| 8 to 11 | Energy, Mood, Stress, Motivation | The check-in's four sliders | A whole number from 0 to 10, as the GUI specs and 05 agree; blank when not set | T2; cleared by T1, T6 and T8 |
| 12 | Note | The check-in's words, typed or dictated | Text of up to 280 characters as sent; read as stored; blank when empty | T2; cleared by T1, T6 and T8 |
| 13 | Reflections | Blank: the heading for the rows below | None | Every transition, as a label |
| 14 to 1012 | An Item ID | B: that item's reflection for the open day. C: "Not today" or blank. D: the Day cell's value before Not today. Optional labels C13 "Outcome" and D13 "Before" | B: text of up to 1,000 characters. C and D: only while the square is white ([page 20](20-not-today-outcomes.md)) | The batch route; A to D blanked by T8 |

*Table: The cells. The server writes them all with `valueInputOption=RAW`, so text that starts with "=" stays text, never a formula.*

Opened at tells whether a day was opened before its date. Last closed day and Closed at let New day say "closed at 22:41" and offer tomorrow. Rows 8 to 12 hold the check-in because Pablo decided on 9 December that what the user gives during a day is saved in the tracker for that day. On 10 December he replaced Sprint 009's energy from 1 to 5 and six moods with four optional sliders, and words or voice alone are enough (choice 5). The check-in and the reflections belong to the open day, and Close day moves them into History.

## Reading

- The one `values:batchGet` reads `Daily!A1:M1000` and `LifeBuckets!A1:D1012`.
- A1 must read "Open day". A2 to A13 must read the v2.1 labels above, or Sprint 009's (A8 Energy, A9 Moods, A10 Note, with A11 to A13 blank), or all be blank, the old layout. A8 to A13 alone may also be blank. Anything else answers 422 `layout_changed`.
- B1 to B7 keep Sprint 009's rules: `bad_open_day` for B1, `bad_cycle` for B2 and B3, and B4 to B7 shown only, unknown when unreadable.
- B8 to B11: a whole number on the scale is the answer. Anything else reads as not set, never as an error, and is written back as read until T1, T2, T6 or T8 replaces it. B12 is the note, read as stored, even past 280 characters after the migration below. If an Item ID appears twice in rows 14 and below, the first row wins.
- **Sprint 009's cells** are on dev trackers only, because production still runs release 1. Their Energy, from 1 to 5, and Moods read as not set, because the scales differ, and their Note reads as the note. The next transition writes the v2.1 block and puts any old answers before the note, such as "Energy 3 of 5 · Calm, Tired · …", so nothing is lost.

## The History tab

From SPRINT-012 Close day writes no History row: it saves a copy of the whole Sheet ([page 17](17-close-with-a-copy.md)), and History and History-Legacy tabs are never touched again (D3). The rules below record Sprint 010's close. It kept the day by appending it to the History tab ("Yes, History tab", 9 December). In v2.1 row 1 holds 20 headers: Day, Closed at, Daily's 13 headers in Daily's order, then Energy, Mood, Stress, Motivation and Note. Fourteen are fixed: A Day, B Closed at, the seven Daily names the server checks (C to H and K), and P to T; Sprint 009 checks twelve, not the eleven its page said. The other six are copied from the user's own Daily row 1, so each tracker keeps its own names.

- Each close appends one row per Daily row with an Item ID, copying Daily's A to M as stored, with that item's reflection in Note (T), and one `Check-in` row with B8 to B12 in the last five columns. A reflection whose Item ID has left Daily gets a row with Day, Closed at, Item ID and Note only. The same request writes A1:B13 and blanks A14:B1012. Text goes in as string values, never formulas.
- At Close the server reads History's rows 1 and 2, and its grid size. With no tab, the request creates it and writes the header and rows from A1. Otherwise rows always go in with `appendCells`, so nothing is overwritten. If row 1's fixed cells differ, or row 1 is blank, and row 2 is blank, the same request first widens the grid to 20 columns and rewrites row 1, which fixes production's 15-column precursor. If they differ and row 2 holds data, the answer is 422 `history_layout`, and nothing is written.
- **Sprint 009's History:** a tab holding rows under the 18-column header answers `history_layout`, so its rows are never relabelled, and renaming it once lets the next close create a fresh one. On dev that is a test step; if Sprint 009 reaches production first, it falls on Pablo's real tracker, so that release order is his decision.
- At 20 columns History grows by about 620,000 cells a year, so Google's 20-million-cell limit lasts some 32 years at today's 84 rows, or under 3 at the 1,000-row cap. The server never reads History below row 2.

## Reflections, and the A1:B1 tab

- **Reflections** (choice 2) write no color; only Done for today writes blue. The text goes through the queue and the batch route as a change of its own, with the text shown, the text wanted and the open day ([page 07](07-api-proposal.md)). A new one takes the first row from 14 whose A is blank; clearing the text blanks only B, and a row is free again once B, C and D are all blank. A change for a day no longer open is refused, and its text stays on the phone, marked Not saved, until the user keeps or discards it. No Daily column is added.
- **An old A1:B1 tab**, with A2 to A13 blank, reads as revision 0 and as no day open, even when B1 holds a day. The first `open` closes that day silently. Until SPRINT-012 that meant History rows with no Check-in row; from SPRINT-012 it is a copy made as Close day makes one, with no `still_open` check, and a user linked without a folder first gets 409 `folder_needed` (05's page 27). F2:F1000 is blanked, and Last closed day = that day, unless it is the day being opened. A read never writes. Linking a tracker without a LifeBuckets tab creates it with all thirteen labels.
- Every transition writes the whole block `LifeBuckets!A1:B13`, labels included, in one request; only Close day touches the reflections. A person may still edit the tab by hand: clearing B1 ends the day without blanking the Day column, and editing B2 moves the phase. Both are read as stored, and the guard on [page 05](05-devices-and-offline.md) still refuses a device that showed the old values.
