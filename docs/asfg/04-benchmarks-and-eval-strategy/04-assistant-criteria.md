# Assistant criteria

The owner opens the Assistant from the life map to chat with GPT, by typing or by dictating a message they can edit before sending.
These criteria come from the Sprint 004 and Sprint 005 plans (`docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md` and `docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md` at `5737a9b`). They judge whether the chat works safely; nothing yet judges whether its replies are useful.

![The Assistant on a 390-pixel phone viewport. A "← Life map" link sits above the title "Assistant", with the subtitle "Local test · simulated replies" and a "New chat" button. The chat area shows the greeting "A little space to talk." and a "Say hello" starter. At the bottom is a message box with a microphone button and a notice that chats are temporary.](../../09-engineering/sprint-005/assistant-phone-dictation.png)

*The Assistant before the first message: the Sprint 005 capture from 13 September 2026, as held at this path at commit `5737a9b`, with the simulated chat provider and a synthetic account. The browser tests rewrite this file whenever the Assistant check runs.*

```mermaid
sequenceDiagram
    participant B as Owner's browser
    participant S as LifeBuckets chat server
    participant G as OpenAI
    B->>S: Message or audio, with a Firebase ID token
    Note over S: Valid token, or 401<br/>Production owner, or 403<br/>Size, rate and one-run limits
    S->>G: Conversation text or bounded audio only
    Note over S,G: No life-map data is sent<br/>The API key never leaves the server
    G-->>S: Reply or transcription
    S-->>B: Streamed reply, or editable text
    Note over B: Dictated text is sent only<br/>when the owner presses Send
```

*Figure: The checkpoints on one request. Each note is a criterion a test can observe.*

| Area | Success a check can observe | Sources |
| --- | --- | --- |
| Getting there and back | A link opens `/assistant`; returning to the map keeps pending local colors | Sprint 004 |
| Real conversation | "Say hello" sends a real request and a greeting streams back; a typed follow-up works; static text is never presented as GPT output | Sprint 004 |
| Access | A missing or invalid token is refused before any provider call. In production, any other account is refused. Another owner's thread is refused | Sprint 004 and its [hosted candidate](../09-build-and-test-cycle/10-sprint-004-hosted-candidate.md) |
| Privacy | No lucket data reaches GPT. The key is absent from bundles, browser storage, responses and logs | Sprint 004 |
| Temporary chats | Refresh or New chat starts afresh; a lost or expired conversation recovers through New chat; the screen says chats are temporary | Sprint 004 |
| Failures | Loading, offline, expired sign-in and provider errors leave the page usable, with sanitized messages | Sprint 004 |
| Dictation | A labeled microphone asks for permission and shows when it is listening. Speech becomes editable text, sent only by the owner. Denial, cancellation, silence and failure leave typing usable | S005-AC01–AC04 |
| Audio handling | Only WebM, Ogg or MP4 up to 1 MB, authenticated and processed ephemerally; no audio or transcript is stored or logged | S005-AC06 |
| No regressions and real devices | Earlier chat behavior still passes; phone and desktop checks record what actually works | S005-AC05, AC07 |

## Known shortfalls and gaps

- *Documents report* that the ChatKit 1.6.1 microphone button has no accessible name and sits in a cross-origin frame, so S005-AC01 is not fully met (`docs/09-engineering/sprint-005/validation.md` at `5737a9b`; see [09's Sprint 005 page](../09-build-and-test-cycle/11-sprint-005-dictation.md)).
- The owner's phone microphone check (Sprint 005) and the phone keyboard check (Sprint 004) are recorded as pending.
- **Reply quality is not evaluated.** The live checks only showed that GPT answered a greeting and one general question. There are no criteria for usefulness, accuracy, tone, safety or cost per conversation. Purpose must first decide whether the Assistant belongs to LifeBuckets; see [deferred evaluations](07-deferred-evaluations.md).
