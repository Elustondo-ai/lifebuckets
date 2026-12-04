# Deferred evaluations

Some criteria cannot be written yet, because the behavior they would judge depends on a decision nobody has made.
This page lists those evaluations, the decision each waits for, and what its evidence would need to show. The open decisions are in Planning's [open decisions](../07-planning/05-open-decisions.md). Old sources are cited by path at commit `5737a9b`.

```mermaid
flowchart LR
    od05["OD-05 history and<br/>conflict policy"] --> e1["Pending versus<br/>acknowledged edits"]
    od05 --> e2["Stale-device<br/>conflicts"]
    od01["OD-01 color meanings"] --> e3["Color labels and<br/>accessible wording"]
    od03["OD-03, OD-04, OD-08<br/>closing and first day"] --> e4["Day transitions"]
    p02["Purpose: is the<br/>Assistant in scope?"] --> e5["Reply usefulness<br/>and cost"]
    a05["Architecture: more instances<br/>or a message broker"] --> e6["Load and<br/>workload benchmarks"]
    own["Owner's ordinary use"] --> e7["Usefulness of<br/>the life map"]
```

*Figure: Each evaluation on the right waits for the decision or use on its left.*

## What each evaluation would need to show

1. **Pending versus acknowledged edits (LB-011).** After an offline edit and a reload, the change is still pending. The screen shows acknowledgement only once the server confirms, and a rejection is actionable. The scenario exists, tagged `@future_writes`, in `docs/08-low-level-design/acceptance/offline-and-ownership.feature` (see [08's pending edits and ownership](../08-low-level-design/acceptance/pending-and-ownership.md)).
2. **Stale-device conflicts (LB-009, writes).** An action queued for one day is never silently moved to another day or allowed to overwrite it. Any conflict has a visible outcome (`docs/08-low-level-design/acceptance/business-day.feature`; see [08's business day](../08-low-level-design/acceptance/business-day.md)).
3. **Color meanings (OD-01).** Once meanings exist, labels, screen-reader wording and the legend can be judged. Until then, the only criterion is that no meaning is invented.
4. **Day transitions (OD-03, OD-04, OD-08).** Closing a day, choosing the next date after a gap and setting the first open day need criteria once designed. Skipped days must never be generated automatically.
5. **Assistant usefulness.** If Purpose keeps the Assistant, a small, repeatable evaluation would help: representative prompts written with the owner, replies judged by the owner for usefulness, accuracy and tone, and cost recorded per conversation. Re-run it when the model changes from `gpt-4.1-mini`. *This is a proposal*; no prompts, thresholds or budget exist.
6. **Load and workload.** The architecture notes ask for load tests of streaming, slow replies, restarts and concurrent use before running more than one Cloud Run instance, and for a benchmark of the real workload before choosing Pub/Sub or Kafka (`docs/05-high-level-architecture/cloud-run-scaling.md` and `agent-communication.md`; see [05's scaling and state](../05-high-level-design-and-architecture/05-scaling-and-state.md)). Neither exists. With one user, neither is urgent.
7. **Usefulness of the life map.** The intent's measure of success is usefulness during ordinary review. No record of the owner's experience exists. One option is a short dated note from the owner after a period of use. That is for Purpose and the owner to decide.

## Rules for all of them

Write the criteria here when the decision is made, before the work is planned, so that Planning can copy them word for word into the story's acceptance.
Give each benchmark its own folder that keeps inputs, protocol, outputs and evaluation together. Label fixtures and their provenance, and keep observed results apart from their interpretation (from `docs/04-benchmarks-test-strategy-and-success-criteria/use-cases/README.md`).
