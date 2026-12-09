# Browser scenarios GS-08 to GS-14: what each screen lists

These scenarios prove S009-AC07, AC08 and AC18: Plan shows the whole tree and counts what is planned, Feel lists every red Status, Do lists only colored luckets and Done writes blue, and no screen but Plan shows the map. Fixtures and setup are on [page 14](14-browser-scenarios.md); the screens are specified on pages [05](05-feel.md), [07](07-plan.md), [08](08-do.md), [09](09-close.md) and [10](10-closed.md).

**Status.** GUI Specs proposal, ASFG-08, 9 December 2026. Not reviewed; no test exists yet.

```mermaid
flowchart LR
    nd["New day<br/>no rows"] --> fe["Feel<br/>red Status only:<br/>A1, B2"] --> pl["Plan<br/>2 categories,<br/>5 luckets"] --> dd["Do<br/>non-white:<br/>A1, A2, A21, B1"] --> cl["Close<br/>open ones:<br/>A1, A2"] --> cd["Closed<br/>no rows"]
```

*Figure: GS-14 with F-FOUR's rows: what each phase lists. B2, white, never appears outside Plan and Feel; Feel shows it only for its red Status.*

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-08 Plan after Open today | F-NEW, New day | Tap Open today; Next: Check in; Next: Plan, answering nothing; then open A-Life, Body and B-Things | On reaching Plan, before any expanding: the tree is collapsed, with 2 `.category-row` and no `.lucket-row`. After expanding: all 7 Daily rows, categories A and B, buckets A1, A2, B1, B2 and sub-bucket A21. Every Action square white. Counter: "Nothing planned yet" / "Tap a square to plan it: once for yellow, twice for green." Next: Do enabled | Cycle writes `open`, then `next` with `checkIn` energy null, moods [] and note null; no Daily write |
| GS-09 Counter follows each tap | F-PLAN, Plan, all open | Tap A1's square; tap A2's square twice; press B2's square for 500 ms and choose Red; wait for each answer | Counter, in turn: "1 planned today" / "1 yellow"; "2 planned today" / "2 yellow"; "2 planned today" / "1 yellow · 1 green"; "3 planned today" / "1 red · 1 yellow · 1 green" | Four: A1 Day → −1; A2 Day → −1, then 1; B2 Day → −2 |
| GS-10 Next with nothing planned | F-PLAN, Plan | Tap Next: Do | Next was enabled. Do shows "Nothing is planned for today." and "Go back to Plan to choose." | One cycle write: `next`, plan → do |
| GS-11 Feel lists all 30 reds | F-RED30 | Load the app | Feel's card lists R01 to R30, 30 rows in map order, no S row and no "more" text. The card holds no button, link, input or palette trigger | None |
| GS-12 Do lists four colored rows | F-FOUR | Load the app | Do lists A1, A2, A21 and B1, in map order, not B2. "1 of 4 done". B1 struck through with "✓ Done"; A1 shows "Call the bank" | None |
| GS-13 Done writes blue | F-FOUR, Do | Tap Done on A1, then A2, then A21, waiting for each answer | "2 of 4 done", "3 of 4 done", then "4 of 4 done · everything planned is done"; each row struck through after its answer | Three writes of 2: A1 Day, A2 Day, A21 Day; no other cell |
| GS-14 The map only in Plan | F-FOUR's rows, with LifeBuckets set before each load to: no day open; phase `feel`, `plan`, `do`, `close`; then closed today | Load the app at each setting; in Plan, open every category and bucket | `.category-row` appears only in Plan, with 2. Lucket rows, counted as `.lucket-row[data-code]`: none on New day; A1 and B2 on Feel; all 5 in Plan; A1, A2, A21, B1 on Do; A1 and A2 on Close; none on Closed | None |

GS-14's Close row lists A1 and A2 because only red and yellow need an outcome; its tiles still count all four colored luckets ([page 09](09-close.md)).
