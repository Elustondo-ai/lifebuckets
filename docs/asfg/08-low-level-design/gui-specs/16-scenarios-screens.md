# Browser scenarios GS-08 to GS-14, GS-20 to GS-27 and GS-29: what each screen shows

These scenarios prove what each screen lists and shows. Awareness counts every red. Plan's steps show the same plan. Do lists only colored luckets, and Done writes blue. The tree is a view with the stored phase's rules. They also cover v2.1's new screens: Feel's sliders, the workspace and Return, detailed thinking, nine pairs, names without their code, the assistant and dictation. Fixtures and setup are on [page 14](14-browser-scenarios.md).

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and no v2.1 test exists.

```mermaid
flowchart LR
    nd["New day<br/>no rows"] --> aw["Awareness<br/>counts; drill-down:<br/>A1, B2"] --> pl["Plan: overview 2 categories,<br/>A to G, tree 5 luckets"] --> dd["Do<br/>non-white:<br/>A1, A2, A21, B1"] --> cl["Close<br/>open ones:<br/>A1, A2"] --> cd["Closed<br/>no rows"]
```

*Figure: GS-14 with F-FOUR's rows: what each phase lists. B2, white, shows outside Plan only in Awareness's drill-down, for its red Status.*

## What each screen lists

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-08 Plan after Open today | F-NEW, New day | Open today; Continue: Feel; Start planning, setting nothing; Continue: A–G | Awareness, then Feel with four "Not set" buttons. The overview: 2 `.category-row`, no `.lucket-row`, every square white, "Nothing planned yet. Tap a category to start planning there." A to G at A: rows A1 and A2, A2 with "0 of 1 planned ›" | Cycle writes: `open`, then `next` with energy, mood, stress and motivation null and note null; no Daily write |
| GS-09 Counts follow each tap | F-PLAN, A to G at A | Tap A1's square; tap A2's square twice; go to B; press B2's square for 500 ms and choose Red; go to the overview | A's heading: "1 planned", then "2 planned". B's heading: "1 planned". The overview line: "3 planned today." / "1 red · 1 yellow · 1 green" | One or more batches: A1 Day → −1; A2 Day → 1; B2 Day → −2 |
| GS-10 Start Do with nothing planned | F-PLAN, the overview | Continue: A–G; Next to G; Continue: Detailed thinking; Start Do | Thinking: "Nothing is selected for today." Do: "Nothing is planned for today." and "Go back to Plan to choose." | One cycle write: `next`, plan → do |
| GS-11 Awareness counts all 30 reds | F-RED30 | Load the app; tap "Show the 30 areas" | "30 areas have a red status.", with "R-Red 30" and no S. The drill-down lists R01 to R30 under R-Red, in order, with no "more" text. No button on either changes a mark | None |
| GS-12 Do lists four colored rows | F-FOUR | Load the app | Do lists A1, A2, A21 and B1, in map order, not B2. "1 of 4 done". B1 is struck through with "✓ Done"; A1 shows "Call the bank". Each name is a button | None |
| GS-13 Done writes blue | F-FOUR, Do | Tap Done on A1, then A2, then A21 | Each row is struck through at once: "2 of 4 done", "3 of 4 done", then "4 of 4 done · everything planned is done" | A1, A2 and A21 Day → 2, in one or two batches; no other cell |
| GS-14 What each phase lists | F-FOUR's rows, with LifeBuckets set before each load: no day open; phase `feel`, `plan`, `do`, `close`; then closed today | Load at each setting; in Plan, open the tree from the menu and expand everything; open it in `feel` and `do` too; open the menu on New day and Closed | `.lucket-row[data-code]`: none on New day; on Awareness's drill-down, A1 and B2; in the tree, all 5; on Do, A1, A2, A21, B1; on Close, A1, A2; none on Closed. The tree in `feel` and `do` has no mark buttons, and the menu on New day and Closed has no tree | None |

## v2.1's new screens

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-20 Feel's sliders | F-NEW | Open today; Continue: Feel; tap "Energy · Not set"; press → twice; tap "Mood · Not set", then "Clear Mood"; Start planning | Energy shows "5 of 10", then "7 of 10". Mood shows, then is "Not set" again | `next` with energy 7, mood, stress and motivation null; note null |
| GS-21 A chain of views | F-FOUR, Do, scrolled to the end | Tap A2's name; tap A21's name in "Within Body"; Return; Return | "‹ A2 Body", then "‹ A21 Fasting", then A2 Body, then Do at the same `scrollY` | None |
| GS-22 Detailed thinking's order | F-V21P, A to G at G | Continue: Detailed thinking; Start: A0 Awareness; Next twice; reload; open the app in a second browser context | The list: 1 A0, 2 A1, "A2 Body · not selected, so not visited", 3 A21, 4 A22, 5 A3, 6 A34, 7 A4. Step 3's crumb: "A-Life › A2 Body › A21 Fasting · Body isn't selected, so Fasting comes in its place". The reload returns to step 3; the second context opens the overview | None |
| GS-23 A reflection writes no color | F-V21P, thinking at A1 | Type "Wrote a page"; Next; ‹ Previous; Done for today | After Next, A1 is still yellow and the text is still there. After Done for today: blue, and "Status stays red" | One batch: A1 Day → 2; no Status write |
| GS-24 Nine pairs at 375 px | F-V21P | The overview; then the tree | A · Life has 9 pairs on both, and "7 planned" on the overview; `scrollWidth` at most 375 | None |
| GS-25 Names without their code | F-V21 | A to G at A; the tree; A1's workspace | "A1" beside "Mind", never "A1-Mind"; the header reads "‹ A1 Mind"; the stored names are unchanged | None |
| GS-26 The assistant only reads. **Superseded by SPRINT-014:** [07 page 55](../../07-planning/55-sprint-014-voice-commands.md)'s acceptance 2 to 5 replace it | F-PLAN, A to G at A, an owner account, a stubbed assistant | The command bar ([page 01](01-navigation.md), row 5); type "Mark Mind done" in "Tell LifeBuckets…"; Send | The privacy line shows before Send. The stub receives A1 and A2, which are on screen, but not B2, and no token. The answer appears; no mark changes; Close ends it | No write and no cycle event |
| GS-27 Dictation stays in its field | F-V21P, thinking at A1; a stubbed `SpeechRecognition` returning "a short walk" | Tap the field's microphone | The field holds "a short walk"; no request reaches the assistant | None |
| GS-29 Undo opening | F-NEW | Open today; Undo opening; Open today again; Continue: Feel; Start planning; on A to G, tap A1's square; the steps bar's Opening | After the first Undo opening, New day. After the tap, Awareness shows no Undo opening | `open`, `cancel`, `open`, `next`; one batch: A1 Day → −1 |

GS-26 and GS-27 need stubs that 09 and 05 agree, since neither the assistant nor speech runs in the simulated tracker.
