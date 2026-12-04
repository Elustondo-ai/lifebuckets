# Risks the proof left open

The ChatKit proof answered whether the integration *could* work. It did not settle how well it holds up over time. The risks below come from the Sprint 004 records, and the code at `5737a9b` still carries every one of them.
Some could be settled by a new bounded experiment, but only if a decision needs the answer. None is planned, and this page does not propose running one now.

```mermaid
flowchart LR
    r1["Widget script loads<br/>unpinned from OpenAI's CDN"]
    r2["Chats live in one<br/>process's memory"]
    r3["Phone keyboard<br/>never checked"]
    r4["Real cost<br/>never measured"]
    r5["Chat text leaves<br/>for OpenAI"]
    r6["SDK deprecation<br/>warnings"]
    q1["Experiment candidate:<br/>can the widget version be fixed?"]
    q2["Experiment candidate:<br/>durable chats beyond one instance"]
    o1["Verification<br/>09 Build and Test"]
    o2["Measurement<br/>12 Observability"]
    o3["Decision<br/>02 Purpose, 05 Architecture"]
    r1 --> q1
    r2 --> q2
    r3 --> o1
    r6 --> o1
    r4 --> o2
    r5 --> o3
```

*Figure: Each open risk and how it could be closed. Only two need an experiment; the rest need a test run, a measurement or a decision by another stage.*

## The risks

1. **The widget can change underneath us.** [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx) loads `chatkit.js` from `cdn.platform.openai.com` with no version. Only the React wrapper is pinned, so OpenAI can change the widget without a LifeBuckets release.
2. **One process holds every chat.** Threads live in memory for 30 minutes. A restart, a new release or scale-to-zero drops them, which is why production allows at most one instance (hosted plan, `docs/07-planning/sprints/sprint-004-chatkit-poc/05-hosted-deployment-plan.md` at `5737a9b`). Saved history and scaling are future work in the long-term architecture (`docs/05-high-level-architecture/long-term-architecture.md`, same commit).
3. **The phone keyboard was never checked.** The plan required it. No local, hosted or later record reports it done.
4. **Cost is unknown.** The proof had a US$0.10 budget, but the actual charge was never measured. The hosted plan notes that ongoing GPT and Cloud Run use cost money.
5. **Chat text goes to OpenAI.** Every conversation is sent to OpenAI. Hosting the server in Montréal says nothing about where OpenAI processes the data; that is unknown.
6. **The SDK is moving.** The Python SDK warned about deprecated widget features during validation. An upgrade could break the protocol between widget and server.

## Experiment candidates, if a decision needs them

| Question | When it would matter | Bounded test, not authorized |
| --- | --- | --- |
| Can the widget be held to a fixed, reviewed version? | Before relying on the Assistant for anything beyond chat | Check OpenAI's supported loading options and measure behavior with a fixed version against the current one, locally, with the simulated provider. |
| Can chats survive a restart with more than one instance? | If Purpose decides chats must persist | Try one durable thread store against the existing ownership and expiry tests, locally, with no cloud resources. |

Either experiment would need human authorization first, plus a decision on cost and environment. Neither may turn into production code without the normal sprint gates.
