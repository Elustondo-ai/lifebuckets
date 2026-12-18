# Voice tests

[Source: voice.test.ts](voice.test.ts) checks the [phrase table](voice-phrases.md), the catalog's coverage and [controls.ts](controls.md), in Vitest's Node environment, rendering screens to markup as [cycle.test](cycle.test.md) does.

| Group | Checks |
| --- | --- |
| Coverage (E2) | Every stable name on catalog pages 01 to 06 is exactly one of: built, waiting for its build step, or tap only. No registry name is missing from the catalog. Every built control has a phrase, and no phrase uses an unbuilt one. Every built control has its hook on Feel, A to G, a view, New day, an older day, Awareness and its red areas, the overview, detailed thinking, or the menu detailed thinking's list, a step and the list's end, a bucket's page, the tree, Do, Close, Closed, (a name with `{…}` by its prefix): its `data-control`, a row's color button in `data-code`, each menu screen's `frame.go:`, or the steps bar's `frame.group:feel`. Hooks drawn only after a tap or a command (the sync panel's, the line's Undo, an older day's notice, a refused reflection's Keep mine and Discard) are found in the source, written on the element. Controls found from the page instead (`frame.next` and `frame.back` as aliases, the tree's rows) are checked by their markup. The 13 day-moving names are in the catalog, and no tap-only name is hooked. |
| Feel's hooks (E4) | Each measure shows its value (empty for Not set) and label; the note and both bar buttons are named. The body calls Feel `feel` while the code calls it `check-in` (C4). |
| The page's checks | Each kind takes only its values. A control not shown gets R2's line. A button, and so a day move, comes last. Feel allows five steps, other screens three. A note's words must have been said, and the note must still fit at 280 characters (C7). A note adds on a new line, replaces or clears (Q3). |
| The yes (C3) | "Yes.", "okay" and "Go ahead" count; "yes and set stress to 10", "yesterday" and "start planning" don't. The 12 controls are known, and Start planning asks "Say yes to start planning." |
| The notice (C10) | The bar's line is the one Pablo chose on 17 December, word for word. |
