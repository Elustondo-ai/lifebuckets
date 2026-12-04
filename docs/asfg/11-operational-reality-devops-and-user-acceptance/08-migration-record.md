# Migration from the old operations records

On 30 November 2026 Pablo asked each specialist to move worthwhile documents from the old `docs/` folders into `docs/asfg/`. This page records what Operations took, what it left and why. This work did not change, move or delete any old file. Pablo plans to delete the old folders, so every old source is cited by path at commit `5737a9b`, and the evidence files these pages rely on are copied here.

```mermaid
sankey-beta
Environment declaration and preflight,01 Production environment,1
Environment declaration and preflight,02 Release history,1
Templates,01 Production environment,1
Templates,03 Release procedure,1
Deployment plans from 07 Planning,04 Release safeguards,2
Runbook and Sprint 003 release note,03 Release procedure,1
Runbook and Sprint 003 release note,05 Rollback and recovery,1
Runbook and Sprint 003 release note,06 Live checks and acceptance,1
Four release records and logs,02 Release history,1
Four release records and logs,05 Rollback and recovery,1
Four release records and logs,06 Live checks and acceptance,1
Four release records and logs,07 Operational risks,1
```

*Figure: Old sources on the left feed the new pages on the right. Band width counts contributions, not text volume. Page 07 also draws on the [01 Context package](../01-context-and-domain-analysis/README.md).*

## Migrated and rewritten

All paths are at commit `5737a9b`.

| Old source | Now in |
| --- | --- |
| `docs/11-operational-reality/production-environment.md`, `deployment-preflight-2026-09-11.md` | 01, 02 |
| `docs/11-operational-reality/production-deployment-2026-09-11.md`, `production-deployment-2026-09-12.md`, `sprint-004-hosted-deployment.md`, `sprint-005-hosted-deployment.md` | 02, 05, 06, 07 |
| `docs/09-engineering/sprint-004/hosted-runbook.md` | 03, 05, 06 |
| Operational parts of `docs/10-qa-review/sprint-003-release.md` | 03, 05 |
| `docs/templates/deployment.md`, `docs/templates/environment.md` | Structure of 01 and the checklist in 03 |
| Release rules in `docs/07-planning/sprints/`: Sprint 001 `09-deployment-scope-proposal.md`, Sprint 002 `04-production-deployment-tasks.md`, Sprint 004 `05-hosted-deployment-plan.md` and `06-hosted-deployment-tasks.md` | 04 |

## Copied unchanged

| Old file | Copy | Note |
| --- | --- | --- |
| `docs/11-operational-reality/production-evidence/build.log`, `rules-deploy.log`, `hosting-deploy.log` | [`evidence/r1-2026-09-11/`](evidence/r1-2026-09-11/build.log.txt) | R1 deployment logs, cited in 02. Bytes are identical and SHA-256 matches; `.txt` was added to each name because the ASFG write check accepts only documentation file types. No secrets are in them. |

## Not migrated

| Item | Reason |
| --- | --- |
| `docs/11-operational-reality/README.md` | A navigation page, replaced by this folder's [README](README.md). |
| `docs/09-build-and-test/production-config-progress.md` | A progress note made obsolete by R1 the same day. The choices it awaited are in 01 and its build guard in 03; the rest is Build and Test's. |
| `docs/09-build-and-test/production-config-evidence/browser-run.log` | A local test log; Build and Test evidence. |
| `docs/09-engineering/sprint-004/hosted-validation.md` | Pre-release validation, owned by Build and Test. Its open items appear in 06 and 07. |
| The plans and task lists above, as documents | Only their release rules belong here. The rest is planning history. |
| The two templates as blank forms | ASFG pages carry no fill-in forms. Their headings were kept. |
| File hashes, build IDs, image digests, web app ID, project number, backend URL, owner email | Not needed to operate or roll back, or personal. They remain in the original records at `5737a9b`. |

Status labels, approval statements and commit-based approvals in the sources were not carried over. Open questions and handoffs are in [the next page](09-open-questions-and-handoffs.md).
