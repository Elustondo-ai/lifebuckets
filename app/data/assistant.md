# Assistant calls

[Source: assistant.ts](assistant.ts) holds the assistant's calls in the data layer. SPRINT-014 adds `command`, the [command bar](../features/daily-cycle/CommandBar.md)'s call, and SPRINT-015 sends the screen's controls with it. `ask` is the read-only question of the round microphone (GUI page 12, 05's page 23, S010-AC31). `transcribe` is dictation, for the small microphone inside a field (GUI page 25) and for the round one. The screens that use them are T8's.

```mermaid
sequenceDiagram
    participant V as Sheet or field
    participant A as assistant.ts
    participant C as client.ts
    participant S as Server
    V->>A: ask(question, screen, step, itemIds, checkIn on Feel)
    A->>C: saveNow: send the queue first, up to 10 s
    A->>S: POST /api/chatkit/ask
    S-->>A: {answer}, or {error}
    A-->>V: the answer text, or AssistantError
    V->>A: transcribe(recording)
    A->>S: POST /api/chatkit, input.transcribe
    S-->>A: {text}
    A-->>V: the text, for that field only
```

*Figure: Asking sends the queue first, so the tracker holds what the screen shows. Dictation only returns text.*

| Name | Contract |
| --- | --- |
| `askBody(request)` | `{question, screen, step, itemIds, item?, checkIn?}`. `item` names the one row whose Current Focus or reflection the screen shows (a workspace's bucket, a thinking step's) and is added to `itemIds`. The question is trimmed to 1 to 2,000 characters. Screen and step are lowercase names, such as `feel` or `workspace`, and `step` is null when there is none. Duplicate Item IDs go, and a check-in goes only on `feel`, passing `validCheckIn`. The body stays within 8 KB. Anything else throws before sending. |
| `ask(request, deps?)` | Offline: "The assistant needs a connection." Otherwise it sends the queue and waits for a confirmed save (`savedFirst`, Codex's finding E): a queue that times out, fails, pauses or is offline stops it, sending nothing, with "Your latest changes haven't reached your tracker yet…", since the server would read something other than the screen. Then it sends the question with a fresh ID token, and answers `answer`. A failed request gives "Not sent. Try again."; a refusal gives the server's `error`; an empty answer "No reply received. Please try again." |
| `commandBody(request, controls)` | SPRINT-015: a question's body plus `controls`, the controls the screen shows and lets you use (`ListedControl`: a name, `enabled: true`, and a value only for a measure or a mark). The list holds 1 to 200 entries, each name once. Every row a row control names (a mark, `name:`, `children:`, `reflection:`, `today:`) joins `itemIds`, so the server reads it. The body stays within `MAX_COMMAND_BYTES` (24 KB), sized on the seed's tree, while a question keeps 8 KB. Anything else throws before sending. |
| `command(request, controls, deps?)` | That body, sent to `POST /api/chatkit/command` after a confirmed save, as `ask` waits for one. It answers `{steps, answer, refused?}`. Steps that fail [`commandSteps`](commands.md) become "I didn't understand that. Nothing changed." with no step and `refused`. The server's own refusal keeps `refused`, so the bar shows it on its line. No step and no answer gives "No reply received. Please try again." |
| `transcribe(audio, deps?)` | `audio/webm`, `audio/ogg` or `audio/mp4`, up to 1 MB, as `{type: 'input.transcribe', params: {audio_base64, mime_type}}`. Answers `text`. Failures give "Dictation isn't available right now. Type instead." or the server's `error`. |
| `AssistantError` | `message` is what the sheet or field shows; `status` is the server's, when there is one. |
| `AssistantDeps` | `token`, `saveQueue`, `fetch` and `online`; by default `getChatToken`, `saveNow`, `fetch` and `navigator.onLine`. Tests pass their own. |

## Open points

- **Field names follow T6's server code**, read on 10 December while 09 was building it: 05's page 23 lists what the body carries but not the names. 09 still has to confirm them.
- **Who may dictate.** `POST /api/chatkit` serves only the owner (`may_use_assistant`), so another user's field microphone gets 403. The screens should show it only where `state.assistant` is true.
- Nothing is kept: no thread, no answer and no recording stay in the browser after the call.

Tests: [assistant.test.md](assistant.test.md).

**Sprint 012.** Both calls send the membership's regId as `X-LifeBuckets-Registration` (`regId` from client.ts); without it the server answers 409 `membership_changed`.
