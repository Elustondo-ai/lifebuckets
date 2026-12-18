# Where the spec and the code disagreed, Pablo's answers, and what SPRINT-015 built

This is a reference page for the [voice catalog](README.md), which carries the visuals. These differences were found while matching every control in GUI pages 01 to 25 against the code at cd629b1. Each one was flagged, not decided. The catalog's rows follow the code, which is what voice presses, and note the difference. SPRINT-015 built the catalog at 2234266; the last section records what the build added and its known limits.

## Spec and code disagree

| # | Control | Spec says | Code does | Who settles it |
| --- | --- | --- | --- | --- |
| D1 | Awareness's "Undo opening" | Phase events are dark (GUI 01). Undo opening sits in the back slot (GUI 17, row 7). | It's drawn outlined, the only phase event that is (`Awareness.tsx`:31). Voice treats it as moving the day either way. | **Decided by Pablo on 17 December: "yes, make it dark"**. GUI 17 row 7 records it; **built in SPRINT-015** (`Awareness.tsx`:32) |
| D2 | The steps line's "A–G planning ✓" | An earlier step opens that step (GUI 01, row 2), without saying which category | It always opens category G (`DailyCycle.tsx`:240) | GUI Specs |
| D3 | The assistant | GUI 01 row 5, GUI 12 and GUI 25: a round read-only microphone with a check step, which answers "I can't change anything yet" | SPRINT-014's full-width bar acts on commands. The sheet only shows answers, and its listening and check stages can't be reached (`AssistantBar.tsx`:37–53). | GUI Specs, under page 55's C1 |
| D4 | Marks in the tree | A command changes only a mark on the screen (page 55, C3) | Marks inside a closed category stay in the page and in the screen's list, so a color command can change a mark you can't see (`CommandBar.tsx`) | **Fixed in SPRINT-015:** a mark in a closed category isn't shown, so it isn't listed (`controls.ts`, `isShown`) |
| D5 | "go to a screen" | Nothing is claimed that didn't happen (page 55, C8) | If the menu entry is missing, it stops but still says "{screen} opened" (`CommandBar.tsx`:101) | **Fixed in SPRINT-015:** "{screen} isn't in the menu here", and nothing changed |
| D6 | A tap on a red square | GUI 08's intro: red or yellow goes to green. GUI 02: red goes to yellow. | Red goes to yellow (`model.ts`:83). Voice sets colors directly, so it isn't affected. | GUI Specs |
| D7 | The Account panel | GUI 02: "Link a different tracker", "Sign out and clear this device". GUI 32: Connect, Reconnect, Disconnect Google, Sign out, Close account. | GUI 32's five, plus "Link a different tracker" (`AccountMenu.tsx`:27–34) | GUI Specs |
| D8 | Bar buttons in mockups | GUI 01: the page wins over the mockups | Mockups draw outlined steps dark ("Next: B · Things") and Do's dark "‹ Back to Plan" outlined. The code follows the pages. | Captions only |

## A change to record

SPRINT-014's `next` refuses a dark button: "moves your day, so tap it yourself" (page 55, line 38, and C5). This catalog lets voice press a dark button after a yes (R3). That is Pablo's SPRINT-015 decision as relayed by 00, extended to every control that moves the day by his Q1 answer, so page 55 should get a one-line pointer here when the sprint closes, as C1 did.

## Built in SPRINT-015, at 2234266

09 built every catalog name, or kept it tap only, in [page 56](../../07-planning/56-sprint-015-voice-for-every-control.md)'s order, under the conditions on [page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), whose C5 to C7 are now in the rows. The code's contracts are in `app/features/daily-cycle/controls.md` and `server/commands.md`.

| What | As built |
| --- | --- |
| Moving the day | Q1's 12 controls are 13 names (`MOVES_DAY`, `movesDay`), because Review and close is both the older day's button, `day-left-open.review`, and the notice's link, `frame.review-old-day`. |
| Discard | `workspace.discard` asks first through the registry's `asks` flag, although it doesn't move the day. |
| Next and back | `frame.next` and `frame.back` are aliases for the bar's outlined buttons, whatever their own names; a dark button is never one. |
| Kinds | Each name is a measure, text, mark, choice or press. `today:{itemId}` is a choice; `reflection:{itemId}` is a text of up to 1,000 characters. |
| Rule 5 | A day move, or `frame.go:`, needs its own action words, never a screen's name (`OWN_WORDS`). |
| Hooks | `data-control`, with `data-value` and `data-label`; a row's marks are found inside its `data-code`. |

**Known limits, from 09:**
- A jump back over several phases, such as `frame.group:feel` from Do back to Opening, has no Undo. A move forward, or one phase back, has.
- Keep mine and Discard aren't browser-tested.
- On Do, "go to Close" may only open Close as a view rather than move the day. Either way is safe.

## Questions for Pablo, all answered on 17 December

| # | Question | Pablo's answer |
| --- | --- | --- |
| Q1 | Should a spoken yes cover only Start planning and Close day, or every control that moves the day? The others are Open today, Undo opening, Back to Feel, Start Do, Back to Plan, Go to Close, Back to Do, Plan tomorrow, Review and close, and the steps bar. | **Decided by Pablo on 17 December: "every one"**, as recommended. All 12 are marked "yes, asks first" in the tables; the code holds 13 names (above). |
| Q2 | Feel's words to numbers: very low 1, low 3, okay 5, good or high 7, very high 9, and a spoken number used as it is? | **Decided by Pablo on 17 December: "yes, as proposed"**. The list stands, a spoken number is used as said, and the result line shows the number. |
| Q3 | A note or reflection by voice: add your words to the end, or replace what's there? | **Decided by Pablo on 17 December: "add to the end"**. "Replace my note with…" replaces. Pages 02 and 05 apply it to the note and every reflection. |
| Q4 | The Account panel's Sign out, Disconnect Google and Close account: by voice too? | **Decided by Pablo on 17 December: "no, they stay taps"**. Voice opens the panel, and page 01 marks these three as tap only. |
| Q5 | Feel's four measures and note in one sentence is five steps, but a command allows three. Allow five on Feel? | **Decided by Pablo on 17 December: "yes, five on Feel"**. Other screens keep three, and R1 says so. |
