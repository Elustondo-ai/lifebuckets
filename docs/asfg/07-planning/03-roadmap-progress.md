# First-screen roadmap: how far each increment got

In September the plan for LifeBuckets' first screen was a sequence of six increments, from a screen layout to release preparation.
The roadmap (`docs/07-planning/roadmap.md`) called itself "proposed sequencing, not an approved Sprint Plan or Tasks document", and named the product baseline (`docs/reference/product-baseline.md`) as its source.
This page keeps each increment word for word and adds what the delivery records show. Three increments are done, two are partly done and one has not started.

```mermaid
flowchart LR
    i1["1 Screen foundation<br/>done: 001, refined 003"]
    i2["2 Persisted model<br/>done: 001, real data 11 Sep"]
    i3["3 Offline access<br/>done locally: 001"]
    i4["4 Editing<br/>partly: 002, device only"]
    i5["5 Day closing<br/>not started"]
    i6["6 Release preparation<br/>partly: deployed,<br/>never independently reviewed"]
    off["Outside the roadmap<br/>004 Assistant<br/>005 dictation"]
    i1 --> i2 --> i3 --> i4 --> i5
    i3 --> i6
    i6 -.-> off
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef todo fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class i1,i2,i3 ok
    class i4,i6,off warn
    class i5 todo
```

*Figure: The six increments with the sprint that delivered each. The roadmap allowed release preparation to follow the read-only screen without waiting for editing and closing.*

## Increments and progress

| Increment | Deliverable, word for word | Gate, word for word | What the records show |
| --- | --- | --- | --- |
| 1. Screen foundation | "Agreed React layout with labeled sample data and a walking skeleton." | "Approved scope/components and Plan, then Tasks." | Delivered by Sprint 001; Sprint 003 replaced the category count with a status matrix. |
| 2. Persisted model | "Authenticated owner hierarchy, user record, explicit open day." | "Provider, onboarding, ownership contract, and import mapping decisions." | Delivered by Sprint 001 on emulators. Production was seeded on 11 September with 49 luckets, blank colors and an initial open day. |
| 3. Offline access | "Previously loaded shell and owner data reopen offline." | "Trusted-device/cache cleanup design and end-to-end proof." | Proven locally by Sprint 001's browser-restart test. No production offline restart is recorded. |
| 4. Editing | "Agreed condition and daily-action interactions." | "Legend, date-keyed history, pending/error behavior, conflict policy." | Partly: Sprint 002 saves colors on the device only. No legend, history or conflict policy was decided. |
| 5. Day closing | "Explicit history, carry-forward, and next-date transition." | "Entry point, history, gap handling, and concurrent-device rules." | Not started; decisions OD-03 to OD-05 are open. |
| 6. Release preparation | "Review build, setup guide, evidence, configuration." | "Declared target and independent review; deployment separately authorized." | Personal production was declared and deployed on 11 September. The independent review half of the gate never happened. |

Evidence, at commit `5737a9b`: `docs/09-build-and-test/sprint-001-test-report.md` and `sprint-002-report.md`, `docs/11-operational-reality/production-deployment-2026-09-11.md`; see also [delivery gaps](02-delivery-gaps.md).

## Where the roadmap is out of date

Its "Next planning step" still asks for review of the Sprint 001 Plan, which was overtaken by four further sprints.
Sprints 004 and 005 added a GPT Assistant that no increment mentions, while the old intent (`docs/02-intent/intent.md`) excludes "AI automation". Purpose must decide whether the roadmap should include it.
What remains on the roadmap is server-saved editing (the rest of increment 4) and day closing (increment 5). They compete with the [backlog candidates](04-product-backlog.md) for the next sprint.
