# Open questions and handoffs

Migrating the operations records raised questions that only Pablo can answer, and findings that belong to other stages. Each handoff is a proposal to that stage's owner. Nothing outside this folder was changed, and the coordinator decides the actual routing. Sprint 006's releases are on [page 16](16-sprint-006-tracker-release.md) and [page 17](17-sprint-006-screen-fix-release.md); the Drive checklist in pages 10 to 15 is superseded.

## Two deployment limits

- **What is running today has not been verified.** Four historical deployments are documented, R1 to R4, the last on 13 September 2026. **Owner reports:** at 17:50 local time on 30 November 2026, Pablo's phone screenshots of `lifebuckets-bd43d.web.app` showed the Google sign-in screen, then the owner's life map signed in, with an "Assistant ↗" link. So personal production is still in use, Google sign-in works, and the served web app has the Assistant link, which first shipped in R3 (**inferred**: R3 or a later release is serving). Nobody has inspected the project itself, so the build and Hosting release, the chat backend, rules, billing and whether R4 is serving remain unknown.
- **The backend release script still requires the old Sprint 004 branch.** [`scripts/chatkit/deploy.py`](../../../scripts/chatkit/deploy.py) (line 71) refuses its provision, backend and hosting steps unless the current branch is `codex/sprint-004-chatkit-poc`. Only the read-only preflight runs on other branches. So the documented backend release cannot be followed from any current branch without a code change, and how R4's backend was released is unexplained.

```mermaid
flowchart LR
    ops["11 Operations<br/>this migration"]
    pablo(["Pablo<br/>five questions"])
    p07["07 Planning<br/>registry, plans, inspection item"]
    p05["05 Architecture<br/>scaling proposal"]
    p09["09 Build and Test<br/>release gate, image, settings"]
    p10["10 Review and Release<br/>review records"]
    p12["12 Observability<br/>cost and error signals"]
    p00["00 Governance<br/>receipts, release status"]
    ops --> pablo
    ops --> p07
    ops --> p05
    ops --> p09
    ops --> p10
    ops --> p12
    ops --> p00
```

*Figure: Where the open items go next.*

## Questions for Pablo

1. Will you authorize a read-only inspection of `lifebuckets-bd43d` to find out what is live, so this folder can record actual current state?
2. Where are the release commits `f8c2a48`, `5799be0`, `0d4ccfa` and `a4026bb`? Another repository or branch?
3. Did you complete the hosted microphone check for Sprint 005 (R4)? If so, what did you observe?
4. Who authorized R4, and how was its backend released, given that `deploy.py` accepts only the Sprint 004 branch?
5. Your screenshots of 30 November show personal production still in use. Should ASFG record R4 as the current release now, or wait until an inspection (question 1) confirms what is serving?

## Handoffs

| To | Proposal |
| --- | --- |
| 07 Planning | The release rules from the deployment plans and task lists you handed over are now in [04](04-release-safeguards.md). The rest of those plans is planning history, readable at `5737a9b`. Add work items for a read-only production inspection and for recovering release history. The registry and README still deny any deployment. |
| 05 Architecture | `docs/05-high-level-architecture/cloud-run-scaling.md` (at `5737a9b`) is a proposed design and belongs to Architecture. The one-instance limit is described in [05](05-rollback-and-recovery.md) and [07](07-operational-risks.md). |
| 09 Build and Test | The hosted runbook and the operational part of the Sprint 003 release note are migrated here, so they need not be migrated again. Within a sprint: update the release-branch gate in `deploy.py`, keep test packages out of the production image, and add `VITE_CHATKIT_DOMAIN_KEY` to `.env.example`. |
| 10 Review and Release | `docs/10-qa-review/sprint-003-release.md` and `sprint-004-review.md` (at `5737a9b`) are review and closure records for Review and Release. Only their operational facts were used here. |
| 12 Observability | No usage, cost, latency or error monitoring is recorded for production. Consider a budget alert and basic Cloud Run signals. |
| 00 Governance | ASFG status reports no release, but the records show four. Decide how to record a release from before ASFG. Exact-hash receipts for this folder were not written, because Pablo deferred them. |
