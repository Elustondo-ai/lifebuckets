# Pub/Sub and Kafka compared

This comparison comes from the September agent communication proposal, `docs/05-high-level-architecture/agent-communication.md` at commit `5737a9b`. It compares the two services on the concerns that would matter for agents exchanging events.
Both handle high event volumes and support replay. Neither is automatically cheaper or faster; that depends on the workload.

```mermaid
flowchart TB
    need["A concrete workflow where<br/>agents exchange events"]
    need --> q1{"Need Kafka's ecosystem,<br/>stream processing or<br/>portability off Google Cloud?"}
    q1 -->|"no"| ps["Start with Pub/Sub"]
    q1 -->|"yes"| q2{"Benchmark of the real<br/>workload supports it?"}
    q2 -->|"yes"| kf["Consider Kafka,<br/>self-run or managed"]
    q2 -->|"no"| ps
    classDef rec fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class ps rec
```

*Figure: The proposal's reasoning as a decision path. It is a recommendation for review, not a selected direction.*

| Concern | Google Pub/Sub | Apache Kafka |
| --- | --- | --- |
| Core model | Topics and acknowledged subscription deliveries | Partitioned event logs and consumer offsets |
| Operations | Google runs the infrastructure and scaling | A self-run cluster or a managed Kafka provider |
| Scaling | No partitions to manage | Partitions and capacity limit parallelism |
| Ordering | Optional ordering keys, with regional requirements | Ordered within a partition |
| Replay | Retained messages through seek and snapshots | Retained records reread by offset |
| Portability | A Google Cloud service | Open-source ecosystem across clouds and on-premises |

## Reading the comparison

- A managed Kafka service removes the cluster work but keeps Kafka's data model and configuration choices.
- Pub/Sub fits the services LifeBuckets already uses; Kafka's strengths matter only if a workflow needs them.
- No broker's delivery guarantee makes GPT calls, notifications or database writes happen exactly once; that still needs idempotent design.

## Sources and limits

The source cites [Google's comparison](https://docs.cloud.google.com/pubsub/docs/migrating-from-kafka-to-pubsub), [Kafka's design notes](https://kafka.apache.org/41/design/design/) and [Pub/Sub replay](https://docs.cloud.google.com/pubsub/docs/replay-overview).
These are vendor and project documents, not measurements. The statements reflect September 2026 and were not re-checked for this migration.
