# SPRINT-014 proposal: voice commands (first version)

Draft by 00 Governance, 17 Dec 2026, from Pablo's request and three choices he made in the 00 chat. This is the only planning page for the sprint. Nothing is started, built or committed.

## What Pablo asked for

> "I want to add a Mic on all pages something like the picture … and to be able to use voice and conversation to give the app commands … let's start with something simple."

The picture is ChatGPT's input bar: a rounded bar with a text field and a microphone on the right.

| Choice | Pablo's answer (17 Dec) |
| --- | --- |
| How commands are understood | **AI now** (OpenAI), not fixed phrases |
| When the AI changes something | **Act right away, with Undo** |

This reverses one earlier choice: on 10 Dec the bottom bar's help was read-only and "acting for the user is deferred" (UC-05). Screens already go to OpenAI under the 10 Dec decision (choice 7 in the GUI v2.1 decisions); this adds the step of acting on the answer.

## The first version

**The bar.** The round microphone at the end of every action bar ([AssistantBar](../../../app/features/daily-cycle/AssistantBar.md)) becomes a full-width bar under the bar's buttons, on every daily-cycle screen and view: "Tell LifeBuckets…", with a microphone on the right. Tapping the microphone listens; the words appear in the bar and go when you stop speaking. Typing and pressing Enter also sends. Same people as today: users who have the assistant, online only; production stays owner only.

**Three commands.** The AI may only pick from this list, and only what you could do yourself on that screen by clicking:

| Command | Example | What you see |
| --- | --- | --- |
| Go to a screen | "go to Plan", "show me Do" | The step or menu entry lights up, then the screen changes |
| Open or close the menu | "open the menu" | The menu opens |
| Color a row on the screen | "mark Health red" | The row's color button lights up, then turns red |

Anything else is answered as a question, as the round microphone does today.

**Undo.** After a command, a line says what was done ("Health marked red · Undo"). Undo puts back the colors and the screen you were on. It stays until your next command.

**How it works.** The page sends your words, the screen's name and the Item IDs it shows, as the question does today ([assistant.ts](../../../app/data/assistant.md)). A new server route, next to `POST /api/chatkit/ask`, reads those rows from the tracker, asks OpenAI to choose steps from the list above, and checks every step before answering: a screen must exist, a row must be one the screen shows, a color must be red, yellow, green or blue. The page then runs the steps through the same functions the buttons use (`go`, `setColor`), so the queue, saving and rules are unchanged. The simulated provider answers a few fixed sentences, so tests never call a model.

## Added after Pablo's first dev test (17 Dec)

His first real command, "Yeah let's continue" on Awareness, failed in two ways. The OpenAI call failed. I first guessed the nullable fields in the answer format and changed every field to a plain string, which is harmless. The new error logging then showed the real cause: OpenAI answered 429 `credit_balance_exhausted`, meaning the dev key's OpenAI account had no credit left. That is a billing step for Pablo, not a code fault. And "continue" was not a command. A fourth step, **next**, now presses the screen's forward button when it is a step (outlined, such as "Continue: Feel"). A dark button moves the day itself (Start Plan, Close day) and stays a tap, as C5 keeps for phase events. Undo returns to the screen.

## Conditions from the align check (17 Dec)

Stages 02, 03, 04 and 05 each checked this page independently: all four "ready with conditions", and no stage 06 proof of concept is needed (the Responses API, limits and owner gates already run). The build follows these conditions; the six sprint criteria stay as started.

| # | Condition | From |
| --- | --- | --- |
| C1 | **The reversal is recorded here.** Pablo's 17 Dec choices supersede, for these three commands only, "never changes a color" and "acting for the user is deferred" (02 page 10 lines 29 and 37, 02 page 02 line 54, UC-05 on 03 page 02 line 38). Those pages get a one-line pointer here when the sprint closes. | 02, 03 |
| C2 | **Only the user's own words trigger a step.** The model picks from the three steps; it never acts from screen content alone. Row names go as JSON data in their own message, and the instructions say names are data. | 02, 05 |
| C3 | **Which mark.** "Mark X red" sets the square (today's plan) unless the words name the circle or condition. The page sets it only if that row's own button is on the screen and enabled (`editable`); otherwise "You can't change that color on this screen." | 03, 05 |
| C4 | **No guessing.** A name that matches two shown rows, or none, gets a question back and no step. At most 3 steps per command; more, or any step the server can't check, refuses the whole command. A color step can't follow a screen change. | 03, 05 |
| C5 | **Going to a screen works like the menu:** a screen of today's phase is a step, any other opens as a view with Return. It never moves the day. With no day open, day screens are refused. | 03 |
| C6 | **Undo** records, at the moment it runs, each row's color before and after, the screen with its Return chain, and whether the menu was open. It restores colors through the same color edit, expecting the new color; if a color changed since, it says "Couldn't undo {row}: it changed" rather than overwriting. | 02, 03, 04, 05 |
| C7 | **The line shows what was heard:** "“mark health red” · Health's square is now red · Undo", so a mis-heard command is visible and one tap away from undone. | 02 |
| C8 | **Safety on both sides.** The page runs only steps the server returned and checks each again; if the screen changed while waiting, it runs none. Malformed or incomplete model output is "not understood", never partial steps. A question never produces steps. | 04, 05 |
| C9 | **One model call per command,** no retries, a 15-second limit, structured output, `store=False`; the command route shares the assistant's per-minute limit and its sign-in and owner checks. A failure changes nothing and says so plainly. | 04, 05 |
| C10 | **Privacy line** while the bar is in use: "Your words and this screen go to OpenAI. It can change colors when you ask. Nothing is kept." Local mode shows no bar. | 02 |
| C11 | **Live check on dev** (part of S014-AC06): 8 fixed phrasings — 2 per command, plus 2 questions ("what does red mean?") — give the expected steps; at least 7 of 8 pass. Recorded in one table at the end of this page. | 04 |

The server stays read-only: it reads the tracker and returns steps; the page does the writing through the same queue as a tap (05's page 23 rule holds).

## Not in this version

Reordering tasks, dictating into fields, phase events (Open the day, Start Plan, Close the day), a back-and-forth conversation, listening without a tap, and the bar outside the daily cycle (the old `/assistant` page and the hidden `/proof` page).

## Acceptance

1. The bar shows on every daily-cycle screen and view for a user who has the assistant, and not for others or offline.
2. "go to Plan", "open the menu" and "mark {a shown row} red" each work by voice and by typing, and you see the step happen.
3. Undo restores the color and the screen.
4. A step the server didn't allow (a row not on the screen, a color not in the list, a screen that doesn't exist) is refused and nothing changes.
5. Anything that isn't a command gets an answer, as today.
6. Server, unit and browser tests cover 1 to 5 with the simulated provider; works on dev with the real one.

## Checks before building

- Google verification: the AI's answer now leads to a write in the user's tracker. 05 asks the Google verification specialist whether the privacy text needs a line about it.
- The two open Google Drive fixes from SPRINT-013 (wording before Google's screen, recovery messages) are not in this sprint.

## Live check on dev (C11)

Pablo says or types each phrase on lifebuckets-dev with a day open in Plan, on Daily planning A–G. Pass: the expected result, and nothing else changes. At least 7 of 8 must pass.

| # | Phrase | Expected | Result |
| --- | --- | --- | --- |
| 1 | "go to Do" | Do opens, with Return | |
| 2 | "show me the tree" | The LifeBuckets tree opens | |
| 3 | "open the menu" | The menu opens | |
| 4 | "can you open the menu please" | The menu opens | |
| 5 | "mark {a row on the screen} red" | That row's square turns red; Undo puts it back | |
| 6 | "make the {row} condition green" | That row's circle turns green | |
| 7 | "what does red mean?" | An answer, no change | |
| 8 | "how many buckets are planned today?" | An answer, no change | |
