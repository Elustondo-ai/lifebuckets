# Sprint 004: the Assistant, tested locally

Sprint 004 added the Assistant: a chat page where the signed-in owner talks with GPT. The page uses OpenAI's ChatKit widget; a small Python ChatKit server checks the owner and calls the model. Chats are temporary.
This page summarizes the local validation of 12 September 2026, including the first check with a real model.

<img src="images/sprint-004-assistant-live-phone.png" width="240" alt="The Assistant page at 390 pixels wide: a Life map back link, the title Assistant with the subtitle A conversation with GPT, a New chat button, the end of a question about General San Martín and a two-sentence reply, and a message box with the note that chats are temporary.">

*Figure: The real-model check at 390 px, with a synthetic emulator account. The reply came from `gpt-4.1-mini`. Captured during the live check. Copy of `docs/09-engineering/sprint-004/assistant-live-phone.png` at commit `5737a9b`.*

```mermaid
sequenceDiagram
    participant B as Browser test
    participant W as ChatKit widget
    participant S as Python chat server
    participant A as Auth emulator
    participant P as Provider
    B->>W: Say hello, then a follow-up
    W->>S: Request with Firebase token
    S->>A: Verify token and owner
    S->>P: Simulated by default, gpt-4.1-mini once
    P-->>S: Reply
    S-->>W: Streamed reply
    B->>B: Check messages, layout, map edits kept
```

*Figure: What the local tests exercised. The simulated provider makes no paid calls; the real one ran only for the budgeted check.*

## The runs

Tested on the working tree on Tasks commit `a2a4fdd` (not in this repository), with synthetic accounts and the simulated provider.
- Typecheck, build and 18 unit tests passed; 19 existing browser tests and 3 rules tests passed.
- 10 Python chat tests passed: streamed greeting and follow-up, auth rejection, owner isolation, unsupported inputs, request, message and rate limits, expiry, safe provider errors, timeout recovery, one run at a time, cancellation and live-versus-emulator separation.
- The new browser check covered greeting, follow-up, New chat, reload, keeping an offline draft, 320, 390 and 1440 px layouts, and unsent map edits surviving a visit to the Assistant.
- The API key appeared in no public build file, and chat responses are not cached.

A later rerun on Node 24.21.0 repeated the build, typecheck, unit tests and all 19 browser regressions.

## The real-model check

With a US$0.10 budget approved by the owner, a greeting and a follow-up about San Martín both succeeded on `gpt-4.1-mini`. The [recorded result](evidence/sprint-004-live-result.json) holds the two rendered replies; token charges were not measured.

## Corrections and limits

Testing found mixed time-zone timestamps in the chat store (fixed), unused space on phones (fixed) and a screenshot taken mid-animation (fixed).
Not checked: a physical phone keyboard, the owner's acceptance of the screen and independent review.
Sources at commit `5737a9b`: `validation.md`, `README.md` and the phone and desktop chat screenshots in `docs/09-engineering/sprint-004/`.
