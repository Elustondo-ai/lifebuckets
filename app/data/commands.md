# Command steps

[Source: commands.ts](commands.ts) holds the voice command's steps, which SPRINT-014 built ([page 55](../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)) and SPRINT-015 made generic ([page 56](../../docs/asfg/07-planning/56-sprint-015-voice-for-every-control.md)). It has their types, a shape check of the server's list, and the line the [command bar](../features/daily-cycle/CommandBar.md) shows. Nothing here touches the screen. The page's own check against the controls shown is in [controls.ts](../features/daily-cycle/controls.md).

| Name | Contract |
| --- | --- |
| `CommandStep` | `{control, value?, text?}`: a control by its stable name in 08's catalog. The value is a measure's 0 to 10 or null for Not set, a mark's color, a note's or reflection's mode (`add`, `replace`, `clear`) with the user's words as `text`, or a For today choice (`TODAY_CHOICES`: done, still, not-today). |
| `CommandAnswer` | `{steps, answer, refused?}`. `refused` means no step because the server's check refused, so the bar shows the answer on its line instead of in the sheet. |
| `MAX_STEPS`, `MAX_STEPS_ON_FEEL` | 3, and 5 on Feel's check-in (Q5). |
| `commandSteps(value)` | The steps, or null for any other shape: not an array, more than five steps, a name not in the catalog's form, an unknown field, a value outside the allowed kinds, or text on anything but a note mode (C8). |
| `Change` | One thing a command changed, kept for Undo: a mark's color, a field's value (`control`, `label`, `from`, `to`), the day's phase (null for no day open), or a panel a press opened or closed, undone by pressing its `element` again or the `control` named. |
| `doneLine(words, parts)` | "“{words}” · " followed by what changed, in order, or "Nothing to change" (R5, C7). |

The fetch is `command` in [assistant.ts](assistant.md). Tests: [commands.test](commands.test.md).
