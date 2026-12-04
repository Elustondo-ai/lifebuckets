# Sprint history: Sprints 001 to 006

Between 10 and 13 September 2026 LifeBuckets ran five sprints, from a read-only life map to voice dictation in a GPT Assistant.
The old sprint registry (`docs/07-planning/sprints/README.md`) still lists only Sprint 001, as "IMPLEMENTED; REVIEW PENDING".
This page replaces it with the integrated view from the build, review and operations records.
For the wider project story, including the move to a new repository in November, see 01 Context's [project history](../01-context-and-domain-analysis/15-project-history.md).

```mermaid
flowchart LR
    s1["Sprint 001<br/>Read-only life map<br/>tested locally 10-11 Sep"]
    s2["Sprint 002<br/>Local color editing<br/>built 11 Sep"]
    p1(["First personal production<br/>release, 11 Sep<br/>map plus local colors"])
    s3["Sprint 003<br/>Category status matrix<br/>deployed 12 Sep"]
    s4["Sprint 004<br/>ChatKit Assistant<br/>deployed 12 Sep"]
    s5["Sprint 005<br/>Assistant dictation<br/>deployed 13 Sep"]
    s1 --> s2 --> p1 --> s3 --> s4 --> s5
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s1,s2,s3,s4 ok
    class p1,s5 warn
```

*Figure: Order of delivery. Amber marks a release whose acceptance check is still recorded as pending: the owner's sign-in on 11 September and the microphone check for Sprint 005.*

## Goals and recorded outcomes

| Sprint | Goal, word for word | What the records show |
| --- | --- | --- |
| 001 Read-only life map | "Deliver a runnable phone-friendly life map with authenticated owner reads, a persisted business date, and offline reopening." | Implementer checks passed on local emulators, including 11 browser tests. Independent review stayed "PENDING". |
| 002 Local color editing | "Select a condition or action color directly from a lucket and save it locally." | Built as an uncommitted working diff with 14 unit tests passing. Colors stay on the device; no server write exists. |
| 003 Category status matrix | "Give a truthful, immediate view of every lucket's condition and action within its category." | 19 browser tests passed locally; deployed after Pablo asked for deployment and closure. |
| 004 ChatKit greeting proof of concept | "Prove one authenticated conversation from LifeBuckets through ChatKit to GPT and back." | Local proof, then a hosted chat server. Pablo confirmed real GPT replies and asked for the merge into `dev`. |
| 005 Assistant voice dictation | "Let the signed-in user dictate text into the existing Assistant composer." | Built and validated with a real transcription provider; deployed, with the hosted microphone check pending. |
| 006 Google Drive access, now rescoped | "The signed-in LifeBuckets owner connects Google Drive explicitly, and the server reads only the resources the owner approves." | Pablo closed it unfinished on 1 December 2026, with all 13 criteria unverified and the closeout receipt preserved. A rescope, in which each user's life map reads and writes their own tracker spreadsheet, is proposed on [page 23](23-sprint-006-rescope.md), not started. |

Sprints 001 and 002 reached users together: the production record of 11 September describes the app "with the Sprint 002 local color editor".
Sprint 003 started from `dev` "at merged `main`" and built on Sprint 002's local colors; Sprint 004's baseline branches "include the Sprint 003 merge"; Sprint 005's plan says "Sprint 004 is in remote dev".
That implies Sprints 001 to 004 were merged. No record says whether Sprint 005 was merged.

## Where the old records disagree

- **The registry stops at Sprint 001.** Folders for Sprints 002 to 005 exist, and records for 003 to 005 report deployment.
- **Sprint 005's plan is stale.** It says "PROPOSED REVISION after implementation stop", while its validation and deployment records show it built and released.
- **Commit hashes cannot be checked here.** History begins with a baseline commit on 3 November 2026, and none of the 14 plan, task or release hashes cited in the old plans exists in it.
- **The code does contain all five features**: local colors in `app/data/local-colors.ts`, the matrix in `app/features/life-map/LifeMap.tsx`, the `assistant` route, and transcription in `server/app.py`. Whether that code matches what was deployed is unknown.

## Sources, at commit `5737a9b`

- Plans: `docs/07-planning/sprints/` folders `sprint-001-read-only-life-map`, `sprint-002-local-color-editing`, `sprint-003-category-status-matrix`, `sprint-004-chatkit-poc` and `sprint-005-assistant-dictation`, each `01-sprint-plan.md`.
- Build evidence: `docs/09-build-and-test/sprint-001-test-report.md`, `sprint-002-report.md` and `sprint-003-validation.md`; `docs/09-engineering/sprint-005/validation.md`.
- Review: `docs/10-qa-review/sprint-001-review-handoff.md`, `sprint-003-release.md` and `sprint-004-review.md`.
- Operations: `docs/11-operational-reality/production-environment.md`, `sprint-004-hosted-deployment.md` and `sprint-005-hosted-deployment.md`.
