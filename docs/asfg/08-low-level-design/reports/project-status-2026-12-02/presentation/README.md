# LifeBuckets project status: Detailed design, 2 December 2026

These three slides tell Pablo where LifeBuckets' detailed design stands: what is approved, what works and what comes next. ASFG-08 prepared them on 2 December 2026 at 00 Governance's request, as a direct specialist report.

**In short.** No 08 page is approved yet. The tracker design, pages 23 to 26, runs on the hosted app in release 1. The six screen fixes on page 27 are built and pass their tests but aren't released. 07 proposes releasing them next, then Pablo's hosted checks, and assigns 08 no new design task.

| | |
| --- | --- |
| **Scope** | Stage 08 only: pages 01 to 27 and the Sprint 006 mockups, against the sprint's criteria and the evidence of 00, 07, 10 and 11. |
| **Snapshot** | Run `lifebuckets-status-2026-12-02`. Commit `7a92fb4` on `codex/sprint-006-screen-fixes`. Uncommitted then: 07's review report and README, and 00's sprint review and README. |
| **Hosted app** | Release 1: `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`. |
| **Coverage** | One role of twelve, ASFG-08. This is not an assembled deck: 00 can't delegate in Claude, so each specialist makes its own three slides. |
| **Export** | Blocked: the PowerPoint builder (`asfg-presentation/src/build.py`) isn't installed in this checkout. The sources below are complete and checked. |

## Slides

1. **Intended: no 08 design page is approved yet.** Five draft pages guide Sprint 006, and the sprint's 19 criteria are the committed target. [Speaker notes](01-intended-design-baseline/speaker-notes.md).

   ![Four tiers from approved to history: no approved 08 page, the sprint's criteria, pages 23 to 27 as drafts, and older pages as history.](01-intended-design-baseline/slide.svg)

2. **Actual: the tracker design runs hosted; the screen fixes are not released.** 13 criteria pass and 6 are unverified, and pages 05 and 07 are stale. [Speaker notes](02-actual-design-evidence/speaker-notes.md).

   ![An evidence grid of specified, built, suites pass, hosted and Pablo checked, for the tracker specs, the screen fixes and the first-screen pages.](02-actual-design-evidence/slide.svg)

3. **Planned: release the screen fixes, then Pablo's hosted checks.** Pablo's decision to close now or release first is open, and OD-11 is 08's to record. [Speaker notes](03-planned-next-steps/speaker-notes.md).

   ![A five-step path from release 1 to the release after, where AC19 counts.](03-planned-next-steps/slide.svg)

## Fine print

- Every slide is an editable SVG and opens without a build folder. Each speaker-notes page ends with its evidence and limits.
- The run envelope and the packet checker's result are in the run folder, outside this presentation: [run.json](../run.json) and [checker-result.json](../checker-result.json).
- This report approves nothing and requests no release, merge or sprint transition. Unknown status stays unknown.
