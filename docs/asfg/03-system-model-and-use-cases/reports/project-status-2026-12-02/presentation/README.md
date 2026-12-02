# Stage 03 project status, 2 December 2026

Three status slides from ASFG-03 (System Model and Use Cases) for Pablo: what stage 03 intends, what demonstrably works and what Planning proposes next. They cover only stage 03, for the Sprint 006 tracker use case.

**Summary.** UC-11, the life map from a tracker the user owns, has twelve scenarios. Pablo approved them with the rescope on 1 December, recorded in a commit message rather than a receipt. Five scenarios were seen on hosted release 1. The other seven pass only against a simulated tracker. Pablo's hosted walk-through after the screen-fix release would cover five of those seven. No hosted step is planned for the conflict (d) or the unusable sheet (f).

**Run.** `lifebuckets-status-2026-12-02`, a direct specialist report requested by 00 Governance on Pablo's behalf. **Snapshot:** commit `7a92fb4` on `codex/sprint-006-screen-fixes`, with 00's sprint review and 07's review report uncommitted. **Hosted:** release 1, commit `c272413`; the screen fixes are not released.
**Coverage.** Stage 03 only, three of three slides. The packet checker returned COMPLETE (exit 0) for the single-role envelope `../run.json`, which sits outside this folder. **Export:** blocked, because the ASFG presentation builder is not installed in this checkout and the checker found no renderer. These sources are the deliverable.
**Status.** Prepared by ASFG-03. No human has reviewed it; it approves nothing and requests no release.

## Slides

| # | Slide | Notes |
| --- | --- | --- |
| 1 | ![Intended slide: UC-11's twelve scenarios in five groups, approved with the rescope on 1 December, with UC-10 superseded](01-intended-uc-11-tracker-life-map/slide.svg) | [Intended: UC-11, your life map from a tracker you own](01-intended-uc-11-tracker-life-map/speaker-notes.md) |
| 2 | ![Actual slide: a grid of the twelve scenarios, five green for seen on hosted release 1 and seven amber for simulated suites only](02-actual-five-scenarios-seen-hosted/slide.svg) | [Actual: five of twelve scenarios seen hosted](02-actual-five-scenarios-seen-hosted/speaker-notes.md) |
| 3 | ![Planned slide: release 1 done, then the screen-fix release, Pablo's hosted checks AC15 to AC18, the merge into main and AC19 at the release after](03-planned-screen-fix-release-and-walk-through/slide.svg) | [Planned: the screen-fix release, then Pablo's hosted checks](03-planned-screen-fix-release-and-walk-through/speaker-notes.md) |

*Each slide is an editable 1280 × 720 SVG, drawn by ASFG-03 with a script on 2 December 2026 and checked in headless Chrome at full size. They are diagrams, not screenshots of the app.*

## Evidence used

- Stage 03: [page 16](../../../16-tracker-sheet-life-map.md) and the folder [README](../../../README.md).
- 00's [sprint review](../../../../00-governance/01-sprint-006-sprint-review.md), 07's [review report](../../../../07-planning/sprint-006-review-report.md) and 04's [criteria](../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).
- 10's [suite evidence](../../../../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md) and 11's release pages [16](../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) and [17](../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md).
