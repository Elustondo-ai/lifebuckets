# Command steps tests

[Source: commands.test.ts](commands.test.ts) checks [commands.ts](commands.md) and `command` in [assistant.ts](assistant.md) with a stub fetch.

| Test | Checks |
| --- | --- |
| The three listed steps | `open`, `menu` and `color` pass through; an empty list is no step. |
| Anything else | An unknown step, screen, mark or color, an empty row, a bare string, or four steps make the whole list null (C8). |
| The line | What was heard and what changed, for a color, a screen and the menu (C7). |
| Sending | The queue goes first, then `POST /api/chatkit/command`. |
| Bad steps | Steps that fail the page's check become "I didn't understand that. Nothing changed.", with no step. |
| Answers and refusals | A question's answer passes through; the server's 429 is an `AssistantError` with its message. |
