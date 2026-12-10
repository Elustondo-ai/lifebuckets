# v2 screen by screen: what the app has and what changes

This is the reference appendix to the [frontend review of the v2 storyboard](v2-review.md), which holds the storyboard and the dependency diagram. Each row takes one v2 screen, names the code that does that job today, and says who has to change what.

**Status.** GUI — React, 9 December 2026. Read-only review of `codex/sprint-009-daily-cycle`. "app" means `app/` alone; "contract" means a server, tracker or `/api` change, which goes through 09 Coding.

| v2 screen | Today in `app/` | Change | Who |
| --- | --- | --- | --- |
| 01 Before opening | `NewDay`: date, chip, Open today | Commitments card, menu, sync chip, assistant bar | app; commitments need a source |
| 02 Awareness | `Feel` lists every red Status under "Urgent in your tracker" | Direction A, B or C; drop "Urgent" | app for A and C; B needs reasons stored |
| 03 Feel | `CheckInScreen`: energy 1 to 5, six moods, 280-character note | Four sliders, each "Not set" | contract: client and server both check exactly three check-in fields |
| 04 Overview | `LifeMap`'s collapsed category strip already puts circles over squares | Its own screen; a tap opens A to G | app |
| 05 A to G | `LifeMap` expanded; a tap steps the color | Stepper; Concern and Act write a color directly | app, after the color decision and local-first saving |
| 06 Tree | `LifeMap` is the whole Plan screen today | A screen from the menu, with Return | app |
| 07 Bucket page | None; this is the F04 regression | Route keyed by Item ID; Status, square and Current Focus are already in each row | app; reflection needs a contract, Done for today a decision |
| 08 Sub-buckets | `BucketItem` expands them in the tree | The same rows on the bucket page; two levels only | app |
| 09 Detailed thinking | None | A sequence over the selected buckets, with outcomes | app for the sequence; outcomes need a contract and a decision |
| 10 Do | `DoList` | Names open the bucket page | app |
| Close | `CloseScreen` | Unchanged, but "every change saved" must wait for the queue | app, with local-first saving |
| 11 Menu | The avatar panel: link tracker, sign out | A drawer listing every screen | app |
| 12 Assistant | A separate `/assistant` page with chat | A bar on every screen | app for the bar; what it keeps is open |
| 13 Sync chip | A footer note and a "Not saved" line under the row | Chip states, Sync now | app, plus a batched write route and 05 |

## Questions for 08 Specs before coding

08 answered these on 9 December 2026, as proposals, in [the v2 answers for GUI — React](../../08-low-level-design/32-v2-answers-for-gui-react.md). Questions 3 and 5 wait for Pablo.

- **Out-of-phase screens.** When the menu opens Do while the day is in Plan, what do Next and Back do there?
- **Sub-steps across reloads.** Overview, A to G and Detailed thinking aren't stored. After a reload, or on another device, should the user see the first step of the phase, or should the URL keep the step?
- **The planning row.** Does A to G keep the square's tap cycle beside Concern and Act? Today a tap never goes back to white (`nextColor` in `model.ts`). Concern and Act would write white, yellow or green directly.
- **"Not set" sliders.** A native slider always has a value. The spec should say how a slider becomes set, how it is cleared, and what a screen reader announces.
- **Optimistic marks.** GUI page 02 says a mark changes only when the tracker has the color. Local-first saving reverses that rule. Close's first check then has to wait until the queue is empty.
- **Eight pairs for nine rows.** The strip draws only rows at the bucket level, and shows "More than 10 buckets" when a category has more than ten. Check how the DEV Daily tab marks each A row's level before calling it a bug.
- **"A1 A1-Mind".** The server takes the name from the Daily tab's bucket column. If that cell says "A1-Mind", the code shows twice. Decide whether the app strips a leading code or the data is fixed.
- **Bottom space.** The sticky action bar and an assistant bar together take about 140 px of an 844 px phone screen.

The unused `local-colors.ts` already keeps pending edits on the device, but it targets the old Firestore view. Treat it as a starting shape for the queue, not as code to reuse unchanged.
