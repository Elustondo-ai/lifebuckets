# Migration record

On 30 November 2026 ASFG-09 (Build and Test) moved the build and test material of the older documentation tree into this folder, rewritten to the ASFG documentation standard. The originals were left untouched.
They may be deleted, so sources are cited by path at commit `5737a9b`, and every screenshot or evidence file a page depends on is copied here.

```mermaid
flowchart TB
    code["Code at 5737a9b<br/>read and hashed, not run"]
    old1["docs/09-build-and-test/<br/>setup, Sprint 001-003 reports,<br/>production config note"]
    old2["docs/09-engineering/<br/>Sprint 004 and 005 records"]
    here["docs/asfg/09-build-and-test-cycle/<br/>pages, images/, evidence/"]
    p11["11 Operations<br/>runbook, deployments"]
    p10["10 Review and Release<br/>review handoffs, releases"]
    code --> here
    old1 --> here
    old2 --> here
    old2 -.->|"hosted runbook"| p11
    old1 -.->|"deployment choices"| p11
    here -.->|"links only"| p10
```

*Figure: Solid arrows are migrated content; dashed arrows are material another stage's owner migrated.*

## Migrated

| Source under `docs/`, at commit `5737a9b` | Now in |
| --- | --- |
| `09-build-and-test/sprint-001-setup.md`, `09-engineering/sprint-004/README.md` | [Local review setup](03-local-review-setup.md) |
| `09-build-and-test/sprint-001-delivered-scope.md`, `sprint-001-test-report.md` | [Sprint 001](05-sprint-001-read-only-map.md) |
| `09-build-and-test/sprint-002-report.md` | [Sprint 002](06-sprint-002-local-color-editing.md) |
| `09-build-and-test/production-config-progress.md` | [Production build checks](07-production-build-checks.md) |
| `09-build-and-test/sprint-003-validation.md` | [Sprint 003](08-sprint-003-category-matrix.md) |
| `09-engineering/sprint-004/validation.md`, `live-result.json` | [Sprint 004, local](09-sprint-004-assistant-local.md) |
| `09-engineering/sprint-004/hosted-validation.md` | [Sprint 004, hosted candidate](10-sprint-004-hosted-candidate.md) |
| `09-engineering/sprint-005/validation.md` | [Sprint 005](11-sprint-005-dictation.md) |
| All of the above, plus the code | [Overview](README.md), [how it is tested](01-how-lifebuckets-is-tested.md), [current state](02-current-state-and-gaps.md), [history](04-test-history.md) |

The [old-folder inventory](14-old-folder-inventory.md) gives the decision for every file, and [before the old folders go](13-before-the-old-folders-go.md) lists what was copied.

## Skipped, and why

- **The two old READMEs**: navigation only, replaced by this folder's README.
- **Raw logs and screenshots no page shows**: cited by path. The ownership checker refused `.log` copies, which it treats as non-documentation needing a sprint.
- **The synthetic sign-in values** in the old setup guides: not repeated; the guide points to `scripts/fixtures/seed.mjs`.
- **Sprint 001's task table (T01–T09)**: task reconciliation belongs to 07 Planning; the delivered behavior is summarized.
- **Old status labels, approvals and commit claims**: not carried over. Commits are cited only as the revisions the records name.
- **`docs/templates/test-report.md`**: an SDLC2 template, superseded by the ASFG standard. Its future is for 00 Governance.

## Handoffs and open questions

| To | What |
| --- | --- |
| 07 Planning | A sprint to repair the taxonomy path, rerun the suites, redirect test screenshots and write source companions |
| 08 Detailed Design | Where `taxonomy.json` should live, which decides how the broken path is fixed; see the [follow-up for coding](15-follow-up-taxonomy-path.md) |
| 11 Operations, 10 Review and Release | Nothing further: they migrated the runbook, deployments and release records |

Open: do the suites pass on this code, and is the deployed app this code? The release commits are missing, so neither can be shown here.
