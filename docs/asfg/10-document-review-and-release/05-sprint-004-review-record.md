# Sprint 004: owner acceptance, reviewed only by the implementing agent

Sprint 004 added the Assistant: a proof of concept that lets the owner chat with GPT through a hosted chat server.
**The record states: ACCEPTED FOR DEV INTEGRATION; hosted GPT and user journey passed** (12 September 2026).
Its reviewer was the implementing agent. The record claims no independent technical review and no reviewer initials.

```mermaid
flowchart TB
    subgraph agent["Implementing agent"]
        val["Validates the candidate: build,<br/>typecheck, 18 unit, 30 Python checks"]
        hosted["Hosted checks: configuration,<br/>widget recovery, no server key<br/>in the public build"]
        rel["Runs the hosted release"]
    end
    subgraph owner["Owner"]
        commit["Reviews and commits the candidate;<br/>authorizes deployment and key transfer"]
        use["Uses the hosted Assistant;<br/>real GPT replies"]
        accept["Accepts for dev integration;<br/>asks for merge and branch closure"]
    end
    indep["Independent reviewer:<br/>none"]
    val --> hosted --> commit --> rel --> use --> accept
    indep -.->|"never involved"| accept
    classDef gap fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class indep gap
```

*Figure: Who did what before acceptance. Every check came from the implementing agent; the owner judged by using the live Assistant.*

## What the owner decided

The owner reviewed and committed the candidate, enabled billing, and authorized the deployment and the transfer of the exact server key.
After using the hosted Assistant and confirming real GPT replies, the owner reported that everything worked. On 12 September the owner asked for the merge into `dev` and for the branch to be closed.
The review record does not close that step, but the [Sprint 005 plan][p5] later says Sprint 004 is in remote `dev` and its sprint branches are removed.

## Known limits at acceptance

- Temporary chats can vanish on refresh or restart. The interface explains how to recover with New chat.
- Open tabs may need closing and reopening to load the new app shell. Personal site data must not be cleared.
- No promotion to `main`, security-rules deployment or personal data migration took place.

## Reading this as a review record

- **ASFG-10 assessment:** this is an owner-acceptance record backed by implementer evidence, not an independent review.
- The candidate's [hosted validation][hosted] also names the implementing agent as reviewer.
- The release commit named in the record is not in this repository.

## Not migrated

Hosted release identities, billing, cloud resources, secret binding and the runbook belong to 11 Operations, now in its [release history](../11-operational-reality-devops-and-user-acceptance/02-release-history.md) and [release procedure](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md). Validation detail is in 09's [hosted candidate](../09-build-and-test-cycle/10-sprint-004-hosted-candidate.md).

## Sources

Old paths are at commit `5737a9b`; each link opens that commit.

- Original review record: [`docs/10-qa-review/sprint-004-review.md`][review], migrated here without its release commit.
- [`docs/09-engineering/sprint-004/hosted-validation.md`][hosted], [`docs/11-operational-reality/sprint-004-hosted-deployment.md`][deploy] and [`docs/09-engineering/sprint-004/hosted-runbook.md`][runbook].
- Merge evidence: [`docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md`][p5].

[review]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/10-qa-review/sprint-004-review.md
[hosted]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/09-engineering/sprint-004/hosted-validation.md
[deploy]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/11-operational-reality/sprint-004-hosted-deployment.md
[runbook]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/09-engineering/sprint-004/hosted-runbook.md
[p5]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md
