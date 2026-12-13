# LifeBuckets build and test

LifeBuckets is a personal web app: a life map of categories and luckets, plus a GPT Assistant served by a small Python chat server.
This folder explains how the app is built and tested, what the test runs of September 2026 showed, and what is known about the code in this repository today.

**Baseline.** Written on 30 November 2026 from commit `5737a9b` on branch `asfg/team/001`. Nothing was installed, built or run for it.

**Status.** Migrated and rewritten by ASFG-09 (Build and Test) from the older `docs/09-build-and-test/` and `docs/09-engineering/` records. No human has reviewed or accepted it.

```mermaid
flowchart TB
    s1["10-11 Sep 2026<br/>Sprints 001 and 002<br/>local emulator runs"]
    s3["12 Sep<br/>Sprints 003 and 004<br/>local and live-GPT runs"]
    s5["13 Sep<br/>Sprint 005<br/>last recorded run"]
    imp["3 Nov<br/>code imported into<br/>this repository"]
    now["30 Nov<br/>commit 5737a9b<br/>not built or tested"]
    s1 --> s3 --> s5 --> imp --> now
    classDef hist fill:#e0e7ff,stroke:#4338ca,color:#1f2937
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s1,s3,s5 hist
    class imp,now gap
```

*Figure: Every test result in this folder comes from the blue runs in September 2026. The code arrived in this repository without its history, and no run has been recorded since.*

## Reading order

| Document | What it answers |
| --- | --- |
| [How LifeBuckets is tested](01-how-lifebuckets-is-tested.md) | The suites, what each covers and the commands that run them |
| [Current state and gaps](02-current-state-and-gaps.md) | What can and cannot be said about the code here today |
| [Local review setup](03-local-review-setup.md) | How to run the app and the chat server on one machine |
| [Test history](04-test-history.md) | How the suites grew from Sprint 001 to Sprint 005 |
| [Sprint 001: read-only map](05-sprint-001-read-only-map.md) | First build, acceptance gates and offline checks |
| [Sprint 002: local color editing](06-sprint-002-local-color-editing.md) | Palette editing that never writes to the server |
| [Production build checks](07-production-build-checks.md) | The guarded production build |
| [Sprint 003: category matrix](08-sprint-003-category-matrix.md) | The status matrix and its visual refinements |
| [Sprint 004: Assistant, local](09-sprint-004-assistant-local.md) | Chat server tests and the first real GPT check |
| [Sprint 004: hosted candidate](10-sprint-004-hosted-candidate.md) | Checks made before the Assistant was hosted |
| [Sprint 005: dictation](11-sprint-005-dictation.md) | Voice input and its accessibility limit |
| [Migration record](12-migration-record.md) | What was migrated, skipped or handed off, and why |
| [Before the old folders go](13-before-the-old-folders-go.md) | Copied evidence, and the code that still writes into the old folders |
| [Old-folder inventory](14-old-folder-inventory.md) | The decision for each of the 46 old files |
| [Follow-up: taxonomy path](15-follow-up-taxonomy-path.md) | Open coding item: three callers read a folder that no longer exists |
| [SPRINT-013 feasibility: code and risks](16-sprint-013-feasibility-code-and-risks.md) | Planning: what hybrid Google access reuses, changes or adds in `server/gwi/`, and the main risks |
| [SPRINT-013 feasibility: sizes](17-sprint-013-feasibility-sizes.md) | Planning: sizes for the ten mandatory candidates and 08's dev-test queue |
| [SPRINT-013, A3: a generic Google layer](18-sprint-013-a3-generic-integration.md) | Planning: what in `server/gwi/` serves artifacts beyond the tracker, and what a generic seam would cost |
| [SPRINT-013 phase 1: experiment paths](19-sprint-013-experiment-paths.md) | Planning: the code, paths, callback and size for running 06's experiments on dev ([path list](19-sprint-013-experiment-paths.json)) |
| [GUI — React sub-specialist](gui-react/README.md) | The focus of 09's sub-specialist for the React frontend in `app/` |

## How to read the results

Every sprint result was produced by the implementing agent on its own working tree. None was independently reviewed, and "approved" labels in the old records do not carry over to these pages.
The old folders may be deleted, so each page cites its sources by path at commit `5737a9b`. The screenshots shown are copied into [`images/`](images/), and the manifests, audit and live result into [`evidence/`](evidence/). [Before the old folders go](13-before-the-old-folders-go.md) lists what code still uses them.
