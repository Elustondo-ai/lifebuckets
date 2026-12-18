# The assistant's help and field dictation

[Source: help.spec.ts](help.spec.ts) checks the bottom bar's answers (the round microphone until SPRINT-014, now the [command bar](../daily-cycle/voice-commands.spec.md)) and the small microphone inside a text field, GUI page 16's GS-26 and GS-27, for S010-AC31. The simulated provider answers fixed text, so no model is called, and speech is stubbed in the page.

```mermaid
flowchart LR
    m["Round microphone"] --> s["Sheet: privacy line,<br/>type, check, Send"] -->|"question, screen, step, Item IDs"| a["POST /api/chatkit/ask"]
    f["Field microphone"] -->|"words"| t["Its own field only"]
```

*Figure: Two microphones, two jobs: one asks the assistant, the other only types.*

| Test | Shows | Criteria |
| --- | --- | --- |
| GS-26 | With no speech support, the command bar shows its notice when focused, C10's line in the words Pablo chose on 17 December (where the information stays, what goes to OpenAI and for how long, and that it asks before moving the day); words that are no command go once to the command route, with A to G's screen, its Item IDs A1 and A2 but not B2, the controls it shows (C2), and no token; the answer shows, nothing is written and no cycle event or change is sent; the answer opens in the sheet, and Close forgets it | S010-AC31; S014-AC05 |
| GS-27 | A stubbed recognizer hears "a short walk"; the field microphone types it into "Today's engagement with Mind", and no request reaches `/api/chatkit` or the assistant | S010-AC31 |
| R1 M3 | On a workspace the ask names its own item (`item`), with its children among the Item IDs; on the thinking list it names none, so the server sends no Current Focus or reflection for rows that don't show them | S010-AC31 |

Field dictation uses the browser's speech recognition first; only an owner without it records audio for `input.transcribe` (`app/data/assistant.ts`), so GS-27's stub keeps everything in the browser. Asking sends the device's queue first and waits up to 10 s for it, as 05's page 23 says ("as Close day does"); Pablo confirmed this on 10 December 2026 ("Yes (Rec.)"). Run with `npm run test:e2e`.
