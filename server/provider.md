# Provider boundary

[Source: provider.py](provider.py) is the only code that calls a model. The chat stays text-only. The ask and command routes ([05's page 23](../docs/asfg/05-high-level-design-and-architecture/23-v2.1-assistant-route.md)) also send what the current screen shows, and nothing else: never an identity, a token, or a row the screen does not show. OpenAI keeps no stored application state (`store=False`) and does not train on the content. Its abuse-monitoring logs may hold it for up to 30 days, which is why the bar's notice says so (C10).

| Name | Contract |
| --- | --- |
| `ASK_INSTRUCTIONS` | The read-only help: one screen, answered briefly, changing nothing. |
| `PHRASES`, `phrase_table()` | SPRINT-015's one phrase table, `app/features/daily-cycle/voice-phrases.json` ([its page](../app/features/daily-cycle/voice-phrases.md)), read once. The container holds only the server, where the real provider runs, so there the table reads as empty. |
| `said(words)` | Words as the table compares them: lowercase, straight apostrophes, single spaces, no closing stop. |
| `table_steps(steps, screen)` | A table row's steps as the model would give them. `{Name}`, in a mark or a screen's control such as `awareness.note:{Mind}`, becomes the one row of that name, full or as shown, on the screen, or a "Which one?" question when no row or two rows match. The first of several accepted values is used, and Not set becomes `not-set`. A control the screen doesn't list is kept, so the server's check refuses it. |
| `SimulatedProvider` | Fixed answers, so tests and local runs never call a model. `command` answers from the phrase table: the row for this screen, else the row for any screen; of several rows with the same words, the first whose controls the screen lists (a list and a step of detailed thinking share "next"). A fixture's variant counts as its base screen, and a fixture as the catalog's name for its body's screen (`table_screen`). Words the table doesn't hold get a plain answer and no step: it never guesses (E3). `answer`, `transcribe` and `reply` are fixed texts. |
| `OpenAIProvider` | Uses the server's key and model, with no retries. `answer` has 30 seconds and 256 output tokens. `command` has 15 seconds, strict `COMMAND_SCHEMA` output and 600 tokens, and lists a screen's squares before its circles, since the page finds a row's circle first and the square is a mark's usual meaning; an incomplete or unreadable answer is None, which the check treats as not understood. A failed command logs only the error's class, HTTP status and OpenAI's code and param. `transcribe` uses `gpt-4o-mini-transcribe` and refuses empty or over-long text. `reply` streams the chat. |
| `ProviderUnavailable` | A safe public message, never a provider body. |

Tests: [test_commands](tests/test_commands.md) for `command`, and [test_chat](tests/test_chat.md) for the chat, dictation and the ask route.
