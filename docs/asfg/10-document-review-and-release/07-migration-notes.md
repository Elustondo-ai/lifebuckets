# Migration notes: where the old review records went

On 30 November 2026 ASFG-10 rewrote the pre-ASFG review and release records into this folder.
The old folders still exist on `main` and on this branch. Commit `cd8aaac`, pushed to `origin/main` on 30 November 2026, reverted the earlier deletion in `2e7b462`, so `main` now has the same files as `5737a9b`. The owner still plans to delete them, so every old source is cited by path at commit `5737a9b` ([Sources](09-sources.md)).

```mermaid
flowchart LR
    subgraph old["Old records at 5737a9b"]
        o1["10-qa-review/README.md"]
        o6["Registry, roadmap, test strategy,<br/>verification tasks, adaptation record"]
        o2["10-qa-review/<br/>sprint-001-review-handoff.md"]
        o3["10-qa-review/<br/>sprint-003-release.md"]
        o4["10-qa-review/<br/>sprint-004-review.md"]
        o7["09 and 11 sprint evidence,<br/>later sprint plans"]
        o5["templates/review.md,<br/>templates/disposition.md"]
    end
    subgraph new["This folder"]
        n1["01 How review and<br/>release work"]
        n2["02 Release history<br/>by sprint"]
        n3["03 Sprint 001<br/>review handoff"]
        n4["04 Sprint 003<br/>release record"]
        n5["05 Sprint 004<br/>review record"]
        n6["06 Review and<br/>disposition records"]
    end
    o1 --> n1
    o6 --> n1
    o2 --> n3
    o3 --> n4
    o4 --> n5
    o7 --> n2
    o5 --> n6
```

*Figure: Which old record fed which new document. Document 02 also draws on documents 03 to 05.*

## How the records were changed

- Rewritten for readers, each with a diagram, and split to stay within 50 lines.
- Every status is kept as written: PENDING, DEPLOYED, ACCEPTED FOR DEV INTEGRATION. Nothing was upgraded.
- Commit hashes, Hosting identifiers and approval references were left in the originals. Old approvals do not transfer, and the cited commits are not in this repository.

## Skipped, and why

| Old material | Reason |
| --- | --- |
| `10-qa-review/README.md` links | Navigation only. Its one rule moved to document 01, and this folder's README replaces its links. |
| The other 16 templates in `docs/templates/` | They belong to other stages: context, intent, use cases, strategy, proof of concept, architecture, components, contracts, specifications, plans, scope, tests, environments, deployments, learning. |
| `docs/templates/README.md` | An index of blank forms. Its two rules, approval by commit and no reviewer initials, are discussed in documents 01 and 06. |
| Blank form layout of the review and disposition templates | ASFG documents explain rather than offer forms to fill. Their content is in document 06. |
| Sprint 003 deployment procedure and operating notes | Operations material; left for 11 Operations. |
| Sprint 004 hosted release details and runbook | Operations material; left for 11 Operations. |
| `docs/README.md` lifecycle index | Superseded by `docs/asfg/README.md`. |
| `docs/reference/methodology-adaptation.md` | A historical record of the pre-ASFG setup, for 00 Governance. Only its review decisions are cited, in document 01. |

Handoffs to other stages and the open questions are in [handoffs and open questions](08-handoffs-and-open-questions.md).
