# Messaging between future agents

**Question.** If LifeBuckets one day runs several agents that react to each other's events, which event service should carry those events: Google Pub/Sub or Apache Kafka?

**Status: undecided.** The September agent communication proposal (`docs/05-high-level-architecture/agent-communication.md` at commit `5737a9b`) recommends starting with Pub/Sub. Nobody has selected a broker, none is needed today, and no multi-agent subsystem exists.

**Scope.** Event fan-out between agents only. Direct requests over HTTPS and directed instructions through Cloud Tasks complement either choice; see [agent collaboration principles](../../07-agent-collaboration-principles.md).

```mermaid
flowchart LR
    subgraph kafka["Kafka"]
        direction TB
        log["Topic partitions:<br/>ordered, retained records"]
        grpA["Consumer group: planning<br/>keeps its own offset"]
        grpB["Consumer group: notifications<br/>keeps its own offset"]
        log --> grpA
        log --> grpB
    end
    subgraph pubsub["Pub/Sub"]
        direction TB
        topic["Topic"]
        subA["Subscription: planning<br/>acknowledges each message"]
        subB["Subscription: notifications<br/>acknowledges each message"]
        reps["Replicas share<br/>one subscription's deliveries"]
        topic --> subA
        topic --> subB
        subA --> reps
    end
```

*Figure: The two delivery models. Pub/Sub hands each subscription its messages and waits for acknowledgement; Kafka keeps an ordered log that each consumer group reads at its own position.*

## Why it matters

The event service would shape how agents discover work, how failures are retried and replayed, and how tightly LifeBuckets depends on Google Cloud.

## Recommendation carried forward, not selected

Start with Pub/Sub: LifeBuckets already runs on Google Cloud, and Pub/Sub needs no cluster or partitions to manage.
Consider Kafka only for a concrete need for its ecosystem, stream processing, or portability beyond Google Cloud. A large number of users alone does not require Kafka.

If followed, the choice deepens the dependency on Google Cloud, and strict ordering would need ordering keys with their regional requirements.

## Revisit when

- Stage 02 and Stage 07 approve a concrete workflow in which agents exchange events.
- That workflow needs Kafka's stream processing or tooling, or must run outside Google Cloud.
- Ordering or replay needs exceed what Pub/Sub offers.
- A benchmark of the actual workload is available; the proposal asks for one before any platform decision.

[Comparison and sources](01-comparison.md) · [Proposed evolution](../../06-proposed-evolution.md)
