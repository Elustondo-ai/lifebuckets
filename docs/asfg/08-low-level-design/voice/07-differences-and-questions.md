# Where the spec and the code disagree, and questions for Pablo

This is a reference page for the [voice catalog](README.md), which carries the visuals. These differences were found while matching every control in GUI pages 01 to 25 against the code at cd629b1. Each one is flagged, not decided. The catalog's rows follow the code, which is what voice will press, and note the difference.

## Spec and code disagree

| # | Control | Spec says | Code does | Who settles it |
| --- | --- | --- | --- | --- |
| D1 | Awareness's "Undo opening" | Phase events are dark (GUI 01). Undo opening sits in the back slot (GUI 17, row 7). | It's drawn outlined, the only phase event that is (`Awareness.tsx`:31). Voice treats it as moving the day either way. | **Decided by Pablo on 17 December: "yes, make it dark"**. GUI 17 row 7 records it; 09 makes the change (below) |
| D2 | The steps line's "A–G planning ✓" | An earlier step opens that step (GUI 01, row 2), without saying which category | It always opens category G (`DailyCycle.tsx`:240) | GUI Specs |
| D3 | The assistant | GUI 01 row 5, GUI 12 and GUI 25: a round read-only microphone with a check step, which answers "I can't change anything yet" | SPRINT-014's full-width bar acts on commands. The sheet only shows answers, and its listening and check stages can't be reached (`AssistantBar.tsx`:37–53). | GUI Specs, under page 55's C1 |
| D4 | Marks in the tree | A command changes only a mark on the screen (page 55, C3) | Marks inside a closed category stay in the page and in the screen's list, so a color command can change a mark you can't see (`CommandBar.tsx`) | 09, under R2 |
| D5 | "go to a screen" | Nothing is claimed that didn't happen (page 55, C8) | If the menu entry is missing, it stops but still says "{screen} opened" (`CommandBar.tsx`:101) | 09 |
| D6 | A tap on a red square | GUI 08's intro: red or yellow goes to green. GUI 02: red goes to yellow. | Red goes to yellow (`model.ts`:83). Voice sets colors directly, so it isn't affected. | GUI Specs |
| D7 | The Account panel | GUI 02: "Link a different tracker", "Sign out and clear this device". GUI 32: Connect, Reconnect, Disconnect Google, Sign out, Close account. | GUI 32's five, plus "Link a different tracker" (`AccountMenu.tsx`:27–34) | GUI Specs |
| D8 | Bar buttons in mockups | GUI 01: the page wins over the mockups | Mockups draw outlined steps dark ("Next: B · Things") and Do's dark "‹ Back to Plan" outlined. The code follows the pages. | Captions only |

## A change to record

SPRINT-014's `next` refuses a dark button: "moves your day, so tap it yourself" (page 55, line 38, and C5). This catalog lets voice press a dark button after a yes (R3). That is Pablo's SPRINT-015 decision as relayed by 00, extended to every control that moves the day by his Q1 answer, so page 55 should get a one-line pointer here when the sprint closes, as C1 did.

## For 09: D1, and hooks for stable names

**D1 is a one-class change.** In `Awareness.tsx`, Undo opening's back slot gains `dark: true`, as Close's "‹ Back to Do" has (`CloseDay.tsx`:117). The bar then draws it with the `dark` class instead of `outline`. Nothing else changes: it still sends `cancel`, appears only while the day has no marks or reflections, and is disabled offline.

The code has no `data-testid`, and a mark's label changes with its color. Several bar buttons have no `aria-label`: "Next: {category}", "Continue: Detailed thinking", "Start Do", "Start: …", "‹ Previous", "‹ The list", "Plan {date} now" and the bar's Return. A bucket's page has no `data-code` around its own marks. So R2's "find it by its stable name" needs one hook per control, such as `data-control="check-in.energy"`, and the bar sends the list of hooks that are shown and enabled. How to add the hooks is 09's choice.

## Questions for Pablo, all answered on 17 December

| # | Question | Pablo's answer |
| --- | --- | --- |
| Q1 | Should a spoken yes cover only Start planning and Close day, or every control that moves the day? The others are Open today, Undo opening, Back to Feel, Start Do, Back to Plan, Go to Close, Back to Do, Plan tomorrow, Review and close, and the steps bar. | **Decided by Pablo on 17 December: "every one"**, as recommended. All 12 are marked "yes, asks first" in the tables. |
| Q2 | Feel's words to numbers: very low 1, low 3, okay 5, good or high 7, very high 9, and a spoken number used as it is? | **Decided by Pablo on 17 December: "yes, as proposed"**. The list stands, a spoken number is used as said, and the result line shows the number. |
| Q3 | A note or reflection by voice: add your words to the end, or replace what's there? | **Decided by Pablo on 17 December: "add to the end"**. "Replace my note with…" replaces. Pages 02 and 05 apply it to the note and every reflection. |
| Q4 | The Account panel's Sign out, Disconnect Google and Close account: by voice too? | **Decided by Pablo on 17 December: "no, they stay taps"**. Voice opens the panel, and page 01 marks these three as tap only. |
| Q5 | Feel's four measures and note in one sentence is five steps, but a command allows three. Allow five on Feel? | **Decided by Pablo on 17 December: "yes, five on Feel"**. Other screens keep three, and R1 says so. |
