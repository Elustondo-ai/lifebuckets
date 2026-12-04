# Proposed evolution: from one chat to collaborating agents

In September 2026 the project sketched how the Assistant might grow from a single chat into several cooperating agents.
This page carries that sketch forward from `docs/05-high-level-architecture/long-term-architecture.md` (at commit `5737a9b`) and shows how far the code has come.
**It is a proposal.** It was written for review on 12 September 2026, nothing records its acceptance, and no plan or sprint implements it.

```mermaid
flowchart TD
    ui["React app and ChatKit"] --> api["Python API and coordinator"]
    api --> gpt["External model API"]
    api <--> db[("Durable conversations and task state")]
    api --> specialist["Specialist agent service"]
    api --> queue["Cloud Tasks or Pub/Sub"]
    queue --> worker["Background agent service"]
    specialist <--> db
    worker <--> db
    classDef built fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef proposed fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:4 3,color:#1f2937
    class ui,gpt built
    class api,db,specialist,queue,worker proposed
```

*Figure: The proposed arrangement, redrawn from the source. Green parts exist in code; dashed grey parts do not. The Python API exists, but only as a chat server with no coordinator, so it stays grey. Arrows are logical responsibilities; each database access would still need authorization.*

## Steps and where they stand

| Step proposed in September | At baseline `5737a9b` |
| --- | --- |
| 1. Finish and validate the bounded personal chat deployment | Documents report it deployed in Sprints 004 and 005; hosted microphone acceptance is still pending |
| 2. Add durable conversations, shared limits and user isolation before more instances or users | Not started: chats live in memory and production admits one owner |
| 3. Add a coordinator and narrowly scoped tools, with user approval for consequential actions | Not started: the server rejects any tool choice |
| 4. Add specialist services and asynchronous work only for a concrete workflow | Not started; no such workflow has been named |

Each step would need its own approved plan, interfaces, tasks and evidence. Retention and deletion, model budgets, service objectives and tool permissions were left for those plans.

## Principles worth keeping

- Start with several logical agents inside one Python service while that is enough.
- Split an agent into its own service only when its permissions, dependencies, release cadence or scaling need it.
- An agent's role is application behavior; a container instance is replaceable capacity. Neither implies the other.
- How agents should exchange work is described in [agent collaboration principles](07-agent-collaboration-principles.md).

## What this depends on

Stage 02 has not yet decided whether the Assistant belongs to LifeBuckets' purpose; the older intent still excludes "AI automation" ([Context handoffs](../01-context-and-domain-analysis/12-uncertainties-and-handoffs.md)).
Until it does, this evolution is a direction to discuss, not a target.
