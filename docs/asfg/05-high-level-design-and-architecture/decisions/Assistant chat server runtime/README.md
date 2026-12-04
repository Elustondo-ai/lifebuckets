# Assistant chat server runtime

**Question.** Which runtime should speak the ChatKit protocol for the Assistant, check that the caller is the owner, and hold the OpenAI key?

**Status: selected, as the project records report.** The Sprint 004 readiness decisions (`docs/07-planning/sprints/sprint-004-chatkit-poc/03-readiness-decisions.md` at commit `5737a9b`) say that Pablo selected the Python ChatKit server SDK with React and TypeScript in the browser, on or about 12 September 2026.
This package moves that reasoning into the architecture folder. It neither re-approves the choice nor adds a new one.

**Scope.** The Assistant's server side only. The life map has no server and is unaffected.

```mermaid
flowchart TB
    widget["Browser, in TypeScript<br/>ChatKit React binding 1.6.1 and chatkit.js widget"]
    subgraph ours["Our Python service"]
        entry["FastAPI entry point<br/>token and owner checks, limits"]
        sdk["openai-chatkit 1.6.5 server SDK<br/>protocol, streaming, store interface"]
        adapter["Provider adapter<br/>Responses API, transcription"]
        entry --> sdk --> adapter
    end
    openai["OpenAI API"]
    widget -->|"ChatKit protocol over HTTPS"| entry
    adapter --> openai
```

*Figure: How the selected runtime divides the work inside the Cloud Run service, as built in [`server/`](../../../../../server/app.py). The SDK supplies the protocol; LifeBuckets code supplies identity, limits and the provider call.*

## Why it matters

The runtime decides who implements the chat protocol, where the paid credential lives, and how many languages and release units the project must maintain.

## Consequences the project accepted

- Two languages and two release units: the TypeScript app on Hosting and a Python container on Cloud Run.
- The protocol comes from the SDK instead of being hand-written, so SDK upgrades can bring changes. Sprint 005 already records four ChatKit deprecation warnings in the server tests.
- The container needs a build pipeline, an image registry, a secret and a runtime identity, which [`deploy.py`](../../../../../scripts/chatkit/deploy.py) provisions.
- The SDK's store interface let the proof keep chats in memory. Durable chats would need a new store, not a new runtime.

## Revisit when

- The ChatKit server SDK or its protocol is deprecated, or drifts from the React binding.
- The Assistant needs a workflow that OpenAI hosts in Agent Builder.
- Durable, multi-user chat is approved and a managed runtime fits it better.
- Keeping a Python container costs more effort than a single-language stack would save.

[Options compared](01-options.md) · [Assistant chat path](../../03-assistant-chat-path.md)
