# Sprint Registry

## Registered sprints

| Sprint | Goal | State | Plan / Tasks approval |
| --- | --- | --- | --- |
| [001 — Read-only life map](sprint-001-read-only-life-map/01-sprint-plan.md) | Authenticated map, persisted date, offline restart. | IMPLEMENTED; REVIEW PENDING | Plan: 83f4e59; Tasks: b967e41. |
| [002 — Local color editing](sprint-002-local-color-editing/) | Pick a lucket's colors, saved on the device. | Built as an uncommitted diff, 14 unit tests passing (sprint history). | See its folder. |
| [003 — Category status matrix](sprint-003-category-status-matrix/) | Every lucket's condition and action in its category. | 19 browser tests passed locally; deployed. | See its folder. |
| [004 — ChatKit proof of concept](sprint-004-chatkit-poc/) | One authenticated conversation through ChatKit and back. | Hosted; Pablo confirmed real replies and asked for the merge into dev. | See its folder. |
| [005 — Assistant dictation](sprint-005-assistant-dictation/) | Dictate into the Assistant composer. | Deployed; the hosted microphone check is pending. | See its folder. |
| 006 — Drive access, then tracker link | Each user's life map reads and writes their own tracker. | CLOSED UNFINISHED three times: receipts `a3078b61` (1 Dec), `0809b0be` (2 Dec), `639b84b0` (4 Dec). Branch in dev. | [ASFG 07](../../asfg/07-planning/) pages 08–23. |
| 007 — Dev environment | Safe, realistic testing at lifebuckets-dev. | CLOSED UNFINISHED, receipt `4398c6f4` (8 Dec). Branch in dev. | Started by Pablo; scope in the receipt. |
| 008 — Push to deploy | A push to dev deploys dev; a push to main deploys production. | CLOSED UNFINISHED, receipt `495bfbbf` (9 Dec). Branch in dev. | Scope in the receipt. |
| 009 — Daily cycle | Open, plan, do and close each day in the user's own tracker. | CLOSED UNFINISHED, receipt `499d6ea9` (10 Dec), continued as 010. Branch in dev. | [ASFG 07](../../asfg/07-planning/) pages 24–35. |
| 010 — Daily cycle v2.1 | The v2.1 screens, Awareness to Close. | CLOSED UNFINISHED, receipt `dd22a260` (11 Dec). Branch in dev. | [ASFG 07](../../asfg/07-planning/) pages 36–39. |
| 011 | Not used by Team 001. | Reserved for Team 002's proposed split. | — |
| 012 — Register, Drive and Close | Register at once; connect a Drive root folder; close each day into a verified copy. | CLOSED UNFINISHED, receipt `3fd576f4` (13 Dec). Dev runs `ab386a8`; closure commits `5a2ac47` and `e7eb7f9`. | [ASFG 07](../../asfg/07-planning/) pages 40–43. |
| 013 — Constrained Google Drive Integration | Folder sharing plus `drive.file`, verified on the backend; no Picker, no browser tokens, no full Drive. | APPROVED by Pablo 13 Dec (objective and start); branch `codex/sprint-013-constrained-drive`. | [ASFG 07](../../asfg/07-planning/) pages 44–52; start definition page 51. |

[Sprint 001 evidence](../../09-build-and-test/sprint-001-test-report.md) and [review handoff](../../10-review-and-release/sprint-001-review-handoff.md) are available.

## Create a sprint package

0. Verify the previous sprint is merged into remote dev and its local/remote branches are removed; record evidence.
1. Create sprint-NNN-short-name/ and draft 01-sprint-plan.md using the [Plan template](../../templates/sprint-plan.md).
2. After Pablo commits the Plan and dependencies, draft 02-sprint-plan-tasks.md using the [Tasks template](../../templates/sprint-plan-tasks.md).
3. After the Tasks commit and explicit implementation authorization, create the dedicated sprint branch from verified current dev.
4. Link the delivered-scope report and test evidence from Build and Test.
5. Link independent review and human disposition from Review and Release.
6. Link any authorized deployment and live results from Operational Reality.
7. Record Pablo's merge into dev and local/remote branch cleanup before starting the next sprint.
8. Preserve correction reports and superseded evidence with explicit relationships.

Register sprint path, goal, actual state, Plan/Tasks commits, and evidence links here.
A draft folder or a status label never authorizes implementation.
