# LifeBuckets project status, Stage 09 Build and Test: 2 December 2026

**Status.** Every suite passes at `7a92fb4`, and the committed files match the 37 that 10 reviewed. The hosted app still runs release 1 (`c272413`), so nobody has seen the six screen fixes hosted. 07 proposes releasing them next, on Pablo's approval. No new 09 build task is selected.

**Scope.** A direct specialist report by ASFG-09, as Pablo's request relayed by 00 Governance. It covers Stage 09 only, in three slides: Intended, Actual and Planned. It accepts nothing and approves no release, merge or close.
**Snapshot.** Run `lifebuckets-status-2026-12-02`, as of 2 December 2026, commit `7a92fb4` on `codex/sprint-006-screen-fixes`. Uncommitted at that point: 07's Sprint 006 review report and README, and 00's sprint review page and README.
**Coverage.** 1 of 12 stages. There is no assembled deck: in Claude, the Governance checker answered "BLOCKED: named ASFG delegation unavailable on this client", so each stage reports on its own.
**Checks.** The packet checker returned `COMPLETE`, exit 0, three slides in order (`../run.json`). Every slide was rendered in Chromium at 1280 × 720, with no text past the margins.
**Export: BLOCKED.** The asfg-presentation builder (`build.py`) isn't installed in this checkout or in the primary one, so there is no PowerPoint. These sources are the complete hand-off.

## Slides

### 1 · Intended: what 09 builds to

[![09 builds to the active Sprint 006 contract; its criteria and specs have no recorded approval.](01-intended-what-09-builds-to/slide.svg)](01-intended-what-09-builds-to/speaker-notes.md)

*The sprint state binds 09's writes. 04's criteria and 08's specs are drafts, and the ledger has no human approval.* [Speaker notes](01-intended-what-09-builds-to/speaker-notes.md)

### 2 · Actual: what the suites show

[![All suites pass at 7a92fb4; the hosted app still runs release 1.](02-actual-what-the-suites-show/slide.svg)](02-actual-what-the-suites-show/speaker-notes.md)

*Release 1 runs hosted. The screen fixes are tested, reviewed and committed, but not yet released.* [Speaker notes](02-actual-what-the-suites-show/speaker-notes.md)

### 3 · Planned: what comes next

[![Next, release the screen fixes on Pablo's approval; no new 09 task is selected.](03-planned-what-comes-next/slide.svg)](03-planned-what-comes-next/speaker-notes.md)

*07's draft sequence to finish Sprint 006, and four carry-forwards for 09 that have no sprint yet.* [Speaker notes](03-planned-what-comes-next/speaker-notes.md)

## Evidence strength

Specs and criteria are drafts. The suite results are observed, run by 09 and re-run by 10, an AI reviewer that did not build the change. Hosted claims come from 00's and 11's records of release 1, not from 09. Planned comes from 07's report, which was uncommitted at the snapshot. Each slide's fine print gives paths and dates.
