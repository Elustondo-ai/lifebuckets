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
