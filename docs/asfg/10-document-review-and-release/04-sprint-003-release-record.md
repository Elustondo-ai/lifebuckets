# Sprint 003: released after the owner's visual review

Sprint 003 turned the life map into a category status matrix. Its final refinements were neutral gray surfaces, a shared left edge for the matrix, compact lucket rows, and the order condition, action, code, name.
**The record states: DEPLOYED.** The owner reviewed the local interface and asked for deployment and sprint closure on 12 September 2026.
No independent technical review was claimed, and the merge was left to the owner.

```mermaid
flowchart LR
    local["Owner reviews<br/>the local interface"] --> request["Owner asks for<br/>deployment and closure"]
    request --> deploy["Hosting-only release<br/>to personal production"]
    deploy --> verify["Live checks: owner data,<br/>new matrices, theme,<br/>compact rows"]
    verify --> kept["Pending local colors<br/>survived the update"]
    verify -.-> notrun["Not tried live:<br/>fresh color edits,<br/>offline restart"]
    request -.-> outstanding["Open at release:<br/>independent review, merge"]
    classDef open fill:#fef3c7,stroke:#b45309,color:#1f2937
    class notrun,outstanding open
```

*Figure: The release as recorded, 12 September 2026. Amber items were open when the record was written.*

## Release scope

Only Firebase Hosting was released, to the personal production project, using the existing production configuration and Google sign-in.
The release excluded security rules, user provisioning, writes to personal records and server synchronization. Local color persistence was unchanged.

## Evidence and its limits

- Local validation is in the [Sprint 003 validation report][validation]; implementer evidence only.
- The owner's visual review exists only as the agent's account of their conversation. The validation report lists the refinements the owner asked for; no record written by the owner exists.
- The live page and service worker matched the build. Authenticated owner data, the new matrices, the neutral theme and the compact rows were checked live.
- Fresh color edits and offline restart passed locally but were not tried in production.
- The record names the deployed source commit and Hosting identifiers. That commit is not in this repository, so the release cannot be traced to code here.

## Still open

Independent technical review is still outstanding; no record claims it. The merge was outstanding at release, but the [Sprint 004 plan][p4] later says `dev` includes the Sprint 003 merge.

## Not migrated

The eight-step deployment procedure and the operating notes belong to 11 Operations: a waiting service worker, never clearing local data, and rollback to the recorded Hosting release. 11 Operations now covers them in its [release procedure](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md), [release history](../11-operational-reality-devops-and-user-acceptance/02-release-history.md) and [rollback and recovery](../11-operational-reality-devops-and-user-acceptance/05-rollback-and-recovery.md).

## Sources

Old paths are at commit `5737a9b`; each link opens that commit.

- Original release record: [`docs/10-qa-review/sprint-003-release.md`][release], migrated here without its commit and Hosting identifiers.
- Validation: [`docs/09-build-and-test/sprint-003-validation.md`][validation], now in 09's [Sprint 003](../09-build-and-test-cycle/08-sprint-003-category-matrix.md).
- Deployment: [`docs/11-operational-reality/production-deployment-2026-09-12.md`][deploy]; merge evidence: [`docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`][p4].

[release]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/10-qa-review/sprint-003-release.md
[validation]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/09-build-and-test/sprint-003-validation.md
[deploy]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/11-operational-reality/production-deployment-2026-09-12.md
[p4]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md
