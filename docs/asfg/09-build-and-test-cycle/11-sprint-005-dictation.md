# Sprint 005: dictation in the Assistant

Sprint 005 let the owner speak to the Assistant instead of typing. A microphone button in the message box records a short clip, the server transcribes it, and the text lands in the box for editing. Nothing is sent until the owner presses Send.
This page summarizes the implementation validation of 13 September 2026.

<img src="images/sprint-005-assistant-phone-dictation.png" width="220" alt="The Assistant page at 390 pixels wide labelled Local test, simulated replies, with the welcome text A little space to talk, a Say hello prompt, and a microphone icon at the right of the Message Assistant box.">

*Figure: The Assistant at 390 px with the microphone beside the message box, using the simulated provider and a synthetic account. Captured during validation. Copy of `docs/09-engineering/sprint-005/assistant-phone-dictation.png` at commit `5737a9b`.*

```mermaid
flowchart TB
    mic["Owner records a clip"]
    auth["Server checks<br/>the signed-in owner"]
    fmt{"WebM, Ogg or MP4<br/>and at most 1 MB?"}
    tr["gpt-4o-mini-transcribe<br/>audio not stored or logged"]
    box["Editable text<br/>in the message box"]
    send["Owner presses Send"]
    reject["Rejected"]
    mic --> auth --> fmt
    fmt -->|"yes"| tr --> box --> send
    fmt -->|"no"| reject
    classDef stop fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class reject stop
```

*Figure: The checks on a dictation request, as described in the record and covered by the Python tests. The simulated provider returns fixed text without a paid call.*

## The run

Branch `codex/sprint-005-assistant-dictation` from `48ecb80` (neither is in this repository).
- Typecheck and build passed, with the known large-chunk warning; 18 unit tests passed.
- 33 Python tests passed, with four upstream ChatKit deprecation warnings.
- 20 browser tests passed with the simulated chat server; the opt-in hosted test was skipped.
- A focused Assistant test confirmed the microphone control and the existing chat journey.
- With authorization, a desktop recording was transcribed by `gpt-4o-mini-transcribe` into editable Spanish text. Neither the audio nor the transcript was kept.

## Known limit

The microphone button has no accessible name in ChatKit 1.6.1. It sits inside the widget's cross-origin frame, so LifeBuckets cannot fix it; acceptance criterion S005-AC01 cannot be claimed as fully met.
Not checked in this run: microphone permission, capture and editing on a phone, and the hosted deployment. Source: `docs/09-engineering/sprint-005/validation.md` at commit `5737a9b`.
