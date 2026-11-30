# Live checks and user acceptance

For each September 2026 release, this page separates three things: what passed locally, what was checked against production, and what the owner checked or still had to check. ASFG has recorded no acceptance of any release. The statements below are historical evidence from the old records.

```mermaid
flowchart TB
    subgraph R1["R1 · 11 Sep · Sprint 002"]
        direction LR
        a1["Local: 18 unit, 18 browser<br/>and 3 rules tests"] --> b1["Live: HTTPS page,<br/>Google sign-in opens"] --> c1["Owner: stopped at<br/>passkey challenge"]
    end
    subgraph R2["R2 · 12 Sep · Sprint 003"]
        direction LR
        a2["Local: editing, persistence,<br/>owner isolation"] --> b2["Live: files match build,<br/>matrices and theme seen"] --> c2["Owner session: data loads;<br/>no new edits or offline restart"]
    end
    subgraph R3["R3 · 12 Sep · Sprint 004"]
        direction LR
        a3["Local: 18 unit, 30 Python,<br/>3 configuration tests"] --> b3["Live: health, anonymous 401,<br/>real GPT greeting and follow-up"] --> c3["Owner: reported all works;<br/>phone checks not recorded"]
    end
    subgraph R4["R4 · 13 Sep · Sprint 005"]
        direction LR
        a4["Local: 18 unit and<br/>33 Python tests"] --> b4["Live: health, anonymous 401,<br/>microphone button shown"] --> c4["Owner: microphone check<br/>pending, no record after"]
    end
    R1 ~~~ R2 ~~~ R3 ~~~ R4
    classDef seen fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef partial fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef open fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class a1,b1,a2,b2,a3,b3,a4,b4 seen
    class c2,c3 partial
    class c1,c4 open
```

*Figure: Evidence by release, read left to right: local tests, live smoke checks, owner checks. Green was observed, amber partly observed, grey not observed.*

## Release by release

- **R1.** The live page showed "Sign in with Google" without synthetic accounts or local-review labels. Choosing the owner account reached Google's passkey challenge, so owner reads, color saving and offline reopening stayed unverified that day. The R2 record shows an authenticated owner session the next day, so sign-in did work at some point (**inferred**).
- **R2.** An existing owner session loaded server data and the new category matrices, and pending local colors survived the update. Fresh color edits, an offline restart and a fresh Google login were not tried against production.
- **R3.** Health answered directly and through Hosting, and anonymous chat was refused. The owner's Assistant gave a real GPT greeting and then recalled the first request. Back on the map, 18 unsent local edits were still there. The record says Pablo used the hosted Assistant and reported that everything worked. The runbook also asked for live checks of the phone keyboard, offline map and chat recovery; no record shows them. Streaming latency and cost were not measured.
- **R4.** Health and anonymous refusal passed, and the Assistant showed the microphone button. Microphone permission, capture, editable transcription, explicit Send and a GPT reply on phone or desktop were left for Pablo. No later record shows them done. The microphone button also has no accessible name, an upstream ChatKit 1.6.1 limitation (`docs/09-engineering/sprint-005/validation.md` at `5737a9b`).

## What this means now

The owner's feedback on R3 is real user evidence, but it applies to a build whose source is not in this repository. To accept the current code, a release must be tied to a commit that is in this repository and checked live on phone and desktop. The open owner checks above are the starting list.

Sources at commit `5737a9b`: the four release records in `docs/11-operational-reality/` (listed in the [release history](02-release-history.md)) and `docs/09-engineering/sprint-004/hosted-runbook.md`.
