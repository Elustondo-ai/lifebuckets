# Daily cycle: does the one-request Close day need a proof of concept?

Pablo replaced the dated backup tab with one **History** tab. In 05's [page 20](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md) and 04's AC17 on [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), Close day is a single `spreadsheets.batchUpdate`. History has 18 columns: Day, Closed at, Daily's 13 columns, Energy, Moods and Note. Each close appends one row per Daily item and one check-in row, blanks the Day cells and ends the day.
On the first close, the request creates History. If a History tab exists with no data rows, it rewrites row 1 instead, widening the grid if needed. Pablo chose to adopt his existing 15-column History tab and fix it that way (00 relays). Data under a different header answers 422 `history_layout`, and a red or yellow Day cell answers 409 `still_open`.
This page records ASFG-06's decision of 8 December 2026 (9 December UTC), updated the same day. Pages read, uncommitted: 05's page 20 (`900fd0fc44fb`) and 04's page 16 (`c701b4a6ec26`). Nothing was run.

## Decision: no separate proof of concept

- **The core claim is documented, not experimental.** Google says a batchUpdate's requests are "applied together atomically" (05's citation, *documents report*). With the lock and the revision, the reset never happens without the History rows. The simulated tracker checks that the server sends one request, in order (DC-21, AC17).
- **Version history cannot prove atomicity.** Sheets groups its history by time and editor (*inferred*), which answers 05's first risk. AC14 asks the right question: what changed, not how many edits.
- **What only real Google can show** is whether it accepts the header fix, the append, the blanking and the block write as one batch, and where the rows land. Rows landing under the new header rely on requests applying in order (05's second risk; *not re-checked*). All of it shows at the first Close day on the dev copy, whose History has exactly that 15-column header with no data rows. If it fails, 09 rebuilds one request; the route, lock, revision and storage stay.
- **Growth is slow.** 05 counts about 85 rows of 18 cells per close: about 35 years to Google's 20 million cells at today's 84 items, or about 3 if Daily ever fills its 1,000 rows. If empty grid cells count and Pablo's tab is wider than 18 columns, each row costs the full width (*inferred*); at 26 columns that is about 24 years.

```mermaid
flowchart LR
    r1["R1 One request,<br/>all or nothing"] --> t["Simulated tracker:<br/>one batch, no double append"]
    r1 --> dev["First Close day<br/>on the dev copy"]
    r0["R0 Header fix on<br/>the first close"] --> dev
    r3["R3 Rows, a '=' note,<br/>lock time, width"] --> dev
    r4["R4 History growing<br/>for years"] --> later["Open risk:<br/>revisit at 100,000 rows"]
    dev -->|"half-closed or<br/>anything else changed"| back["Back to 05"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class back bad
```

*Figure: Where each risk gets settled: the existing tests, the dev walk-through (AC14), or later. Red sends the design back to 05.*

## What Pablo's dev walk-through must show (AC14, dev copy only)

| Check | Passes when | If not |
| --- | --- | --- |
| O1 All or nothing | After the first close, row 1 of History holds the 18 headings in place of the 15-column header. Then come one row per Daily item and a `Check-in` row, from row 2, all with the closed day. Every Day cell and B8 to B10 are blank, and the day has ended. The log shows one `batchUpdate` for the close and no values | Rows without the reset, or the reverse: stop, Pablo restores the dev copy from version history, back to 05 |
| O2 Nothing else | Version history shows only LifeBuckets rows 1 to 10, the Day cells and History changed | Stop, restore, and 05 and 08 review |
| O3 Where, how many, how long, how wide | The rows overwrite nothing, and the next close on dev appends with no gap; the counts match. History's row count and grid width, and the close's duration from the log (05's fourth risk), are recorded | Header overwritten or a gap: 09 changes how the first close is built. Append refused inside the batch: back to 05 |
| O4 A note starting with "=" | It shows as text in B10 after Feel, and in History after Close (05's third risk) | It becomes a formula: 08 and 09 change how the note is sent |

Tests cover the rest: a rejected batch changes nothing (502 `close_incomplete`), and a retry after `unconfirmed` gets 409 and appends nothing twice (DC-16). They also cover the create path, 422 `history_layout`, `still_open` (DC-22), and the silent end of a day left open at the update, which appends to History too (AC12).

## Open risk: a History tab that grows for years

About 85 rows a day is some 31,000 rows a year. The server never reads History's data rows, so the map loads as fast, but the sheet may get slower to open (*inferred*). Rows typed below History's data also move where appends land (*inferred*). Revisit at 100,000 rows, or sooner if it feels slow; archiving old rows needs Pablo's decision.

## Stop at once, authority and handoffs

Stop if a close changes the production tracker or any value appears in a log, as well as for O1 and O2. Pablo runs AC14 on dev with the dev copy and 11 records it. This needs no cloud change or approval beyond the sprint's dev release. ASFG-06 runs nothing, and records O1 to O4 in a result page once AC14 has run.
- **04:** AC14 could name O3 and O4. **05:** page 20's four risks are answered here; a grid wider than 18 columns is not trimmed.
- **09:** DC-21 asserts the header fix on a 15-column header with no data rows, and the rows from row 2; DC-16 keeps the single append on retry.

Proposed by ASFG-06; no person has reviewed it. Verdict for stage 06: ALIGNED, no proof of concept needed, provided AC14 records O1 to O4 on the dev copy.
