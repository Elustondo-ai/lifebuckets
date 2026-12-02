# LifeBuckets project status: Review and Release, 2 December 2026

These are ASFG-10's three status slides for Pablo: what has been agreed, what has actually been shown, and what 07 plans next for review and release.

**In one line:** both Sprint 006 reviews match the committed code and release 1 is live, but the screen fixes are not released and no human approval is recorded.

**Scope.** Stage 10 only, as a direct specialist report that 00 Governance relayed from Pablo's request. This is not an assembled 36-slide deck: the Governance mode is blocked on this client, so each specialist writes its own section.

**Snapshot.** 2 December 2026, commit `7a92fb4` on `codex/sprint-006-screen-fixes`. At that point, 07's review report and index and 00's sprint review page and index were uncommitted. The hosted app runs release 1, commit `c272413`.

**Coverage and checks.** One stage of twelve, all three slides present. The packet checker, in single-role mode on the [run envelope](../run.json), answers COMPLETE. The PowerPoint export is blocked because the presentation builder is not installed. These sources are complete without it.

**Status.** Proposed by ASFG-10. It accepts nothing and approves no release, merge or close.

## Slides

### 1 · Intended: Sprint 006's criteria set the release bar

[![The five steps to release, each tagged with what makes it binding: four are Sprint 006 criteria, the independent review is 10's unaccepted proposal, and no exact-state approval is recorded](01-intended-release-bar/slide.svg)](01-intended-release-bar/slide.svg)

The release bar is in force through the sprint's criteria, but 10's review rules are a proposal and no approval of an exact state is recorded. [Speaker notes](01-intended-release-bar/speaker-notes.md)

### 2 · Actual: the reviewed code is the committed code

[![Two rows of review, commit and release: the tracker review's 54 files match release 1, and the screen-fix review's 37 files match commit 7a92fb4, which is not released](02-actual-reviews-and-release/slide.svg)](02-actual-reviews-and-release/slide.svg)

Fingerprints tie both reviews to their commits, every suite passed on Node 24, and release 1 is live. The screen fixes' hosted behavior is still unknown. [Speaker notes](02-actual-reviews-and-release/speaker-notes.md)

### 3 · Planned: release, hosted checks, then the merge

[![07's proposed order with owners: Pablo's decision, the screen-fix release, his hosted checks, then the merge and AC19, with 10's part at the bottom](03-planned-release-checks-merge/slide.svg)](03-planned-release-checks-merge/slide.svg)

07 proposes the release, Pablo's hosted checks and then the merge into `main`. Each step waits for Pablo, and no dates are set. [Speaker notes](03-planned-release-checks-merge/speaker-notes.md)

## How to use these sources

Each numbered folder holds an editable `slide.svg` and its `speaker-notes.md`, which ends with the evidence under "Fine print". Edit these files for revisions. A later export would write into `build/` here.
