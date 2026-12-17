# SPRINT-015 plan: voice for every control

Written by 07 Planning on 17 Dec 2026, at 00's request. This is the only planning page for the sprint. Pablo typed "start sprint" in 00's chat on 17 Dec. The branch is `codex/sprint-015-voice-controls` at `7f96d2e`, cut from `cd629b1`. The definition and criteria S015-AC01 to AC06 are in `.asfg/sprint.json`. Nothing is built yet.

## The goal

Say what you would tap. On every daily-cycle screen, the "Tell LifeBuckets…" bar from SPRINT-014 can work any button, field or mark that is on the screen, the same way a tap would, with Undo. One generic design covers every control, with no code written per button. Feel's check-in comes first: "my energy is low" sets Energy.

What you can say is in 08's [voice catalog](../08-low-level-design/voice/README.md). Pablo accepted it on 17 Dec, "yes, accept it", which meets S015-AC01. His six decisions of 17 Dec are on the catalog's [page 07](../08-low-level-design/voice/07-differences-and-questions.md): every control that moves the day asks for a yes (Q1), Feel's word scale (Q2), a note adds to the end (Q3), the account's sign out, disconnect and close stay taps (Q4), up to five steps on Feel and three elsewhere (Q5), and Undo opening drawn dark (D1).

```mermaid
flowchart TD
    g["1 Generic path:<br/>stable names, control list,<br/>server check"] --> f["2 Feel's check-in<br/>catalog page 02"]
    f --> e["3 Every screen<br/>page 01"] --> n["4 New day, Awareness<br/>page 03"]
    n --> p["5 Plan<br/>page 04"] --> t["6 Thinking, bucket, tree<br/>page 05"] --> d["7 Do, Close, Closed<br/>page 06"]
    c45["D4, D5<br/>CommandBar fixes"] --> g
    c1["D1<br/>Undo opening dark"] --> n
    a5["AC05: live on dev,<br/>mark red with Undo, go to Do"]
```

*Figure 1: the build order. Each screen is built on the generic path. The carry-overs join where they belong. AC05 can run on dev at any time.*

## Build order

| Step | What is built | Catalog | Criteria |
| --- | --- | --- | --- |
| 1 | **The generic path.** Each control gets a stable-name hook, such as `data-control="check-in.energy"`; how to add it is 09's choice. The bar sends the screen's shown and enabled controls. The server checks the AI's pick and value against that list (R1, R4). The page works it as a tap (R2), asks for a yes first when it moves the day (R3), and ends with the result line and Undo (R5). | README, R1 to R6 | AC02 |
| 2 | **Feel's check-in:** the four measures, the note, back and Start planning, with the word scale and up to five steps. | 02 | AC03 |
| 3 | **Every screen:** SPRINT-014's four commands, the menu, marks, the steps bar, sync and the account. | 01 | AC04 |
| 4 | **New day**, an older day still open, and Awareness. | 03 | AC04 |
| 5 | **Plan:** the overview, and A to G. | 04 | AC04 |
| 6 | **Detailed thinking**, a bucket's page, and the tree. | 05 | AC04 |
| 7 | **Do, Close and Closed.** Close day's yes names the day. | 06 | AC04 |

AC04 names Start planning and Close day. Pablo's Q1 answer, "every one", makes all 12 controls that move the day ask first. Every step comes with server, unit and browser tests on the simulated provider (AC06). Pushes to dev for Pablo's tests are authorized as part of AC06. Production stays unchanged.

## Carry-overs from the catalog's page 07, for 09

- **D1, Undo opening's dark class**, with step 4. In `Awareness.tsx`, the back slot gains `dark: true`, as Close's "‹ Back to Do" has. Pablo decided it on 17 Dec: "yes, make it dark".
- **D4, marks in a closed category**, with step 1. They stay in the page and in the screen's list, so a color command can change a mark you can't see (`CommandBar.tsx`). The fix is R2's rule that a control in a closed group counts as not shown.
- **D5, "go to a screen"**, with step 1. When the menu entry is missing, the command stops but still says "{screen} opened" (`CommandBar.tsx`:101). It must say that nothing changed, as page 55's C8 requires.

## Carry-over from SPRINT-014: S015-AC05

SPRINT-014 closed unfinished on 17 Dec, by Pablo's choice, with its live runs carried here ([review report](sprint-014-review-report.md)). On lifebuckets-dev with the real provider, Pablo tries "mark {a row} red" with Undo, and "go to Do", which are rows 5 and 1 of [page 55](55-sprint-014-voice-commands.md)'s live check. Only 1 of that check's 8 phrases has run so far. Result: not run yet.

## Conditions from the align check

None yet. Stages 02, 03, 04 and 05 are checking independently. 00 will send their conditions, and they will be added here.

## At close

Page 55 gets a one-line pointer to the catalog: voice now presses a control that moves the day after a yes, which SPRINT-014's `next` refused. The catalog's page 07 asks for this.
