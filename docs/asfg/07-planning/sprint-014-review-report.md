# SPRINT-014 review: voice commands

**For** Pablo. **Written by** 00 Governance for 07 Planning, which owns this page, on 17 December 2026, before the sprint closed. **Branch** [`codex/sprint-014-voice-commands`](https://github.com/Elustondo-ai/lifebuckets/tree/codex/sprint-014-voice-commands) at [`7919510`](https://github.com/Elustondo-ai/lifebuckets/commit/7919510). Dev runs the code at [`8afa3b8`](https://github.com/Elustondo-ai/lifebuckets/commit/8afa3b8); the later commit changes documents only. The plan is [page 55](55-sprint-014-voice-commands.md).

**Goal, in plain words:** speak or type to LifeBuckets instead of tapping, and watch it act.

**What you can do now, on lifebuckets-dev, with any account:** a bar like ChatGPT's sits under the buttons on every daily screen. Say or type a command and LifeBuckets does it in front of you, lighting up each button before pressing it, with **Undo**. Anything that isn't a command gets an answer instead. The four commands:
- go to a screen;
- open the menu;
- continue, which presses the screen's forward button;
- color a row.

**What's still open:** the bar knows only those four commands. Setting the check-in ("my energy is low") and every other button and field come next, in SPRINT-015.

## Stories

### The bar on every screen (S014-AC01)

It replaced the round microphone. It shows for users who have the assistant, never in local mode or offline. On 17 December dev was changed so every account has it ([`48d935b`](https://github.com/Elustondo-ai/lifebuckets/commit/48d935b)), because you want nothing hidden on dev; production keeps its one owner. Code: [CommandBar](../../../app/features/daily-cycle/CommandBar.md).

**Try:** open any daily screen on dev. Expect "Tell LifeBuckets…" with 🎙 at the bottom.

### Commands, seen happening, with Undo (S014-AC02, AC03)

The server asks OpenAI to pick steps from the fixed list and checks every step: [server commands](../../../server/commands.md). The page checks each step again, lights the target and presses it as a tap would. The bar's line shows what was heard and what changed. Undo puts back the colors, the screen and its Return chain. **"Continue"** was added after your first test ([`8afa3b8`](https://github.com/Elustondo-ai/lifebuckets/commit/8afa3b8)). It presses the forward button only when that button is a step; a button that moves the day stays a tap.

**Try:** on Plan's A–G, say "mark {a row} red", then tap Undo. Expect the square to turn red, then go back.

### Refusals and answers (S014-AC04, AC05)

These are refused with a reason, and nothing changes:
- a row the screen doesn't show;
- a color outside red, yellow, green, blue and white;
- more than three steps;
- a mark that isn't a button on that screen.

A question opens the assistant's answer, as the round microphone used to.

## Evidence

| Check | Result |
| --- | --- |
| Server tests | 704 pass, including 39 for commands ([test_commands](../../../server/tests/test_commands.md)). |
| Unit tests | 229 pass ([commands.test](../../../app/data/commands.test.md)). |
| Browser tests | All 6 voice tests pass ([voice-commands.spec](../../../e2e/daily-cycle/voice-commands.spec.md)). Full suite: 112 pass. The 7 failures predate SPRINT-014, and the eighth failure, the tree test, was fixed in `df1ebf2`. |
| Dev deploy | Website `8afa3b8`. Backend revision `lifebuckets-chat-00025-pz7`, 100% of traffic, with the new OpenAI key and the dev-wide switch. No errors after the key change. |
| Live, real model | At 19:28 UTC "let's continue" ran (code ok) and moved you from Awareness to Feel. Two non-commands were answered. Earlier failures were OpenAI's `credit_balance_exhausted`, a billing problem now fixed with a new key from the ElustondoAI organization. |
| Production | Untouched: revision 00003-rx7. |

## Criteria

| Criterion | Result |
| --- | --- |
| AC01 bar on every screen | **Pass**: browser tests and your dev screens. |
| AC02 commands by voice and typing | **Pass in tests.** Live, only "continue" is verified so far. |
| AC03 Undo | **Pass in tests.** Not tried live yet. |
| AC04 refusals | **Pass**: server and browser tests. |
| AC05 non-commands answered | **Pass**: tests and live. |
| AC06 tests, real model on dev, production unchanged | **Partial.** Tests and production pass. Page 55's 8-phrase live check (C11) has 1 of 8 phrases run. |

**Outcome at close: unfinished.** AC02 and AC03 have no live run, and C11 is incomplete. Your choice on 17 December was to close now and carry these into SPRINT-015.

## Decisions made in this sprint

- **The AI understands the commands** (OpenAI), not fixed phrases.
- **It acts right away, with Undo.**
- **"Continue" is a command**, but a button that moves the day stays a tap.
- **Nothing is hidden on dev:** every dev account has the assistant.
- **Dev's OpenAI key** now comes from the ElustondoAI organization. It's a service-account key with a $50 monthly hard limit, and it **expires around 17 March 2027**.
- **The next sprint covers every control**, through a per-screen catalog of what you can say, written for you and used by the system as its rules.

## What I need from you

- **Try (optional):** the rest of page 55's live check, especially "mark {a row} red" with Undo, and "go to Do".
- **Do:** in Secret Manager, destroy **version 1** of `lifebuckets-chat-openai`. In the OpenAI **Personal** organization, delete the old key. Afterwards the bar should still answer.
- **Decide:** nothing. You've already decided to close and move on to SPRINT-015.
