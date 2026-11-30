# Sprint 004: the hosted Assistant candidate

To let the owner use the Assistant away from a development machine, the chat server had to become a hardened cloud service behind Firebase Hosting. This page covers the checks that could be made locally before any cloud step, on 12 September 2026.
The deployment itself, and the runbook used for it, belong to 11 Operations.

```mermaid
flowchart TB
    subgraph local["Checked locally"]
        refuse["Production refuses wrong project,<br/>model, owner or credential"]
        gate["401 without auth, 403 for another owner,<br/>404 for a missing chat"]
        recover["Expired chat and New chat recovery<br/>at 390 and 1440 px"]
        cfg["Hosted build refuses missing<br/>domain key or wrong endpoint"]
        upload["Upload allowlist and<br/>public-build credential scan"]
    end
    subgraph open["Not checked before release"]
        image["Container build and execution"]
        iam["Cloud Run IAM and proxy streaming"]
        live["Live owner chat and phone keyboard"]
    end
    local -->|"handed to the release gate"| open
    classDef done fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef todo fill:#fef3c7,stroke:#b45309,color:#1f2937
    class refuse,gate,recover,cfg,upload done
    class image,iam,live todo
```

*Figure: Green checks passed locally; amber ones could only be shown in the cloud. Docker was not installed locally, so the image was left to Cloud Build.*

<img src="images/sprint-004-hosted-recovery-390.png" width="220" alt="The Assistant page at 390 pixels wide labelled Local test, simulated replies, showing the empty welcome state with the prompt Say hello and a note that chats may expire or disappear when the server restarts.">

*Figure: After recovery from an expired chat, at 390 px, against a simulated backend on port 8002. Copy of `docs/09-engineering/sprint-004/hosted-recovery-390.png` at commit `5737a9b`; the desktop version, `hosted-recovery-1440.png`, stays there.*

## The run

Tested after Tasks commit `3991f2c` (not in this repository), by the implementing agent, with no cloud publication.
- Node 24.21.0: typecheck, build and 18 unit tests passed.
- 30 Python tests passed, including production refusal, owner gating and restart recovery.
- 3 Node configuration tests passed, including a missing domain key and a wrong target.
- The ChatKit recovery check passed in a real browser against a separate simulated backend.
- The Python base image was pinned by digest after confirming a linux/amd64 build.

The earlier full browser and rules results were reused; only the affected checks reran.

## Limits the record states

The production project had billing disabled and no registered ChatKit domain key at the time. The configuration test checks syntax only and does not prove domain registration.
Source: `docs/09-engineering/sprint-004/hosted-validation.md` at commit `5737a9b`. 11 Operations migrated the hosted runbook into [how a release reaches production](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md).
