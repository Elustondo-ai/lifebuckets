# Scaling and where state lives

The chat service runs as one Cloud Run instance at most, on purpose. Its conversations, rate limits and "one reply at a time" guard all live in that process's memory.
This page explains how Cloud Run scales, why LifeBuckets does not use that yet, and what has to change first. It migrates the September proposal `docs/05-high-level-architecture/cloud-run-scaling.md` (at commit `5737a9b`), checked against the code.

```mermaid
flowchart LR
    first["Request 1<br/>start a conversation"] --> a
    second["Request 2<br/>same conversation"] -.->|"if routed to B"| b
    subgraph a["Instance A: allowed"]
        direction TB
        threads["Threads and messages<br/>store.py, 30 minutes"]
        limits["Rate-limit counters<br/>app.py"]
        guard["One-reply guard<br/>app.py"]
    end
    subgraph b["Instance B: not allowed"]
        direction TB
        empty["No such thread: 'Conversation expired'<br/>Limits counted again from zero"]
    end
    classDef blocked fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class empty blocked
```

*Figure: Why the maximum is one. Every piece of chat state sits in one process, so a second instance would not find conversations started on the first and would count limits again from zero. Drawn from `server/app.py` and `server/store.py`.*

## How Cloud Run behaves

- The container holds the Python server, its runtime and pinned dependencies ([`Dockerfile`](../../../server/Dockerfile)). It holds neither the browser app nor any model weights; GPT runs at OpenAI.
- With a minimum of zero, idle instances can be stopped. The next request then waits for a cold start. A warm minimum costs money and still does not promise the same instance survives.
- A restart, replacement or deployment loses all process memory. Local disk is not durable storage.
- Cloud Run adds instances by request concurrency and CPU, not by number of users. The maximum caps capacity; it is not a spending cap.
- Bursts beyond capacity cause waits or rejected requests. More instances would not raise the OpenAI project's own rate limits.

## Before allowing more than one instance

These prerequisites come from the September proposal. The code confirms that none is met yet.

1. Move conversations and their items into shared durable storage.
2. Move rate limits and the active-reply guard into shared coordination with atomic updates and expiry.
3. Keep owner isolation and make retries safe; never rely on the next request reaching the same instance.
4. Load-test streaming, slow model replies, restarts and concurrent access.
5. Bound model usage, retries and queue depth; watch latency, failures and spending together.

## Longer-running work

Today every chat turn must finish within the 60-second request limit. Work that could outlast it should be saved before success is reported, never left to a background thread.
Queued tasks or Cloud Run Jobs can run it, and the browser can follow saved progress after reconnecting. This is proposed only; nothing like it exists in the code.
