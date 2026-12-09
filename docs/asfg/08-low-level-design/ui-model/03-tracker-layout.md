# Daily cycle model: the LifeBuckets tab

The tracker's LifeBuckets tab is where LifeBuckets keeps its own notes about the spreadsheet. Today it holds one row: "Open day" in A1 and the date in B1 ([page 25](../25-sprint-006-tracker-data-and-storage.md)). The daily cycle adds nine rows below it, in the same label-and-value shape, so a person reading the sheet sees what LifeBuckets stores: six for the cycle and three for the day's check-in. The transitions that write these cells are on [page 02](02-transitions-and-back.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for the check-in, whose place 05 agreed, and the History tab, fixed from Pablo's precursor (05's [page 20](../../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md)). Not reviewed; nothing is built.

```mermaid
flowchart LR
    old["Old tab<br/>A1 Open day, B1 date<br/>rows 2 to 10 blank"] -- "read: revision 0,<br/>no day open" --> mem["Cycle state<br/>in the server"]
    mem -- "first transition writes<br/>A1:B10 in one request" --> new["New tab<br/>ten labelled rows"]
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
| 8 | Energy | The check-in's energy | A whole number from 1 to 5; blank when skipped | T2; cleared by T1, T6 and T8 |
| 9 | Moods | The check-in's moods | Any of the six fixed labels, Calm, Happy, Tired, Anxious, Sad and Irritated, in that order, joined by ", ", such as `Calm, Tired`; blank when none | T2; cleared by T1, T6 and T8 |
| 10 | Note | The check-in's note | Text of up to 280 characters; blank when empty | T2; cleared by T1, T6 and T8 |

*Table: The ten cells. The server writes them all with `valueInputOption=RAW`, so Sheets keeps the text as written, as it does for B1 today. A note that starts with "=" stays text, never a formula.*

Opened at tells whether a day was opened before its date, for page 29's planning ahead. Last closed day and Closed at let New day say "closed at 22:41" and offer tomorrow (storyboard screen 8). Rows 8 to 10 hold the check-in because Pablo decided on 9 December that what the user gives during a day is saved in the tracker for that day (07's [page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)). They belong to the open day: T1 and T6 blank them, and Close day moves them into History's check-in row. Rows 11 and below stay free.

## Reading

- The one `values:batchGet` reads `Daily!A1:M1000` and `LifeBuckets!A1:B10` instead of `A1:B1`.
- A1 must read "Open day", as today. A2 to A10 must read the labels above, or all be blank (the old layout); A8 to A10 alone may also be blank, as 05 accepts. Anything else answers 422 `layout_changed`.
- B1 keeps today's rules: blank, `YYYY-MM-DD` text, or a date cell; otherwise 422 `bad_open_day`.
- B2 is trimmed, with case ignored. With the labels in place, a day open with B2 blank reads as `plan`. B2 is ignored when B1 is blank. Any other text answers the new 422 `bad_cycle`.
- B3 reads 0 when blank. A value that is not a whole number of 0 or more answers 422 `bad_cycle`.
- B4 to B7 are shown only. An unreadable value reads as unknown, never as an error.
- B8 to B10 are the check-in. An unreadable value, such as 7 in B8 or an unknown mood, reads as not answered, never as an error, and is written back as read until T1, T2, T6 or T8 replaces it.

## The History tab

Close day keeps the day by appending it to the History tab, as Pablo chose on 9 December ("Yes, History tab"). His tracker already has one, a precursor holding only a 15-column header, and he asked to fix it rather than rename it. Row 1 becomes 18 headers: Day, Closed at, Daily's 13 headers A to M in Daily's order, then Energy, Moods and Note. Eleven are fixed: A Day, B Closed at, C to H and K the seven Daily names the server checks (Item ID, Category, Bucket, Sub-bucket, Status, Action Status - Day, Current Focus), and P to R Energy, Moods and Note. The other six are copied from the user's own Daily row 1 when the header is written, so each tracker keeps its own names.

- Each close appends one row per Daily row with an Item ID, copying Daily's A to M as stored, and one row whose Item ID is `Check-in`, with B8 to B10 in the last three columns. Day is the closed day and Closed at is UTC. Text goes in as string values, never formulas.
- At Close the server reads History's rows 1 and 2, and its grid size. With no tab, the request creates it and writes the header and rows from A1. On an existing tab, rows always go in with `appendCells`, after the last row with data, so nothing is overwritten. If row 1's fixed cells differ, or row 1 is blank, and row 2 is blank, the same request first widens a grid narrower than 18 columns, then rewrites row 1 in full, which fixes Pablo's precursor with no manual step. If they differ and row 2 holds data: 422 `history_layout`, and nothing is written. Renaming an unchecked Daily column never blocks Close. Row 2 is not an exact emptiness test, but with `appendCells` the worst case is a relabelled row 1, never lost data.
- The server never reads History below row 2, and never renames or deletes a tab. At about 560,000 cells a year, Google's 20-million-cell limit lasts some 35 years at today's 84 rows, or 3 at the 1,000-row cap. 05 agreed this on 9 December; 06 checks that rows land right below a header rewritten in the same request.

## Migration from the A1:B1 tab

- An old tab, with A2 to A10 blank, reads as revision 0 and as no day open, even when B1 holds a day. Pablo decided on 9 December that a day left open at the switchover is closed silently, with no checks and no Close screen, so the next day starts clean ([page 29](../29-daily-cycle-phases-and-rules.md)).
- The first `open` (T1) closes it for real, in Close day's single request: that day goes to History with Closed at = now and no Check-in row, F2:F1000 is blanked, and the new block gets Last closed day = that day. If that day is the one being opened, B6 stays as it was, so `already_closed` cannot lock today out on release day. A read still never writes; 05 agreed this on 9 December.
- Every transition writes the whole block `LifeBuckets!A1:B10`, labels included, in one request. The labels come out unchanged on a new tab, and are added on an old one, so the first open upgrades it.
- Linking a tracker without a LifeBuckets tab creates it with all ten labels and revision 0.
- A person may still edit the tab by hand, as today. Clearing B1 ends the day without blanking the Day column; editing B2 moves the phase. Both are read as stored. A hand edit leaves the revision alone, but the guard on [page 05](05-devices-and-offline.md) compares the day and phase too, so it still refuses a device that showed the old values.
