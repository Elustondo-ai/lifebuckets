# 01 Context and Domain: project status, 2 December 2026

**Status.** No context document is approved. The context package describes LifeBuckets as it was before Sprint 006, and Stage 07 has selected no context work.
Sprint 006 has moved the product on: any signed-in Google user now runs the life map from a tracker sheet of their own. The context record has not caught up, and nobody has reviewed it.

- **Scope.** This is ASFG-01's own three-slide section of the project status report, made as a direct specialist report at Pablo's request, relayed by 00 Governance. It is not an assembled deck, and it covers no other stage.
- **Snapshot.** 2 December 2026, commit `7a92fb4` on `codex/sprint-006-screen-fixes`. At that point 07's Sprint 006 review report, 00's sprint review page and both stages' READMEs were uncommitted. The hosted app runs release 1 (`c272413`, revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`), and the screen fixes are not released.
- **Coverage and checks.** ASFG-01 returned all three slides, and the packet checker answered `COMPLETE` for this single role. The run envelope is [`../run.json`](../run.json), kept outside this folder.
- **PowerPoint export: blocked.** The provider builder (`asfg-presentation/src/build.py`) is not installed in this checkout, so there is no `build/` folder. These Markdown and SVG sources are the deliverable.
- **Run ID.** `lifebuckets-status-2026-12-02`. Nothing here approves, plans or releases anything.

## Slides

### 1 · Intended: no context document is approved yet

[![Slide 1: no approved 01 context baseline; the draft describes one owner, while the approved Sprint 006 target serves any signed-in Google user](01-intended-no-approved-context-baseline/slide.svg)](01-intended-no-approved-context-baseline/slide.svg)

The only approved target is Sprint 006's, restarted with Pablo's approval on 2 December, and the draft does not describe it. [Speaker notes](01-intended-no-approved-context-baseline/speaker-notes.md)

### 2 · Actual: the context record describes LifeBuckets before Sprint 006

[![Slide 2: five context facts read at 5737a9b compared with the code at 7a92fb4 and hosted release 1](02-actual-context-predates-sprint-006/slide.svg)](02-actual-context-predates-sprint-006/slide.svg)

Five facts have changed: users, map data, writes, Google services and storage. The Assistant is still owner-only. [Speaker notes](02-actual-context-predates-sprint-006/speaker-notes.md)

### 3 · Planned: Stage 07 has selected no context work

[![Slide 3: Stage 07's next steps finish Sprint 006; no item is selected for 01 Context](03-planned-no-context-work-selected/slide.svg)](03-planned-no-context-work-selected/slide.svg)

07's next steps are the screen-fix release, Pablo's hosted checks, then the merge and AC19. 01's proposal to refresh the context is not planned. [Speaker notes](03-planned-no-context-work-selected/speaker-notes.md)

## Where the evidence lives

Each speaker-notes file ends with a "Fine print" section that cites the exact files behind its claims. The main sources are:
- the [context package](../../../README.md);
- 00's [Sprint 006 review](../../../../00-governance/01-sprint-006-sprint-review.md);
- 07's [review report](../../../../07-planning/sprint-006-review-report.md);
- `.asfg/sprint.json` and the two Sprint 006 closeout receipts;
- the code at `7a92fb4`.
