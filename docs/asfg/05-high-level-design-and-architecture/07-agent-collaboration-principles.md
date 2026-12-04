# How future agents should exchange work

If LifeBuckets gains several agents, they will need to ask each other for things and announce what they have done.
This page keeps the September guidance on how to do that safely, from `docs/05-high-level-architecture/agent-communication.md` at commit `5737a9b`. **It is proposed only:** today there is one chat server, and its only outbound call is to OpenAI.

```mermaid
flowchart TB
    caller["Coordinator"]
    caller -->|"needs the answer now"| https["Authenticated HTTPS<br/>to a Cloud Run service URL"]
    caller -->|"instruction for one worker"| tasks["Cloud Tasks<br/>'generate weekly review'"]
    tasks --> worker["Review worker<br/>controlled dispatch and retries"]
    worker -->|"announces an event"| topic["Pub/Sub topic<br/>'weekly review completed'"]
    topic --> subPlan["Planning agent<br/>own subscription"]
    topic --> subNotify["Notification agent<br/>own subscription"]
    subPlan --> replicas["Replicas on one subscription<br/>share the deliveries"]
```

*Figure: A task tells one worker what to do; an event tells everyone who subscribed what happened. The example is illustrative, not a planned feature.*

## Choosing the pattern

- Use **authenticated HTTPS** when the caller needs the result immediately. Call the service URL, not a container, so each service scales on its own.
- Use **Cloud Tasks** for an explicit instruction to a particular worker, with controlled dispatch and retries.
- Use **Pub/Sub** for an event that several independent subscribers may each need. Give each consumer its own subscription; replicas on the same subscription share the work.
- Which event service to adopt is an open question, kept in the [messaging decision](decisions/Messaging%20between%20future%20agents/README.md).

## Identity and permission

Use runtime service identities, identity tokens and narrow invocation permissions; avoid downloaded service-account keys.
Check the user and task context as well as the calling service. A user ID inside a message is not proof of permission.

## Safe collaboration

- A message carries a schema version, event or task ID, user ID, conversation ID, correlation ID, deadline and references to scoped inputs. Send only the context the receiver needs.
- Task status, outputs and conversation history live in durable storage; containers do not share memory.
- Duplicate deliveries happen. Use task IDs and atomic claims, and make external effects idempotent where possible.
- Broker guarantees do not make GPT calls, notifications or database writes happen exactly once.
- Bound retries, handoffs between agents, elapsed time and model spending; record failures for recovery and cancellation.
- Trace a request across agents with correlation IDs, without logging secrets or unnecessary personal content.
- Save results before acknowledging work, so the coordinator can deliver them when the user reconnects.

Before any of this is coded, each interface needs a contract covering ownership, authorization, errors, retention and retries.
