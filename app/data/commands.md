# Command steps

[Source: commands.ts](commands.ts) holds SPRINT-014's command steps ([page 55](../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)): their types, the page's own check of the server's list, and the line the [command bar](../features/daily-cycle/CommandBar.md) shows. Nothing here touches the screen.

| Name | Contract |
| --- | --- |
| `CommandStep` | `{do: 'open', screen}`, `{do: 'menu'}`, `{do: 'next'}` (the forward button) or `{do: 'color', itemId, mark, color}`. |
| `COMMAND_SCREENS` | The menu's screens and their menu labels: Awareness, Feel, Whole-life overview, Daily planning A–G, Detailed thinking, Do, Close, LifeBuckets tree. |
| `MARK_FIELD`, `MARK_KIND` | A circle is `status` ("Status for …"); a square is `actionStatusDay` ("Action for …"). |
| `commandSteps(value)` | The steps, or null when the list is not an array, holds more than three, or any step is off the list (C8). |
| `doneLine(words, steps, changes, pressed?)` | "“{words}” · " and what each step did: "Menu opened", "{button} pressed", "{label} opened", "{row}'s {mark} is now {color}". |
| `Change` | One color a command changed, kept for Undo: row, name, field, mark, `from` and `to`. |

The fetch is `command` in [assistant.ts](assistant.md). Tests: [commands.test](commands.test.md).
