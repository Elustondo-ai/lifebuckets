# Voice command tests (server)

[Source: test_commands.py](test_commands.py) checks [commands.py](../commands.md), the providers' `command` and `POST /api/chatkit/command`, with the simulated tracker and no model call.

| Group | Checks |
| --- | --- |
| The check | Listed steps on shown rows pass, without their unused fields; a question keeps its answer; a row not shown, an unknown color, mark, screen or step, a color after an open, a repeated mark or a non-step refuse everything; four steps refuse everything; malformed output is not understood. |
| Simulated provider | "Go to Plan", "show me the tree", "open the menu", "Mark Mind red" and "mark home's circle blue" give their steps; a question, an unknown name or a name on two rows give none. |
| The route | One tracker read and no write; a question gets no step; a row the screen does not show is neither sent nor accepted; owner only, checked before any read; commands and questions share 10 a minute; a provider failure answers 503 and the log holds codes only. |
| Dev only | `LIFEBUCKETS_ASSISTANT_EVERYONE=on` refuses to start outside `lifebuckets-dev`; on dev, "on" lifts the owner rule and any other value keeps it. |
| OpenAI provider | Strict `json_schema` output, the screen as JSON in its own message, `store=False`; incomplete or unreadable output is None. |
