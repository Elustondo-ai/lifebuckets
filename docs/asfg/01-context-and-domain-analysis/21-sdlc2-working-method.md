# How the September work was organized

From September to November 2026, LifeBuckets was run under SDLC2, the method adopted from the AI Shop repository. Every old record follows its conventions, so a reader of the September evidence needs to know them.
ASFG replaced SDLC2 in November 2026. This page records the old method as history; it is not a rule today.

```mermaid
flowchart TB
    s0["0 · Previous sprint merged into dev,<br/>its branches removed"]
    s1["1 · Draft the Sprint Plan"]
    s2["2 · Owner commits the Plan,<br/>then Tasks are drafted"]
    s3["3 · Owner commits the Tasks and authorizes work;<br/>sprint branch cut from dev"]
    s4["4 · Delivered scope and test evidence"]
    s5["5 · Independent review and human disposition"]
    s6["6 · Authorized deployment and live results"]
    s7["7 · Owner merges into dev; branches cleaned up"]
    s0 --> s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7
    s7 -.->|"next sprint"| s0
    classDef human fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s2,s3,s5,s7 human
```

*Figure: The SDLC2 "sprint package" steps. Amber steps needed the owner. Source: `docs/07-planning/sprints/README.md` at commit `5737a9b`, which also asked that correction reports and superseded evidence be kept with explicit links.*

## The twelve SDLC2 areas

The old index (`docs/README.md`) named them: 1 Context and Domain Analysis, 2 Intent, 3 System Model and Use Cases, 4 Benchmarks, Test Strategy and Success Criteria, 5 Viable Proof of Concept, 6 Solution Design and Architecture, 7 Planning, 8 Specifications as Code, 9 Build and Test, 10 Review and Release, 11 Operational Reality, 12 Observability, Insights and Learning.
The folders on disk were later renamed and no longer matched these names (for example `05-high-level-architecture`, `08-low-level-design`, `10-qa-review`). That is why so many old links break ([repository drift](10-repository-drift.md)).

## Forms and record-keeping rules

`docs/templates/` held 18 blank forms: context, intent, use case, test strategy, proof of concept, architecture decision, component card, interface contract, specification, sprint plan, sprint tasks, delivered scope, test report, independent review, human disposition, environment declaration, deployment record and operational learning. All were placeholders, with no project content.
The rules they carried:

- Decision documents stay within 50 lines.
- Tasks are drafted only after the Plan is approved.
- Approval is recorded by commit, never by reviewer initials.
- Execution needs its own separate authorization.

`docs/reference/README.md` added a source policy: record each source's origin, inspection date, relevance and limits; never copy credentials, private records or old approval signatures.

## How much of it was followed

The records show that Plans and Tasks were committed before work, and that deployments followed the owner's explicit word. Step 5 never happened: every review was done by the implementing agent, and none was independent.
Step 7 cannot be checked here, because the `dev` branch and the September commits are not in this repository ([history](15-project-history.md)).
