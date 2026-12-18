# Voice for every control: the catalog

This catalog is for anyone who has LifeBuckets' assistant and would rather say a thing than tap it, starting with Pablo and the first tester. Pablo reads these tables to know what he can say. The build uses the same tables as its rules: the bar tells the AI which controls are on the current screen, and the AI picks one control and a value. The page then works that control as a tap would, but only if it is still shown and enabled. This is for SPRINT-015, "voice for every control" (S015-AC01). **Accepted 17 Dec at 7f96d2e; built in SPRINT-015 at 2234266.** Pablo's acceptance ("yes, accept it") covers this catalog only, not the whole of stage 08. What the build added, and its known limits, are on [page 07](07-differences-and-questions.md).

![Feel's check-in, a mockup: Energy at 4 of 10, Mood at 6 of 10, Stress and Motivation not set, a note, and the Start planning button.](../gui-specs/v2/images/03-feel.png)

*Figure 1: Feel's check-in, the first screen built for voice. "My energy is low" sets Energy, and "start planning" asks for a spoken yes first. This is a GUI v2.1 mockup, not a screenshot. Its round microphone is now SPRINT-014's full-width "Tell LifeBuckets…" bar.*

```mermaid
flowchart TD
    s["You say: my energy is low"] --> b["The bar sends your words<br/>and this screen's controls"]
    b --> ai["The AI picks a control<br/>and a value:<br/>check-in.energy = 3"]
    ai --> v{"Server: on this screen's<br/>list, value allowed?"}
    v -->|no| q["A question back,<br/>nothing changes"]
    v --> p{"Page: still shown<br/>and enabled?"}
    p -->|no| n["You can't do that<br/>on this screen"]
    p --> d{"Moves the day?"}
    d -->|yes| y["Say yes to<br/>start planning"]
    y -->|yes| t
    d -->|no| t["Worked as a tap"]
    t --> u["Line: what was heard,<br/>what changed, Undo"]
```

*Figure 2: one command, from your words to a tap. Each check refuses the whole command, and nothing changes.*

## How to read a table

Each screen has one table with four columns:

1. **What you can say** gives two or three example phrases. Other words with the same meaning work too, because the AI reads meaning, not fixed phrases.
2. **What it does** names the control it works by a stable name, `in code type`, with the values it takes.
3. **Moves the day** is yes or no. A yes asks before it runs (R3).
4. **Undo** is what the result line's Undo puts back, or "none".

## Rules on every screen

- **R1, only this screen's controls.** The bar sends the controls shown, by stable name. The AI picks only from that list. SPRINT-014's rules still hold ([07 page 55](../../07-planning/55-sprint-014-voice-commands.md), C2 and C4): only your own words trigger a step, a name matching two rows or none gets a question back, and a command has at most three steps, or five on Feel's check-in (Q5, decided by Pablo on 17 December).
- **R2, worked as a tap.** The page finds the control by its stable name and works it only if it is still shown and enabled. Otherwise it says "You can't do that on this screen. Nothing changed." A control inside a closed group counts as not shown. When the words could mean looking at a screen or moving the day, the AI picks looking: going to a screen never moves the day (page 55, C5). A back button's own words work that button, after a yes when it moves the day: "back to Plan" on Do, "back to Do" on Close and "back to Feel" on the overview. Any other "go to" only looks ([07 page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C6).
- **R3, moving the day asks first.** The page answers "Say yes to start planning." A "yes", said or typed, as your very next command runs it; anything else cancels it. Such a step is always the last step of its command. Pablo decided on 17 December that this holds for every control that moves the day, all 12, each marked "yes, asks first" ([page 07](07-differences-and-questions.md), Q1). The code holds them as 13 names, and Discard asks first too, though it doesn't move the day. A move needs its own action words, never a screen's name, so "close the day" never presses Start planning. Earlier steps in the same command apply at once, each with Undo, and anything but yes cancels only the move: on Feel, only Start planning (page 56.1, C5).
- **R4, values are checked twice**, by the server and by the page. A measure is a whole number from 0 to 10. A note must fit its length. A color is blue, green, white, yellow or red. A note or reflection keeps your words as heard, minus the command itself: they must appear in what you said, ignoring case and punctuation, the AI never rewrites them, and the line shows the exact text (page 56.1, C7).
- **R5, every command ends with one line:** "“{your words}” · {what changed} · Undo" (page 55, C7). Undo puts back what the command changed and the screen you were on. If something changed since, it says so rather than overwriting (page 55, C6). Saying "undo" works the same link. An undo that moves the day asks first, as in R3.
- **R6, taps only:** with no connection or in local mode there is no bar. Anything that opens Google or a new tab stays a tap, because browsers allow that only from a tap.

## Stable names

A name is `{screen}.{control}`. The screen is spelled as the code spells it: `new-day`, `day-left-open`, `awareness`, `check-in`, `overview`, `planning`, `thinking`, `workspace`, `tree`, `do`, `close` and `closed`. The prefix `frame.` is for what every screen has. A row's controls are `{kind}:{itemId}`, such as `square:A1`. SPRINT-015 built the hooks: each control carries `data-control="{name}"`, with `data-value` and `data-label`, and a row's marks are the color buttons inside its `data-code` (`controls.ts`). Each name has a kind: measure, text, mark, choice (`today:{itemId}`) or press.

| Page | Screens |
| --- | --- |
| [01](01-every-screen.md) | Every screen: SPRINT-014's four commands, menu, marks, steps bar, sync and account |
| [02](02-feel-check-in.md) | Feel's check-in, built first |
| [03](03-new-day-and-awareness.md) | New day, an older day still open, and Awareness |
| [04](04-plan-overview-and-a-to-g.md) | Plan: the overview, and A to G |
| [05](05-thinking-workspace-and-tree.md) | Detailed thinking, a bucket's page, and the tree |
| [06](06-do-close-and-closed.md) | Do, Close and Closed |
| [07](07-differences-and-questions.md) | Where the spec and the code disagreed, Pablo's answers, and what SPRINT-015 built |

**Sources:**
- GUI Specs pages 01 to 25. The numbered pages are current; `v2/` is the storyboard they came from.
- The code in `app/features/daily-cycle/` at cd629b1, and the build at 2234266: `controls.ts`, `voice-phrases.json` and `server/commands.md`.
- 07's pages 55, 56 and 56.1.
