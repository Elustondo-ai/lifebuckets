# What each sprint went through, from checks to production

Five sprints ran between 10 and 13 September 2026. The records show four of them deployed to the owner's personal production, and none independently reviewed.
This page lines up each sprint against the steps in [how review and release work](01-how-review-and-release-work.md). Every status comes from an old record and was not re-checked.

```mermaid
flowchart TB
    h1["Sprint 001<br/>read-only map"] --> a1["Checks: done"] --> b1["Review: PENDING"] --> c1["Owner: not recorded"] --> d1["Live: no own record"] --> e1["Dev merge: implied later"]
    h2["Sprint 002<br/>local colors"] --> a2["Checks: done"] --> b2["Review: none"] --> c2["Owner: asked to deploy"] --> d2["Live: 2026-09-11"] --> e2["Dev merge: implied later"]
    h3["Sprint 003<br/>status matrix"] --> a3["Checks: done"] --> b3["Review: none"] --> c3["Owner: asked to deploy"] --> d3["Live: 2026-09-12"] --> e3["Dev merge: in a later plan"]
    h4["Sprint 004<br/>GPT Assistant"] --> a4["Checks: done"] --> b4["Review: implementer only"] --> c4["Owner: accepted for dev"] --> d4["Live: 2026-09-12"] --> e4["Dev merge: in a later plan"]
    h5["Sprint 005<br/>dictation"] --> a5["Checks: done"] --> b5["Review: none"] --> c5["Owner: hosted check pending"] --> d5["Live: 2026-09-13"] --> e5["Dev merge: not recorded"]
    classDef sprint fill:#e0e7ff,stroke:#4338ca,color:#1f2937
    classDef done fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef gap fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef open fill:#fef3c7,stroke:#b45309,color:#1f2937
    class h1,h2,h3,h4,h5 sprint
    class a1,a2,a3,a4,a5,c2,c3,c4,d2,d3,d4,d5,e3,e4 done
    class b1,b2,b3,b4,b5 gap
    class c1,c5,d1,e1,e2,e5 open
```

*Figure: One column per sprint. Green means a record says the step happened; red means independent review is missing; amber means pending, inferred or not recorded. Merge status comes from the next sprint's plan.*

## Sprint by sprint

| Sprint | What the records state |
| --- | --- |
| 001 | Implementer checks complete; independent review PENDING ([handoff][s1]). No release record of its own. *Inferred:* its read-only map went live inside the Sprint 002 deployment. |
| 002 | "Implementer verification, not independent review" ([report][s2]). Deployed on 11 September at the owner's request; the owner's signed-in check was still pending when the record was written ([deployment][s2d]). |
| 003 | Released on 12 September after the owner's visual review; no independent review claimed; merge outstanding at release ([release record](04-sprint-003-release-record.md)). The [Sprint 004 plan][p4] later says `dev` includes the Sprint 003 merge. |
| 004 | ACCEPTED FOR DEV INTEGRATION by the owner; the reviewer was the implementing agent ([review record](05-sprint-004-review-record.md)). The [Sprint 005 plan][p5] later says Sprint 004 is in remote `dev`. |
| 005 | Deployed on 13 September; the record does not say who authorized it. The owner's hosted microphone check was still pending; merge and promotion were left as separate decisions ([deployment][s5d], [validation][s5]). |

## What the pattern shows

- No sprint has an independent review on record, and no owner disposition record exists. Owner decisions were given in conversation and written down by the implementing agent.
- The review records never close the merge step; the next sprint's plan does. *Inferred:* Sprints 001 and 002 reached `dev` too, since later sprints built on them ([07 Planning sprint history](../07-planning/01-sprint-history.md)). Nothing records a Sprint 005 merge or a clear promotion to `main`.
- The Sprint 005 deployment calls its source a "reviewed commit" but names no reviewer and links no review.
- The release commits cited by the records are not in this repository, whose history starts on 3 November 2026. The code here cannot be matched to what was deployed ([01 Context, repository drift](../01-context-and-domain-analysis/10-repository-drift.md)).

Old sources are linked at commit `5737a9b`; [Sources](09-sources.md) gives each path and the stage document that now carries it.

[s1]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/10-qa-review/sprint-001-review-handoff.md
[s2]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/09-build-and-test/sprint-002-report.md
[s2d]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/11-operational-reality/production-deployment-2026-09-11.md
[s5]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/09-engineering/sprint-005/validation.md
[s5d]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/11-operational-reality/sprint-005-hosted-deployment.md
[p4]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md
[p5]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md
