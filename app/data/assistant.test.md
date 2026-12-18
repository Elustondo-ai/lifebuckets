# Assistant call tests

[Source: assistant.test.ts](assistant.test.ts) runs in Vitest's Node environment. A fake `fetch` records each request and its order with the queue and the token, so no server or sign-in is needed.

```mermaid
flowchart LR
    t["ask or transcribe"] --> d["fake deps: token,<br/>saveQueue, fetch, online"] --> e["expect: order,<br/>path, body, message"]
```

*Figure: The calls run unchanged against fakes for the session and the network.*

| Case | What it shows | Criterion |
| --- | --- | --- |
| Ask | The queue goes first, then the token and the request. The body has the trimmed question, screen, step, unique Item IDs and the check-in, with the bearer token and `no-store`. | AC31 |
| The shown row | `item` goes with its Item ID kept in `itemIds`; a blank `item` is refused. | AC31 |
| Ask refusals | With no step, `step` is null; off `feel`, no check-in goes. A blank or long question, a screen or step not in lowercase, an empty Item ID, a bad check-in, a check-in off `feel` or a body over 8 KB throws before sending. | AC31 |
| Ask failures | Offline, a failed request, a 403 with the server's words, a 502 with no message, and an empty answer each give their message. | AC31 |
| Dictation | A WebM recording goes as `input.transcribe` in base64 with its type, and only the text comes back. | AC31 |
| Dictation refusals | A WAV file or a recording over 1 MB is refused before any request. A failed request, an empty text or a 503 gives the field's message or the server's. | AC31 |

| A confirmed save first | Codex's finding E, written to fail first: a queue that times out, fails, pauses or is offline stops the question, and nothing is sent. | E |

Run with `npm run test:unit`. The sheet, the field microphones and the simulated provider are T8's and T9's.
