# SPRINT-015 plan: voice for every control

Written by 07 Planning on 17 Dec 2026, at 00's request. This is the only planning page for the sprint. Pablo typed "start sprint" in 00's chat on 17 Dec. The branch is `codex/sprint-015-voice-controls` at `7f96d2e`, cut from `cd629b1`. The definition and criteria S015-AC01 to AC06 are in `.asfg/sprint.json`. Nothing is built yet.

## The goal

Say what you would tap. On every daily-cycle screen, the "Tell LifeBuckets…" bar from SPRINT-014 can work any button, field or mark that is on the screen, the same way a tap would, with Undo. One generic design covers every control, with no code written per button. Feel's check-in comes first: "my energy is low" sets Energy.

What you can say is in 08's [voice catalog](../08-low-level-design/voice/README.md). Pablo accepted it on 17 Dec, "yes, accept it", which meets S015-AC01. His six decisions of 17 Dec are on the catalog's [page 07](../08-low-level-design/voice/07-differences-and-questions.md): every control that moves the day asks for a yes (Q1), Feel's word scale (Q2), a note adds to the end (Q3), the account's sign out, disconnect and close stay taps (Q4), up to five steps on Feel and three elsewhere (Q5), and Undo opening drawn dark (D1).

```mermaid
flowchart TD
    g["1 Generic path:<br/>stable names, control list,<br/>server check"] --> f["2 Feel's check-in<br/>catalog page 02"]
    f -->|"C13: measure on dev"| e["3 Every screen<br/>page 01"] --> n["4 New day, Awareness<br/>page 03"]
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
- **D4, marks in a closed category**, with step 1. They stay in the page and in the screen's list, so a color command can change a mark you can't see (`CommandBar.tsx`). The fix is R2's rule that a control in a closed group counts as not shown, so it is left out of the list (C2).
- **D5, "go to a screen"**, with step 1. When the menu entry is missing, the command stops but still says "{screen} opened" (`CommandBar.tsx`:101). It must say that nothing changed, as page 55's C8 requires.

## Carry-over from SPRINT-014: S015-AC05

SPRINT-014 closed unfinished on 17 Dec, by Pablo's choice, with its live runs carried here ([review report](sprint-014-review-report.md)). On lifebuckets-dev with the real provider, Pablo tries "mark {a row} red" with Undo, and "go to Do", which are rows 5 and 1 of [page 55](55-sprint-014-voice-commands.md)'s live check. Only 1 of that check's 8 phrases has run so far. C12's live check, L1 to L10 on page 56.1, now replaces that check, and its L4 and L5 are AC05. Result: not run yet.

## Conditions from the align check

**READY_FOR_09** on 17 Dec. 02, 03, 04 and 05 each said ready with conditions, and no proof of concept is needed. The 14 conditions, C1 to C14, bind the build. They are on [page 56.1](56.1-sprint-015-align-conditions-and-live-check.md), with Pablo's decision on real-model agent runs ("yes, allow it") and the live-check table L1 to L10 for C12. Where they change the order above: C10's new notice goes in with step 1, before the next push to dev, and C13 measures accuracy and speed on dev between steps 2 and 3.

## At close

SPRINT-015 closed unfinished on 17 Dec, receipt `9496aaa9`: Pablo said "yes, close it", with the live check incomplete ([review report](sprint-015-review-report.md)).

Page 55 gets a one-line pointer to the catalog: voice now presses a control that moves the day after a yes, which SPRINT-014's `next` refused. The catalog's page 07 asks for this.

## SPRINT-016: decided, not started

**A real-time voice conversation, beside the bar.** On 17 Dec Pablo said he would like to talk with the agent and have it change the screen as the conversation goes, with no tapping the microphone and no sending each message, as in a similar app Pablo saw. After his first live test on Feel ([page 56.1](56.1-sprint-015-align-conditions-and-live-check.md), L1 to L3), he said: "it will be nice to have real time conversation it feels slow". Later that day he decided it, typed in 00's chat: "For next sprint, we are gonna refresh the session and we're gonna implement the voice real-time conversation. Now, I do not want to replace the button. I want to have both… The listening and sending… and the conversation. So 2 options."

There will be two modes. Today's bar stays, to dictate or type and then send, and a live conversation sits beside it. The new mode builds on this sprint: the control list and stable names become the agent's tools, and the yes before moving the day still applies. The sprint starts from a refreshed 00 session after SPRINT-015 closes. 05's check of the cost, the latency and the privacy notice for always listening comes first.
