# Assistant errors, provider boundary and configuration

This page continues the [chat endpoint](08-assistant-endpoint.md) contract. It covers what the owner sees when a request fails, what the server sends to OpenAI, and the configuration the server demands before it starts.

```mermaid
flowchart TD
    s["Chat server starts"] --> p{"Firebase project<br/>declared?"}
    p -- no --> closed["Runs closed:<br/>every chat gets 503"]
    p -- yes --> prod{"Production?"}
    prod -- yes --> checks{"Production<br/>checks pass?"}
    checks -- no --> stop["Refuses to start"]
    checks -- yes --> live["Live tokens, OpenAI,<br/>owner only"]
    prod -- no --> demo{"Exact local<br/>emulator?"}
    demo -- no --> stop
    demo -- yes --> local["Emulator tokens,<br/>simulated or OpenAI"]
```

*Figure: Start-up decisions in `configured_app()` and `FirebaseVerifier`. An emulator token can never be accepted for a live project.*

- **Firebase project declared:** `CHATKIT_FIREBASE_PROJECT` is set.
- **Production:** `CHATKIT_ENV=production`, running on Cloud Run (`K_SERVICE` set), or any project that is not a `demo-` project.
- **Production checks:** the LifeBuckets project, no variable containing `EMULATOR`, `CHATKIT_PROVIDER=openai`, `CHATKIT_MODEL=gpt-4.1-mini`, an owner UID of at most 128 characters in `CHATKIT_OWNER_UID`, and `OPENAI_API_KEY`.
- **Exact local emulator:** project `demo-lifebuckets` with the Auth emulator at `127.0.0.1:9099`.

## What the owner sees

| Status | Server meaning | Browser message |
| --- | --- | --- |
| 400 | Invalid request, non-text input, length, browser-chosen model, or bad audio | "Please send only text, up to 2000 characters." |
| 401 | Missing or invalid token | "Your session expired. Return to your life map and sign in." |
| 403 | Not the owner, or another owner's thread | "Assistant is restricted to the personal owner, or this conversation is unavailable." |
| 404 | Thread expired | "This conversation expired. Start a new chat." |
| 429 | Reply running, rate limit, or thread or conversation capacity | "Please wait before sending another message." |
| 413, 503, other | Too large, not configured, or internal failure | "Assistant is unavailable. Check the server and try again." |

The browser picks its message from the status code alone, in [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx). Three cases mislead:
- A dictation error (400) is reported as a text-length problem.
- A full conversation (429) says "wait", although waiting will not help: only a new chat will.
- A request over 1.4 MB (413) looks like a server outage.

**Proposed:** show the server's `error` text, which is already written to be safe, and fall back to the status message only when it is missing. This changes code, so it would need a sprint and 09 Build and Test.

## Provider boundary

- Only message text crosses to OpenAI: the 20 most recent thread items, as user and assistant turns. No owner ID, token or life map data is sent.
- Model, instructions, a 256-token output limit, a 30-second timeout, no retries and `store=False` are fixed on the server. The instructions tell the model it cannot see the owner's map.
- **GUI v2.1 changes this.** On 10 December 2026 Pablo chose that the assistant's help may read the whole screen ([choice 7](gui-specs/v2/06-decisions.md)). A new read-only route, `POST /api/chatkit/ask`, sends OpenAI what the screen shows: tracker rows and, on Feel, the check-in ([05 page 23](../05-high-level-design-and-architecture/23-v2.1-assistant-route.md)). This page still describes the built chat until v2.1 is built.
- An empty reply ends with "No reply received. Please try again." Provider failures become generic messages; provider error bodies are never shown or logged.
- Dictation uses `gpt-4o-mini-transcribe`. An empty transcript, or one over 2,000 characters, counts as a failure.
- The simulated provider returns fixed replies and a fixed transcript, so local tests never call OpenAI.

## Thread storage

Threads live in one process's memory for 30 minutes, with no attachments and no lookups across owners. A restart loses them, and the chat screen says so.
Whether history should persist, and how the server could scale beyond one instance, are architecture questions for 05.
