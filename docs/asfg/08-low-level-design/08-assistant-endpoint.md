# The Assistant chat endpoint

The Assistant lets the signed-in owner chat with a GPT model and dictate messages. The browser uses OpenAI's ChatKit widget, and every request goes to one LifeBuckets endpoint, `POST /api/chatkit`, served by the Python chat server.
This page specifies what that endpoint accepts and returns. It is drawn from the code and from the interface part of the Sprint 004 integration design, `docs/07-planning/sprints/sprint-004-chatkit-poc/02-integration-design.md` at commit `5737a9b`. The numeric limits are listed by [01 Context](../01-context-and-domain-analysis/08-assistant-and-operating-constraints.md).

```mermaid
flowchart TD
    r["POST /api/chatkit"] --> a{"Configured?"}
    a -- no --> e503["503"]
    a -- yes --> b{"Valid token?"}
    b -- no --> e401["401"]
    b -- yes --> c{"Owner allowed?"}
    c -- no --> e403["403"]
    c -- yes --> d{"Valid request,<br/>under 1.4 MB?"}
    d -- "too large" --> e413["413"]
    d -- invalid --> e400["400"]
    d -- yes --> f{"Own, live<br/>thread?"}
    f -- expired --> e404["404"]
    f -- "not yours" --> e403b["403"]
    f -- yes --> g{"Content within<br/>limits?"}
    g -- no --> e400b["400"]
    g -- yes --> h{"Rate and<br/>capacity OK?"}
    h -- no --> e429["429"]
    h -- yes --> p["ChatKit server:<br/>stream or JSON"]
```

*Figure: Check order in [`server/app.py`](../../../server/app.py), simplified: audio format is actually checked just before the thread. "Owner allowed" applies in production only. "Rate and capacity" covers a reply already running, the per-minute limit and conversation limits. Owner identity comes only from the verified token.*

## Requests

- **Header:** `Authorization: Bearer <Firebase ID token>`, at most 8,192 characters. The browser asks Firebase for the current token immediately before each request and never stores it.
- **Body:** a ChatKit protocol request. Allowed types: `threads.create`, `threads.add_user_message`, `input.transcribe`, `threads.get_by_id`, `threads.list`, `items.list` and `threads.delete`. Any other type gets 400.
- **Messages** (`threads.create`, `threads.add_user_message`): typed text only, 1–2,000 characters, with no attachments, quoted text, model or tool choice.
- **Dictation** (`input.transcribe`): base64 audio of type `audio/webm`, `audio/ogg` or `audio/mp4`, at most 1 MB once decoded. The result is editable text; it is never sent automatically.

## Responses

- Message requests return `text/event-stream` with `X-Accel-Buffering: no` and an `X-Request-ID`. Other requests return JSON.
- Errors return JSON `{"error": "<safe message>"}` with the status codes in the figure. Messages never include provider responses, tokens or chat text.
- Every response carries `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
- A failure while streaming ends the stream with an error event, such as "The reply could not finish. Please try again."
- `GET /api/chatkit/health` returns `{"provider": "simulated" | "openai", "history": "temporary"}` without authentication. The browser calls it before it opens the chat.

Errors, client messages and server configuration continue in [Assistant errors and configuration](09-assistant-errors-and-configuration.md).
