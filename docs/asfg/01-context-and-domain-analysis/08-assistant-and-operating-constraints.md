# Assistant and operating constraints

The Assistant is a proof of concept that has been released to one person. Its limits keep cost, abuse and state small enough for a single server process.
The release and test tooling adds its own constraints, which future work inherits.

```mermaid
sequenceDiagram
    participant B as Browser Assistant
    participant H as Firebase Hosting
    participant S as Chat server (Cloud Run)
    participant A as Firebase Auth
    participant O as OpenAI
    B->>H: POST /api/chatkit with ID token
    H->>S: forward to lifebuckets-chat
    S->>A: verify ID token
    A-->>S: uid
    Note over S: owner allowed? body up to 1.4 MB?<br/>text 1 to 2000 characters, no attachments?<br/>no reply already running? at most 10 per minute?
    S->>O: last 20 items, store=False, 30 s limit
    O-->>S: streamed text, at most 256 tokens
    S-->>B: server-sent events
    Note over S: thread kept in memory for 30 minutes
```

*Figure: The checks one chat message passes, in the order [`server/app.py`](../../../server/app.py) applies them.*

## Assistant limits in code

| Limit | Value |
| --- | --- |
| Who may chat | A valid Firebase ID token. In production, only the UID in `CHATKIT_OWNER_UID` (others get 403). |
| Message | Typed text of 1–2,000 characters. No attachments, no quoted text, no model or tool chosen by the browser. |
| Dictation | WebM, Ogg or MP4 audio, at most 1 MB, transcribed by `gpt-4o-mini-transcribe`. |
| Pace | One reply at a time per owner. At most 10 messages or dictations a minute. |
| Conversations | At most 10 per owner and 200 in total, kept 30 minutes, up to 100 items each (new messages are refused from 98). |
| Reply | 30-second limit, at most 256 output tokens, the last 20 items as context. |
| Hosting | Cloud Run with 0 to 1 instances, concurrency 8, 1 CPU, 512 MiB, 60 s timeout, one uvicorn worker, no access log. |

Because state lives in process memory, these limits only hold with **one instance**. A restart or a cold start drops every conversation, and the screen says so.

## Operating constraints

- **People gate every change.** Agents do not commit, push, merge or deploy without the owner's word ([README](../../../README.md), [AGENTS.md](../../../AGENTS.md)). [`deploy.py`](../../../scripts/chatkit/deploy.py) refuses to act without `--execute`, the exact reviewed commit, a clean tree and a hard-coded branch.
- **Local tests demand an isolated machine.** The test runner insists on the exact loopback ports 8080, 9099 and 4173. It refuses ports already in use and any non-demo `GCLOUD_PROJECT`, and it clears cloud credentials from its environment.
- **Toolchain.** Node 22.12–24 (24 for hosted builds), Java 21 for the emulators, Python 3.12–3.14 with a virtual environment in `server/.venv`, and `gcloud` for releases.
- **One region.** Cloud Run, the secret and, per the documents, Firestore are all in `northamerica-northeast1` (Montréal).
- **One reload shows a new release.** Since Sprint 006 the service worker takes over at once and asks the network first, so tabs need not close. Offline, or after 3 seconds, it serves the cached shell ([`e2e/build-shell.mjs`](../../../e2e/build-shell.mjs)).
