# What LifeBuckets can observe today

LifeBuckets has one real user, Pablo. Nothing collects usage data from the browser, and the chat server writes almost nothing. In practice, what the project learns comes from Pablo trying each release and from a release record someone writes by hand afterwards.
That is reasonable for a personal app. But two signals matter and nobody collects them: color edits that never reached the server, and how often the Assistant fails and what it costs.

```mermaid
flowchart LR
    subgraph browser["Owner's browser"]
        pend["Unsent color changes<br/>count shown in the footer"]
        err["Error messages<br/>shown on screen only"]
    end
    subgraph cloud["Chat server on Cloud Run"]
        health["GET /api/chatkit/health<br/>provider mode, temporary history"]
        log["INFO lines: request duration,<br/>error=internal"]
    end
    owner["Pablo's reports<br/>in the sprint chat"]
    rec["Release records<br/>September 2026"]
    health -->|"checked at each release"| rec
    owner -->|"summarized"| rec
    log -.->|"probably never written"| rec
    pend -.->|"read once, by hand"| rec
    err -.->|"not collected"| rec
    classDef gap fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class log,pend,err gap
    class health,owner ok
```

*Figure: Green signals reached the records. Red ones were lost or read only once. Based on the code at commit `5737a9b` and the September 2026 records.*

## Intended

No accepted observability target exists. The old Stage 12 README (`docs/12-observability-insights/README.md`) records no evidence, and the learning template (`docs/templates/learning.md`) was never filled in. The only stated aim is in the proposed Cloud Run scaling note (`docs/05-high-level-architecture/cloud-run-scaling.md`): "monitor latency, failures and spending together" before running more than one instance.

## Actual

- **Browser.** The code has no analytics, error-reporting or telemetry library. Errors appear on screen only. The footer shows how many local color changes have not been sent ([`home.tsx:40`](../../../app/routes/home.tsx)). No one collects that number; the Sprint 004 release record read it once by hand.
- **Health check.** [`/api/chatkit/health`](../../../server/app.py) returns the provider mode and `"history": "temporary"`. It does not check that OpenAI or Firebase can be reached.
- **Server log lines.** The server writes two INFO lines: how long each streamed reply took, under a random request ID, and `error=internal` when a request fails. *Inferred, not run:* the `lifebuckets.chat` logger has no level set, and uvicorn configures only its own loggers. Python's default WARNING threshold would then drop both lines. The [Dockerfile](../../../server/Dockerfile) also turns off the access log.
- **Privacy by design.** Provider error text, audio and transcripts are deliberately kept out of logs (Sprint 005 validation: `docs/09-engineering/sprint-005/validation.md`).
- **Cost.** Token use and billing were never measured (Sprint 004 deployment: `docs/11-operational-reality/sprint-004-hosted-deployment.md`).
- **Google Cloud's own logs and metrics** are not cited in any record. Unknown whether anyone reads them.

## Planned

The proposed backlog of 12 September 2026 (`docs/07-planning/backlog.md`) has no observability item. Candidate items are in [next-cycle work](05-candidate-next-cycle-work.md).

*Sources.* Paths under `docs/` outside `docs/asfg/` are old records, cited as they stood at commit `5737a9b`. To read one, run `git show 5737a9b:<path>`.
