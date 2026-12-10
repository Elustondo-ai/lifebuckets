# Daily cycle model: how the server writes a transition

A transition is written the way today's color edits and Close day are: the server takes the sheet's lock, reads the tracker afresh, compares what the device showed with what is stored, and writes only if they match. This page gives that sequence for the daily cycle. The transitions are on [page 02](02-transitions-and-back.md), the cells on [page 03](03-tracker-layout.md), and the routes on [page 07](07-api-proposal.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, for 05 and 09, updated on 9 December for 05's Close day design (05's [page 20](../../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md)). Updated on 10 December for v2.1, on Pablo's choices 3 and 5 ([decisions](../gui-specs/v2/06-decisions.md)): the twelve-row block, History's 20 columns, and a batch of marks written the same way. Sprint 009 built the earlier version, last at `d237d84`. Not reviewed; v2.1 is not built.

```mermaid
sequenceDiagram
    participant D as Device
    participant S as Server
    participant T as Tracker
    D->>S: event, with the day, phase and revision shown
    Note over S: Sign-in, limits, link and owner checks, as today
    S->>T: Under the sheet's lock, read Daily and LifeBuckets!A1:B1012
    alt Shown state differs, or a guard fails
        S-->>D: 409 changed (or the guard's code), nothing written
    else Close day only
        S->>T: Read the tab IDs, and History's rows 1 and 2
        S->>T: One batchUpdate: History rows, blank Daily F and the reflections, write A1:B13
        S-->>D: 200, the new cycle state
    else Any other transition
        S->>T: Write LifeBuckets!A1:B13
        S-->>D: 200, the new cycle state
    end
    D->>S: GET /api/tracker, to show the stored state
```

*Figure: One fresh read and one block write per transition. Close day reads its tab IDs, then sends the History rows, the clear and the block as one atomic request.*

## Steps

1. The request passes [page 23](../23-sprint-006-tracker-specs.md)'s checks in their order: setup, sign-in, verified email, rate limit, body, then the caller's link and the owner check. A transition counts against the same 30 requests a minute.
2. Under the sheet's `asyncio.Lock`, one `values:batchGet` reads `Daily!A1:M1000` and `LifeBuckets!A1:B1012`, with page 25's and page 03's checks. Any 422 writes nothing.
3. The shown open day, phase and revision must all equal the stored ones; otherwise 409 `changed`. The event must be one of page 02's pairs for the stored phase; otherwise 400 `invalid_request`. Then the transition's own server guard runs.
4. The server builds the new block from the stored one, as page 02's effects say, with the revision plus 1 and the time from its own clock.
5. One PUT to `values/LifeBuckets!A1:B13` with `valueInputOption=RAW` writes labels and values. Google's answer must name `LifeBuckets!A1:B13` as the updated range, which the labels guarantee; otherwise 502 `google_unavailable`. Only `updatedRange` is checked (05's A2).
6. Close day, and the first `open` on an old tab that still holds a day ([page 03](03-tracker-layout.md)), instead of step 5: one read gets the tab IDs and grid sizes, and History's rows 1 and 2 if that tab exists. Other headings in row 1 above data in row 2 answer 422 `history_layout`, and nothing is written. Then one `spreadsheets.batchUpdate` adds the History tab on the first close, or, when nothing is below its row 1, widens it to 20 columns and rewrites that row to the header; appends the day's rows, reflections included, with `appendCells` ([page 03](03-tracker-layout.md)); blanks `Daily!F2:F1000` and `LifeBuckets!A14:B1012`; and writes the new A1:B13 block. Google applies them together or not at all, so the Day column is never reset without its history. A rejected request changes nothing: 502 `close_incomplete` for Close day, and `google_unavailable` for that `open`.
7. A Sheets 403 answers `not_editor`. A timeout answers 502 `unconfirmed`, because the write may still land. Nothing is retried.

## Why a block write

Today each write is one cell. A transition changes up to twelve cells, so it writes them as one block. Google documents no all-or-nothing promise for `values.update`, and the design needs none: if a block were ever written in part, the guard still refuses every device that showed other values, and the next move rewrites the whole block (05's A2). A move costs one read and one write, within the runtime identity's shared Sheets quota of 60 of each a minute (05). Close day costs two reads and one write, and its `batchUpdate` is documented as atomic. Its time under the lock is unmeasured; 06 times it on the dev copy.

## Retries and double taps

A retry of a transition that already landed carries the old revision, so it gets 409 `changed` and writes nothing. The same holds for a double tap, or for a timeout followed by Try again. In every case the device reads the tracker again and shows what is stored, so a transition can never apply twice, and a retried Close day never appends the day twice.

## A batch of changes

A batch from the queue, sent to `POST /api/tracker/changes` ([page 07](07-api-proposal.md)), follows steps 1 and 2, then checks each change as `/status` checks one cell today: the cell must hold `from`, or already hold `to`, and a Day change's or a reflection's open day must still be the open day. A new reflection takes the first row from 14 whose A is blank. It checks neither the phase nor the revision. One `spreadsheets.batchUpdate` writes the accepted cells, and the answer carries a result per change and the rows as read plus those writes, so a batch costs one read and one write however many taps it holds. A rejected batch changes nothing and the device retries it whole; a resent change that already landed counts as saved (05's [page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md)).
