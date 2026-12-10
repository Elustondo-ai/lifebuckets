# Browser scenarios GS-01 to GS-07, GS-15 to GS-19 and GS-28: marks and the queue

These scenarios prove that a tap on a circle or a square steps it to the next color at once and queues it. Blue and unknown marks send nothing. The palette opens three ways, and every mark has a 44 × 44 px tap area at 375 px. They also prove the queue: batches, refusals, offline, the 60 s wait and Close day. Fixtures and setup are on [page 14](14-browser-scenarios.md). The behavior is specified on pages [02](02-shared-layout-and-states.md), [13](13-map-row-layout.md), [19](19-planning-a-to-g.md) and [24](24-sync-chip.md).

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choice 3 of that day: marks queue ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version, in which a mark waited with a busy ring; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and no v2.1 test exists.

```mermaid
sequenceDiagram
    participant U as User
    participant S as A to G screen
    participant T as Simulated tracker
    U->>S: tap A2's square (white)
    Note over S: yellow at once, dot, chip "1 waiting"
    U->>S: second tap within 2 s
    Note over S: green at once; the queue holds one change
    S->>T: after 2 s quiet, one batch: A2 Day, blank to 1
    Note over S: chip "Syncing 1…", dot stays
    T-->>S: applied, with fresh rows
    Note over S: dot gone, chip "Saved"
```

*Figure: GS-04, two taps merged into one change. The screen changes at once; the tracker's answer only clears the dot.*

## Tapping marks

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-01 Square, white to yellow | F-PLAN, A to G at A | Tap A1's square | Yellow at once, with `data-waiting`; heading "1 planned"; chip "1 waiting". After 2 s: no dot, chip "Saved" | One batch: A1 Day, blank → −1 |
| GS-02 Circle, red to yellow | F-PLAN, A to G at A | Tap A1's circle | Yellow at once, with the dot; heading still "0 planned" | One batch: A1 Status, −2 → −1 |
| GS-03 Next color, unit test | None: a unit test in `app/data/model.test.ts` | Call the next-color function on blank, 0, −1, 1, 2, −2 and `x` | blank → −1, 0 → −1, −1 → 1, 1 → 2, −2 → −1; 2 and `x` → nothing to send | None |
| GS-04 Taps merge | F-PLAN; `page.route` holds the batch route's answer 2 s | Tap A2's square twice within 2 s, then wait | Yellow, then green, at once; the dot stays until the answer; chip "1 waiting", "Syncing 1…", "Saved" | Exactly one batch, one change: A2 Day, blank → 1 |
| GS-05 Blue and unknown | F-MARKS, tree view, A-Life and B-Things open | Tap A1's square (blue); tap B1's circle (striped, unknown) | Both unchanged, no dot; chip "Saved" | None |
| GS-06 Three palette triggers | F-PLAN, tree view, all open | (a) Press A21's square for 500 ms and choose Red; (b) focus A2's square and press Shift+Enter; (c) activate "More colors" after B2's circle | Each opens the palette, listing Blue, Green, White, Yellow and Red. After (a), A21's square is red at once, with the dot | (a) one batch: A21 Day, blank → −2; (b) and (c) none |
| GS-07 Tap areas at 375 px | (a) F-PLAN: the overview, A to G at A and B, the tree with all open; (b) F-FOUR, Do | Measure every circle, square, category row, children toggle and Done button | Each at least 44 × 44 px, Done at least 72 × 44 px; none overlap; `scrollWidth` at most 375 on every screen | None |
| GS-28 A blue circle is the best condition | F-PLAN, tree view, all open | Tap A21's circle (green) | Blue at once, named "Status for Fasting: blue, best condition."; A's planned count and the overview line don't change | One batch: A21 Status, 1 → 2 |

## The queue

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-15 Many taps, few requests | F-V21, trusted, A to G at A | Tap the nine squares, then the nine circles, within 8 s; wait | Every mark changes at once; no "Too many requests" anywhere; the chip ends at "Saved" | 18 changes in at most 3 batches, at least 4 s apart; no answer is a 429 |
| GS-16 A refused change | F-V21P; before the batch, the simulated tracker sets A1's Day to 2 | Tap A1's square (yellow → green) | Green, then blue once the answer comes. Under A1: "Not saved. Your tracker shows blue." The chip's panel: "1 change didn't apply: A1 Mind today." | None for A1 |
| GS-17 Offline, then back | F-V21P, trusted, A to G at A | `context.setOffline(true)`; tap A5, A6 and A7's squares; reload; go to detailed thinking; `setOffline(false)` | The offline banner, chip "Offline · 3", three dots, still there after the reload. Start Do is disabled with "Moving the day needs a connection." Back online: "Syncing 3…", then "Saved" | One batch: A5, A6 and A7 Day, blank → −1 |
| GS-18 The 60 s wait | F-PLAN; the batch route answers 429 once | Tap A1's square; after the 429, tap Sync now; advance the clock 60 s | Chip "Retry in 60 s", counting down. Sync now sends nothing during the wait; at 0 the batch goes, then "Saved" | Two batch requests, the first refused; one write: A1 Day, blank → −1 |
| GS-19 Close day sends the queue | F-FOUR at phase `close` | Tap Done on A1 and on A2, then Close day at once | Check 1: "2 changes are waiting. Close day sends them first." Close day reads "Saving 2 changes…", "Checking…", "Saving to History and closing…", then [Closed](10-closed.md) | One batch: A1 and A2 Day → 2; then the cycle's `close` |
