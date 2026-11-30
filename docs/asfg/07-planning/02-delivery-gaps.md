# What the delivered sprints left open

Each of the five sprints shipped working software but stopped short of one or more closing steps.
These gaps matter for planning: the next sprint inherits them, and the old planning rules required the previous sprint to be closed first.
This page lists them so Pablo can decide which to close and which to accept as they are.

```mermaid
flowchart LR
    built["Built and<br/>implementer-tested<br/>001 to 005"]
    review["Independent review<br/>none recorded<br/>for any sprint"]
    accept["Human acceptance<br/>003, 004 recorded<br/>005 mic check pending"]
    merge["Merged into dev<br/>001 to 004 implied<br/>005 unknown"]
    clean["Sprint branch<br/>removed<br/>005 unknown"]
    next(["Next sprint<br/>can start"])
    built --> review --> accept --> merge --> clean --> next
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class built ok
    class accept,merge,clean warn
    class review block
```

*Figure: The closing steps the September plans asked for, and how far the records show the sprints got. Red is missing for every sprint; amber is partly recorded.*

## Gaps

| Gap | Sprints | Evidence | Who can close it |
| --- | --- | --- | --- |
| No independent technical review | 001 to 005 | Sprint 001's handoff is "PENDING"; Sprints 003 and 004 state that no independent review is claimed; 002 and 005 have implementer evidence only. | Pablo decides; 10 Review and Release runs a review if wanted |
| No recorded disposition for Sprints 001 and 002 | 001, 002 | The 002 report says "This is implementer verification, not independent review or human acceptance." Both were released together on 11 September. | Pablo |
| Owner sign-in check in production | 001, 002 | The 11 September record left owner reads, color saving and offline reopening "unverified"; on 12 September the record says "Existing authenticated browser session loaded server data", but offline restart was not tried. | Pablo with 11 Operations |
| Hosted microphone check | 005 | "Pablo verifies hosted microphone permission, capture, editable transcription, explicit Send, and GPT response on phone or desktop." | Pablo with 11 Operations |
| Merge and branch cleanup | 005 | "Merge to `dev`, branch cleanup, and promotion to `main` remain separate decisions." | Pablo |
| No `dev` branch here | All | This repository has only `main` and the team branch, although the project instructions name `dev` as the integration branch. | Pablo, 00 Governance |
| Release history missing | 003 to 005 | The release commits named in the deployment records are not in this repository. | 11 Operations |
| End-to-end gate probably broken | Any next sprint | Three code files read the taxonomy from a folder that no longer exists ([01 Context finding](../01-context-and-domain-analysis/10-repository-drift.md)). Inferred, not run. | 09 Build and Test |

Sources, at commit `5737a9b`: `docs/10-qa-review/sprint-001-review-handoff.md`, `sprint-003-release.md` and `sprint-004-review.md`; `docs/09-build-and-test/sprint-002-report.md`; `docs/11-operational-reality/production-deployment-2026-09-11.md`, `production-deployment-2026-09-12.md` and `sprint-005-hosted-deployment.md`; the old registry `docs/07-planning/sprints/README.md`; Git branches listed on 30 November 2026.

## What this means for the next sprint

The old registry's first step read: "Verify the previous sprint is merged into remote dev and its local/remote branches are removed; record evidence."
ASFG's own sprint start asks instead for a clean worktree and a new branch. Whether the old rule still applies is a question for 00 Governance and Pablo.
Until then, Planning treats the Sprint 005 merge and the missing `dev` branch as preconditions to settle before any Sprint 006 is proposed for start.
