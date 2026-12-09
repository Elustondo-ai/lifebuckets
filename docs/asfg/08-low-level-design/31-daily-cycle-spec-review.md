# The daily cycle: review of 08's newest specs

The sprint align asked for review evidence on 08's newest pages before coding. This page records that review: what was read, what it found, how each finding was fixed, and the hashes of the pages as they now stand.
**Status.** ASFG-08, 9 December 2026, at Pablo's request. An agent review, not human acceptance: Pablo's review through the pre-code deck still comes before coding. Nothing is committed.

```mermaid
flowchart LR
    r["Independent read-only<br/>review agent"] --> f["13 findings:<br/>1 blocking, 12 minor"]
    f --> o["Fixed by each owner:<br/>08, GUI Specs, UI Model"]
    o --> v["Verify ALL GOOD;<br/>hashes below"]
    f -.-> x["2 for other stages:<br/>07 and 04"]
```

*Figure: How the review ran. Each owner fixed only its own pages.*

## How it ran

A separate agent, with no part in writing the specs, read 08's pages 29 and 30 and GUI pages 13 to 16. It checked them against 04's [criteria](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), 05's pages [18](../05-high-level-design-and-architecture/18-daily-cycle-alignment-review.md) and [20](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md), the UI model, GUI pages 01 to 12, 07's plan and the code. Its verdict was `BLOCKING`, with one blocking finding and twelve minor ones.

## Findings and fixes

| # | Where | Finding | Fixed by |
| --- | --- | --- | --- |
| 1 | GUI 14 | **Blocking.** Tests fixed today at 8 Dec 2026, but the test server uses the real UTC date and `open` accepts only -1 to +2 days | GUI Specs: the real UTC date, the browser clock at its noon |
| 2 | Page 29, UI model 01 and 06 | Close listed every non-white lucket; AC18 lists only red and yellow | 08, UI Model |
| 3 | Page 29 | The switchover didn't say the ended day goes to History | 08 |
| 4 | Page 29 | The figure lacked Closed and planned-ahead branches; rule 6 put "tomorrow" on New day | 08 |
| 5 | Page 29 | Pointed to 07's draft criteria, not 04's page 16 | 08 |
| 6, 7 | Page 30 | Stale path count; the six gaps called open, though settled | 08 |
| 8 | Page 30 | DC levels and GS-03's unit test placed wrongly | 08, GUI Specs |
| 9 | Page 30 | Missed `app/features/life-map/README.md` | 08: now 58 files; 07 to add it to page 24 |
| 10 to 13 | GUI 14 to 16 | B2's caption, GS-08's check-in and collapsed tree, the `data-code` count, and GS-07's and GS-04's methods | GUI Specs |

**Checked and correct:** the path counts, all 37 existing paths, the scope, the 44 px row arithmetic at 320, 375 and 400 px, every expected number in GS-01 to GS-14, History's columns and codes, and all 37 relative links.
**For other stages:** 07 adds `app/features/life-map/README.md` to page 24, and 04's AC13 says DC-22, not DC-19.

## Hashes after the fixes (SHA-256, first 12)

`1da7fab32253` page 29 · `089a3f380258` page 30 · `93f17448fe76` page 02 · `6534dd77c5a4` GUI 13 · `d6853107f8c8` GUI 14, after Pablo's later answers on the check-in and Feel · `95bd343c76ce` GUI 15 · `aa053e36976c` GUI 16 · `d2bde3db29ac` UI model 01 · `c5f148fe3168` UI model 06.
