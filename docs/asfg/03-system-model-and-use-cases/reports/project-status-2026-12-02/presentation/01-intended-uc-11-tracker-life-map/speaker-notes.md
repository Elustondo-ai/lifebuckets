# Intended: UC-11, your life map from a tracker you own

Stage 03 says who uses LifeBuckets and what each of them should see happen. For Sprint 006 that is one use case, UC-11: the life map comes from a Google Sheets tracker the user owns.

Page 16 tells it in twelve short scenarios, (a) to (l). A user links a tracker they own, and someone else's tracker is refused. The map shows the Daily tab. A color change writes one cell, and a cell changed in the sheet since the map loaded is refused, not overwritten. One day stays open until Close day, which clears the Day column. On a trusted device, an offline copy reopens read-only.

How firm is this? Pablo approved the rescoped Sprint 006 pages on 1 December, and page 16 is one of them. That approval is recorded only in the message of commit `fa6c20e`; there is no exact-hash receipt, because Pablo deferred receipts. So I call it approved, with that caveat.

The Drive use case, UC-10, and its scenarios SC-08 and SC-09 are superseded. The September package, pages 01 to 13, is still a proposal that no human has reviewed.

## Fine print

- Use case: [16-tracker-sheet-life-map.md](../../../../16-tracker-sheet-life-map.md), committed in `fa6c20e` on 1 December 2026 and unchanged at snapshot `7a92fb4`. Its status line still reads "proposed, not built".
- Approval: the message of commit `fa6c20e` says Pablo approved the rescoped Sprint 006 pages, naming "03 use case". `.asfg/document-reviews.json` has no human-approval receipt for any stage 03 page.
- Superseded: the folder [README](../../../../README.md), "Superseded" line.
- Criteria that test the scenarios: 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), S006-AC01 to AC19. Its status line says Pablo had not approved that page when it was written.
- Evidence status: current for page 16. The approval evidence is a commit message, not a receipt.
