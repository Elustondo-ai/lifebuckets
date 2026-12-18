# Command steps tests

[Source: commands.test.ts](commands.test.ts) checks [commands.ts](commands.md), and `command` and `commandBody` in [assistant.ts](assistant.md), with a stub fetch.

| Test | Checks |
| --- | --- |
| Five steps of each kind | A measure's number or null, a mark's color, a note's mode with text, and a button with nothing pass through; an empty list is no step. |
| Anything else | The old `do` steps, an empty or wrongly formed name, an extra field, a measure of 11 or 2.5, a purple mark, a number or text that isn't a note's, a bare string, or six steps make the whole list null (C8). |
| The line | What was heard, then what changed, in order; "Nothing to change" with no part (R5, C7). |
| Sending | The queue goes first, then `POST /api/chatkit/command` with the screen and its controls. A row a mark names joins `itemIds` (C2). |
| Lists that can't go | Empty, a name twice, over 200, or a body over 24 KB throw before sending. |
| Wrong shapes | Steps of the wrong shape become "I didn't understand that. Nothing changed.", with no step and `refused`; the server's `refused` passes through. |
| Answers and refusals | A question's answer passes through; the server's 429 is an `AssistantError` with its message. |
| A confirmed save first | Codex's finding E, written to fail first: a queue that times out, fails, pauses or is offline stops the command, and nothing is sent. |
