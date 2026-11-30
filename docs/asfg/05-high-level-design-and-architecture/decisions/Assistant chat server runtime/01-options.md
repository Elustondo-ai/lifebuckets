# Options compared

In September 2026 LifeBuckets was a static React site with no backend. The Assistant needed a server endpoint that speaks the ChatKit protocol, keeps the OpenAI key off the browser and verifies the Firebase ID token.
The Sprint 004 integration design and readiness decisions (`02-integration-design.md` and `03-readiness-decisions.md` in `docs/07-planning/sprints/sprint-004-chatkit-poc/` at commit `5737a9b`) weighed three ways to provide it.

```mermaid
flowchart TB
    widget["ChatKit widget in the browser"]
    a["A. Python ChatKit server SDK<br/>in our own container"]
    b["B. Node Firebase Functions<br/>calling the Responses API"]
    c["C. OpenAI-hosted workflow<br/>with client-secret sessions"]
    openai["OpenAI API"]
    widget -->|"protocol from the SDK"| a
    widget -.->|"protocol would be hand-built"| b
    widget -.->|"workflow runs at OpenAI"| c
    a --> openai
    b --> openai
    c --> openai
    classDef chosen fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef other fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class a chosen
    class b,c other
```

*Figure: Where the protocol would be handled in each option. A, in green, was selected and built.*

## A. Python ChatKit server SDK behind FastAPI (selected)

- **Fit.** The OpenAI guidance read on 12 September directed new apps to a self-hosted ChatKit server, and its documented server SDK is Python. The React front end stays as it is.
- **Costs.** A second language, and a container to build, deploy and patch.
- **As built.** Authentication runs before protocol dispatch, the store is owner-scoped, and the provider sits behind its own adapter.

## B. Node Firebase Functions with server-side Responses API calls

- **Fit.** One language across front end and server, and a working pattern from a sibling project for token checks, secret binding and a provider adapter.
- **Why not.** That adapter does not implement the ChatKit protocol, so it could not simply be reused. The project kept its patterns instead: authenticate first, inject the provider, read secrets only on the server, log request IDs without bodies.

## C. OpenAI-hosted workflow with client-secret sessions

- **Fit.** Probably less server code of our own. This is inference; the records do not assess it.
- **Why not.** The guidance read at the time reserved this approach for existing Agent Builder workflows, and LifeBuckets had none.

## Limits of this evidence

The comparison rests on project records and OpenAI documentation as read in September 2026; it was not re-checked for this migration.
No option was prototyped against another, and no cost or latency was measured.
