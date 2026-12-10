# Daily-cycle correction round: the Close history and the check-in

Pablo decided on 8 and 9 December 2026 that Close day keeps the day before resetting it, and that the check-in's answers are stored in the tracker. He first accepted a dated tab per day ("A tab is fine"), then replaced it in 08's chat on 9 December: "I AM NOT SURE I WANT TO SEE A SPREADSEET WITH 365 Tabs", then "Yes, History tab". This page designs that History tab and the check-in for the [first-pass review](18-daily-cycle-alignment-review.md). Google pages were read on 9 December; nothing was built or run.

```mermaid
flowchart LR
    r["Under the sheet's lock:<br/>fresh read, shown state,<br/>still_open check"] --> b
    subgraph b["One spreadsheets.batchUpdate: all or nothing"]
        direction TB
        h["First close only: create History,<br/>or write its header row"] --> a["Append the day's rows<br/>and one check-in row"]
        a --> f["Blank Daily F2:F1000"] --> e["End the day:<br/>A1:B10, revision + 1"]
    end
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class b ok
```

*Figure: Close day as one request. Google applies a batchUpdate's requests "together atomically", so the reset never happens without the history.*

## One History tab, appended at each Close

- **18 columns, in row 1:** Day · Closed at · Daily's 13 columns in Daily's order · Energy · Moods · Note, as Pablo chose on 9 December (08's UI model page 03). Each Close appends one row per Daily row with an Item ID, holding its Daily values A to M as read (OD-01's numbers for colors), and one check-in row whose Item ID is `Check-in`. Day is the closed day, and Closed at the UTC time.
- **Header names.** Daily's checked names (A to F and I) are fixed; the names for G, H and J to M are copied from the user's own Daily row 1 when History's header is written. Even the code's test fixture orders those columns differently from Pablo's tracker. A header matches when its fixed cells do (A, B, C to H, K, P to R), so renaming an unchecked Daily column never blocks Close.
- **Create or fix.** The server reads the tab titles, IDs and grid sizes once, and History's rows 1 and 2, as 08's page 03 proposes. With no History tab, the same request adds it, 18 columns wide, and writes the header and rows from A1. Otherwise the rows go in with `appendCells`, which "adds new cells after the last row with data", so nothing below is ever overwritten; that is why reading row 2 is enough. If row 1 is blank or different and row 2 is blank, the request first rewrites row 1, fixing Pablo's 15-column precursor as he asked. If row 2 holds data under a different header, the answer is 422 `history_layout`, nothing is written and the day stays open. A grid narrower than 18 columns gets columns added in the same request.
- **Atomic, ordered, once.** The same request then blanks Daily F2:F1000 and writes LifeBuckets A1:B10 with the revision plus 1. Google promises "applied together atomically" ([batchUpdate](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate)), so the history and the reset land together or not at all. A retry after a timeout carries the old revision and gets 409, so a day is never appended twice.
- **No reset without History.** Any request that blanks Day cells appends that day to History in the same request. That includes the silent end of a day left open at the update (04's AC12), which 08 performs in the first `open`, skipping `still_open` and adding no check-in row. If that day is the date being opened, B6 keeps its old value, so today can still open.
- **Guards and failures.** `still_open` (409) and the shown-state check come first. A rejected request changes nothing: 502 `close_incomplete`, and the day stays open. A timeout is 502 `unconfirmed`. Nothing is retried. Close day costs two reads and one write.
- **Scope and containment.** The `spreadsheets` scope already covers this: no new scope, grant or file, and the tracker stays the only store. The structural allowance becomes: create the LifeBuckets tab, create History once, and append rows to History. The server never renames or deletes a tab, and never inserts or deletes rows in Daily or LifeBuckets. It reads History's rows 1 and 2, and only at Close.
- **Growth.** About 85 rows of 18 cells per Close, some 560,000 cells a year, against Google's "up to 20 million cells" ([Drive help](https://support.google.com/drive/answer/37603)). That lasts about 35 years at today's 84 rows, or about 3 at the 1,000-row cap. The server never reads History's data rows, so loading the map stays as fast.

## The check-in lives in rows 8 to 10 of the LifeBuckets tab

Row 8 Energy (1 to 5 or blank), row 9 Moods (the chosen labels joined by ", ", such as `Calm, Tired`) and row 10 Note (up to 280 characters), as 08's UI model page 03 lays them out; 05 and 08 agreed on 9 December. Feel's `next` carries them in the A1:B10 block write, `RAW`, and nothing is logged. At Close they become History's check-in row and B8:B10 are blanked. **v2.1 replaces this check-in** with four 0-to-10 measures and a note in rows 8 to 12, adds reflections below, and widens History to 20 columns ([page 22](22-v2.1-check-in-and-reflections.md)).

## Also from Pablo's answers

- **"Close is close":** `open` refuses a date on or before Last closed day (B6) with 409 `already_closed`.
- **A3 is resolved:** Pablo links a dev copy of his tracker on dev, as 00 relays from 11.

## Feasibility risks for 06

1. On the dev copy, as the runtime identity: does the close land as one edit in version history, both on the first close, which creates History, and later?
2. The first close on the dev copy replaces the 15-column header with the 18 headers, widening the grid if needed, and the next close appends below it. On an existing but empty History tab, the rows must land below the new header, which relies on the request's order.
3. A Note that starts with "=" stays text when sent as a string value. Google separates strings from formulas but does not say so outright.
4. How long a close holds the sheet's lock.
