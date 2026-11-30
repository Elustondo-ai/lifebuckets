# The Assistant chat path

The Assistant page lets the owner chat with GPT by typing or dictating. It is the only part of LifeBuckets that runs our own server code.
Every request proves who is asking before any paid work starts, and nothing about the owner's life map ever reaches OpenAI.

```mermaid
sequenceDiagram
    participant W as ChatKit widget
    participant C as client.ts
    participant H as Firebase Hosting
    participant S as Chat server on Cloud Run
    participant O as OpenAI API
    W->>C: getChatToken()
    C-->>W: fresh Firebase ID token
    W->>H: POST /api/chatkit with Bearer token
    H->>S: rewrite to lifebuckets-chat
    S->>S: verify token, check owner, size and rate limits
    S->>O: last 20 messages as text, store=false
    O-->>S: streamed text
    S-->>W: server-sent events
```

*Figure: One chat turn as the code performs it. Dictation follows the same path, but the server sends the audio for transcription and returns the text to the composer for the owner to review.*

## Who is responsible for what

The Sprint 004 integration design (`docs/07-planning/sprints/sprint-004-chatkit-poc/02-integration-design.md` at commit `5737a9b`) proposed five boundaries. Code shows each one built:

| Boundary | Built as | Responsibility |
| --- | --- | --- |
| Assistant UI | [`assistant.tsx`](../../../app/routes/assistant.tsx), [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx) | Loads the widget, checks server health, shows offline and error states, starts a new chat |
| Session bridge | `getChatToken()` in [`client.ts`](../../../app/data/client.ts) | Fetches a token just before each request; refuses if the session changed meanwhile |
| Backend transport | [`app.py`](../../../server/app.py), [`auth.py`](../../../server/auth.py) | Verifies the token, applies the owner allowlist and limits, dispatches the ChatKit protocol |
| Provider adapter | [`provider.py`](../../../server/provider.py) | Fixes model, instructions, 256 output tokens and a 30-second timeout; hides provider error bodies |
| Thread store | [`store.py`](../../../server/store.py) | Keeps each owner's threads in process memory for 30 minutes |

Why a Python ChatKit server, and not the alternatives, is recorded in the [chat server runtime decision](decisions/Assistant%20chat%20server%20runtime/README.md).

## Guards in the code

- **Identity**: the server derives the user from the verified token, never from the request body. In production it also requires the configured owner UID.
- **Input**: typed text of 1 to 2,000 characters, no attachments, and no model or tool chosen by the browser. Audio is WebM, Ogg or MP4, up to 1 MB.
- **Load**: one reply at a time per owner, 10 messages or dictations per minute, 10 conversations per owner and 200 in total, about 100 items per conversation.
- **Privacy**: OpenAI receives conversation text or audio, with no identity, token or map data. The instructions tell the model it has no access to the life map.
- **Secrets**: the OpenAI key exists only on the server, injected from Secret Manager in production.

## Known weaknesses

- The widget script `chatkit.js` loads at runtime from OpenAI's CDN without a pinned version, while the React binding is pinned at 1.6.1. A CDN change can alter the page without a release.
- Conversations disappear on restart, redeploy or scale-to-zero. The page says so.
- Rate limits and the one-reply guard live in process memory, which is one reason for the single instance described in [scaling and state](05-scaling-and-state.md).
