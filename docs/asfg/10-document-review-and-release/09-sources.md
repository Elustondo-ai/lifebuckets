# Sources these documents cite

The documents in this folder rewrite records from the pre-ASFG `docs/` folders, which are due to be deleted.
Each old source is listed here by its path at commit `5737a9b`, which is part of the history of `origin/main`, so the citation survives the deletion.
Read one with `git show 5737a9b:<path>`, or on GitHub at `blob/5737a9b754eac012f900eb84af86a12164168cab/<path>` in the LifeBuckets repository.
The middle column points to the ASFG document that now carries the same material. The [source map](07-migration-notes.md) shows how the review records were rewritten.

## Review and release records, migrated here

| Old path at `5737a9b` | Now in | Cited by |
| --- | --- | --- |
| `docs/10-qa-review/README.md` | [01](01-how-review-and-release-work.md) | 01 |
| `docs/10-qa-review/sprint-001-review-handoff.md` | [03](03-sprint-001-review-handoff.md) | 02, 03 |
| `docs/10-qa-review/sprint-003-release.md` | [04](04-sprint-003-release-record.md) | 04 |
| `docs/10-qa-review/sprint-004-review.md` | [05](05-sprint-004-review-record.md) | 05 |
| `docs/templates/review.md`, `docs/templates/disposition.md` | [06](06-review-and-disposition-records.md) | 01, 06 |
| `docs/templates/README.md` | Its review rules, in [06](06-review-and-disposition-records.md) | 06 |

## Rules cited from other old folders

| Old path at `5737a9b` | Now in | Cited by |
| --- | --- | --- |
| `docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md` | 04 [Evaluation approach](../04-benchmarks-and-eval-strategy/01-evaluation-approach.md) | 01 |
| `docs/07-planning/roadmap.md` | 07 [Roadmap progress](../07-planning/03-roadmap-progress.md) | 01 |
| `docs/07-planning/sprints/README.md` | 07 [Sprint history](../07-planning/01-sprint-history.md) | 01 |
| `docs/07-planning/sprints/sprint-001-read-only-life-map/08-verification-tasks.md` | Its review rules, in [01](01-how-review-and-release-work.md) and [03](03-sprint-001-review-handoff.md); the tasks are for 08 Detailed Design | 01, 03 |
| `docs/reference/methodology-adaptation.md` | No ASFG successor yet; its review decisions are in [01](01-how-review-and-release-work.md) | 01 |

## Evidence owned by other stages, cited but not migrated here

| Old path at `5737a9b` | Now in | Cited by |
| --- | --- | --- |
| `docs/09-build-and-test/sprint-001-delivered-scope.md`, `sprint-001-test-report.md` | 09 [Sprint 001](../09-build-and-test-cycle/05-sprint-001-read-only-map.md) | 03 |
| `docs/09-build-and-test/sprint-001-setup.md` | 09 [Local review setup](../09-build-and-test-cycle/03-local-review-setup.md) | 03 |
| `docs/09-build-and-test/sprint-001-evidence/source-sha256.txt` | 09 [byte-identical copy](../09-build-and-test-cycle/evidence/sprint-001-source-sha256.txt) | 03 |
| `docs/09-build-and-test/sprint-002-report.md` | 09 [Sprint 002](../09-build-and-test-cycle/06-sprint-002-local-color-editing.md) | 02 |
| `docs/09-build-and-test/sprint-003-validation.md` | 09 [Sprint 003](../09-build-and-test-cycle/08-sprint-003-category-matrix.md) | 04 |
| `docs/09-engineering/sprint-004/hosted-validation.md` | 09 [Hosted candidate](../09-build-and-test-cycle/10-sprint-004-hosted-candidate.md) | 05 |
| `docs/09-engineering/sprint-004/hosted-runbook.md` | 11 [Release procedure](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md), [rollback](../11-operational-reality-devops-and-user-acceptance/05-rollback-and-recovery.md) | 05 |
| `docs/09-engineering/sprint-005/validation.md` | 09 [Sprint 005](../09-build-and-test-cycle/11-sprint-005-dictation.md) | 02 |
| `docs/11-operational-reality/production-deployment-2026-09-11.md`, `production-deployment-2026-09-12.md` | 11 [Release history](../11-operational-reality-devops-and-user-acceptance/02-release-history.md) | 02, 04 |
| `docs/11-operational-reality/sprint-004-hosted-deployment.md`, `sprint-005-hosted-deployment.md` | 11 [Release history](../11-operational-reality-devops-and-user-acceptance/02-release-history.md) | 02, 05 |
| `docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`, `sprint-005-assistant-dictation/01-sprint-plan.md` | 07 [Sprint history](../07-planning/01-sprint-history.md) | 02, 04, 05 |

The "Now in" links reflect the other stage folders as saved on 30 November 2026. Those documents are proposals that no one has accepted yet.
