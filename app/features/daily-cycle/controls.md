# Voice controls

[Source: controls.ts](controls.ts) is SPRINT-015's generic path on the page ([page 56](../../../docs/asfg/07-planning/56-sprint-015-voice-for-every-control.md), S015-AC02). It finds which controls the current screen shows, by their stable names in 08's [voice catalog](../../../docs/asfg/08-low-level-design/voice/README.md), and checks a command's steps again before any runs. No code is written per button. The [phrase table](voice-phrases.md) is the registry: a control it doesn't name is never listed.

**How a screen names a control.** The control's element carries `data-control="{name}"`, plus `data-value` where it has a value and `data-label` for the line (E4). A row's marks need no attribute: they are the color buttons inside its `data-code`, named `square:{itemId}` or `circle:{itemId}`. The menu's screens are `frame.go:{screen}`, offered while ☰ is shown.

| Name | Contract |
| --- | --- |
| `kindOf(name)`, `limitOf(name)` | The kind (`measure`, `text`, `mark`, `choice`, `press`) and the text limit, from the registry. A name ending in `{…}` covers every name with that prefix. |
| `movesDay(name)`, `askLine(name, label)` | Pablo's Q1: the 13 names of the 12 controls that move the day, and "Say yes to {what}." in the table's words, where `{…}` is the control's label ("move the day back to Opening"). |
| `needsYes(name)` | A day move, or a control the registry marks `asks` (Discard): either waits for a yes, and `askLine` uses the registry's words for it. |
| `undoOf(name)`, `ownLine(name)` | The registry's `undo` ("none", "again", "square" for Do's Done, or the control whose press undoes this one) and whether the control writes the bar's line itself (`frame.undo`). |
| `isYes`, `isNo`, `plainWords` | The yes and no lists, matched exactly after lowercasing and dropping punctuation, so "Yes." counts and "yes and set stress to 10" doesn't (C3). |
| `isShown(element)`, `isEnabled(element)` | Shown means connected, with no `hidden`, `inert` or `aria-hidden` on it or an ancestor, and visible to `checkVisibility`. So a mark in a closed category of the tree is left out of the list (R2, D4). Enabled means not `:disabled`, `aria-disabled`, or `data-disabled`. |
| `screenControls(root, goTo)` | The controls shown and enabled, each once: registered hooks, the marks that are buttons, the tree's own rows (a category, a bucket's sub-buckets, a name, found in the life map), `frame.next` and `frame.back` as aliases for the bar's outlined buttons whatever their own names (never a dark one), and the menu's screens. Each comes with what the route is told (`listed`), its element, kind and label, and a text's words as read (`snapshot`), so a step can tell they changed before it applies. |
| `checkSteps(steps, found, {feel, words, note})` | Checks every step, and refuses the whole command if one fails (R2, R4, C3, C7). Feel allows five steps, other screens three. A control not shown answers "You can't do that on this screen. Nothing changed." Each kind takes only its values. A button, and so a day move, must be last. A repeated control is refused. A note's words must appear in what was said, compared without case or punctuation, and the note must still fit its limit after the change. |
| `noteAfter(note, mode, text)` | Q3: adds on a new line, replaces, or clears. |
| `shownColor(button)` | The color a mark button shows, from its indicator. |

Tests: [voice.test](voice.test.md) and the browser [voice-commands.spec](../../../e2e/daily-cycle/voice-commands.spec.md).
