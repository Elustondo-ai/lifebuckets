# LifeBuckets project status: 11 Operations and User Acceptance

**Status.** Release 1 of Sprint 006 has been live since 2 December 2026, and Pablo's hosted walk-through (S006-AC15) is partly done. The six screen fixes are reviewed but not released. 07 proposes releasing them next, and that waits for Pablo's go-ahead. 11's own release pages are proposals that nobody has reviewed.

**Scope.** Stage 11 only. This is a direct specialist report for run `lifebuckets-status-2026-12-02`, which 00 Governance relayed as Pablo's request. It has three slides: Intended, Actual and Planned. It approves nothing and runs nothing.
**Snapshot.** 2 December 2026. Commit `7a92fb4ffd7a8857c74de2a46dbebe4c6faed8e1` on `codex/sprint-006-screen-fixes`; four files were uncommitted (07's review report and README, 00's sprint review and README). The hosted app is release 1: commit `c272413`, Cloud Run `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`, as 00 reports it.
**Coverage.** All three slides are present, and the packet checker returned COMPLETE in single-role mode. 11 inspected nothing live; cloud facts come from 00's report and read-only checks.
**Export.** The PowerPoint export is BLOCKED because the provider presentation builder (`asfg-presentation/src/build.py`) is not installed in this checkout. Only the export is blocked: these sources are complete and checked.

## Slides

### 1 · Intended: Pablo set the release target on 2 December; 11's release pages are still proposals

[![Intended: AC14 and AC15 decided by Pablo in the sprint record, with 11's pages 16 and 17 shown apart as unreviewed proposals](01-intended-release-target/slide.svg)](01-intended-release-target/slide.svg)

[Speaker notes](01-intended-release-target/speaker-notes.md)

### 2 · Actual: release 1 is live and AC15 is partly done; the screen fixes are not released

[![Actual: AC15's six steps, with step 1 done, step 2's writes done and four steps to do, plus release 1's identities and the unreleased 7a92fb4](02-actual-release-1-live/slide.svg)](02-actual-release-1-live/slide.svg)

[Speaker notes](02-actual-release-1-live/speaker-notes.md)

### 3 · Planned: 07 proposes the screen-fix release next; Pablo's go-ahead is still pending

[![Planned: five proposed steps from renaming the state file to AC19 at the following release, and the inspection that has no 07 item yet](03-planned-screen-fix-release/slide.svg)](03-planned-screen-fix-release/slide.svg)

[Speaker notes](03-planned-screen-fix-release/speaker-notes.md)

## Sources

11's [page 16](../../../16-sprint-006-tracker-release.md) and [page 17](../../../17-sprint-006-screen-fix-release.md), 00's [sprint review](../../../../00-governance/01-sprint-006-sprint-review.md), 07's [review report](../../../../07-planning/sprint-006-review-report.md), and the sprint record [`.asfg/sprint.json`](../../../../../../.asfg/sprint.json). The checker's run envelope is [`run.json`](../run.json), kept outside this folder.
