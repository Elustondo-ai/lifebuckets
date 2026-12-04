# Sprint 006 review report: your life map from your own tracker

Sprint 006 makes your Google tracker spreadsheet the source of your life map. Any signed-in Google user links a tracker they own and sees its Daily tab as the map for the open day. Color changes, the open day and Close day are written back to the sheet by the LifeBuckets server, with no Google permission prompt.
**What you can do now:** on the hosted app, link your tracker, see your Daily tab as the map, and change colors that land in the sheet. A sheet edit shows after a reload.
**Still open:** six screen fixes are built and reviewed but not released. Your hosted walk-through (S006-AC15) is half done, and the merge into `main` waits for it.
**Branch and commit:** [`codex/sprint-006-screen-fixes`](https://github.com/Elustondo-ai/lifebuckets/tree/codex/sprint-006-screen-fixes) at [`7a92fb4`](https://github.com/Elustondo-ai/lifebuckets/commit/7a92fb4ffd7a8857c74de2a46dbebe4c6faed8e1), pushed, with [every change against main](https://github.com/Elustondo-ai/lifebuckets/compare/main...codex/sprint-006-screen-fixes) and no pull request yet. The branch is 9 commits ahead of `main`: the six Sprint 006 commits from `fa6c20e`, plus three earlier documentation commits (`170a0fe`, `0ec542d`, `c64efe1`) that the merge will also carry. The 2 commits on `main` that the branch lacks, `2e7b462` and its revert, cancel out.
**Running app:** [lifebuckets-bd43d.web.app](https://lifebuckets-bd43d.web.app) runs release 1: commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7` and Hosting version `a8fcfb09f93974bc` (11's [page 16](../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md)). Today its page lacks the version tag that fix 5 adds, so the fixes are not live.
**Status.** Prepared by ASFG-07 on 2 December 2026 from 00's sprint review (13 PASS, 6 UNVERIFIED, 0 FAIL; shared in chat, not in the repository), reused without re-running any suite. The sprint is the one in `.asfg/sprint.json` (SHA-256 `ca6158f3`), restarted after the first [closeout](../../../.asfg/sprint-closeouts/0809b0be-4942-4b70-be53-9c70905d789e.json). This page accepts nothing and approves no release, merge or close.

```mermaid
flowchart LR
    r1["Release 1, live<br/>c272413"]:::done --> fix["Six screen fixes,<br/>reviewed: 7a92fb4"]:::done --> r2["Screen-fix release,<br/>on your approval"]:::wait
    r2 --> chk["Your hosted checks,<br/>AC15 to AC18"]:::wait --> main["Merge into main"]:::wait & ac19["AC19, at the<br/>release after"]:::wait
    classDef done fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
```

*Figure: Where Sprint 006 stands. Green is done; amber waits for you. Closing it as completed needs every amber step.*

## The screens, in order

These are 08's [mockups](../08-low-level-design/images/sprint-006-mockups/README.md) of release 1, drawn from the code at `14558e7`, not hosted screenshots. The fixes change screens 1 and 7 (numbered steps, the address once, a Copy button) and every avatar; no mockup of the fixed screens exists.

| 1 · First visit | 2 · Linked map | 3 · Buckets open | 4 · Color picker |
| --- | --- | --- | --- |
| <a href="../08-low-level-design/images/sprint-006-mockups/1-first-visit.png"><img src="../08-low-level-design/images/sprint-006-mockups/1-first-visit.png" width="150" alt="Link your tracker: two unnumbered steps, a link field and a Link button"></a> | <a href="../08-low-level-design/images/sprint-006-mockups/2-linked-map.png"><img src="../08-low-level-design/images/sprint-006-mockups/2-linked-map.png" width="150" alt="Map headed Tuesday, Dec 1, with seven collapsed categories"></a> | <a href="../08-low-level-design/images/sprint-006-mockups/3-bucket-expanded.png"><img src="../08-low-level-design/images/sprint-006-mockups/3-bucket-expanded.png" width="150" alt="Buckets open, showing sub-bucket rows with Current Focus"></a> | <a href="../08-low-level-design/images/sprint-006-mockups/4-color-picker.png"><img src="../08-low-level-design/images/sprint-006-mockups/4-color-picker.png" width="150" alt="Status picker listing the five colors"></a> |
| **5 · Close day** | **6 · Offline** | **7 · Refused link** | |
| <a href="../08-low-level-design/images/sprint-006-mockups/5-close-day-confirm.png"><img src="../08-low-level-design/images/sprint-006-mockups/5-close-day-confirm.png" width="150" alt="Confirmation that Close day erases the Day column"></a> | <a href="../08-low-level-design/images/sprint-006-mockups/6-offline-read-only.png"><img src="../08-low-level-design/images/sprint-006-mockups/6-offline-read-only.png" width="150" alt="Offline, read-only map with its load time"></a> | <a href="../08-low-level-design/images/sprint-006-mockups/7-link-refused.png"><img src="../08-low-level-design/images/sprint-006-mockups/7-link-refused.png" width="150" alt="Link form with a refusal message"></a> | |

## Stories

Suites means 10's runs at `7a92fb4` ([evidence](../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md)): unit 35 of 35, Python 198 of 198, browser 32 passed and 1 skipped. Release 1 means what you or 00 saw hosted. Criteria are 04's [page 14](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).

### Link your own tracker · S006-AC01, AC10, AC16
AC01 and AC10 pass: the suites refuse a sheet you don't own, and on release 1 you linked "01-PME-LifeBuckets-Tracker" and the server added its LifeBuckets tab. AC16, numbered steps with the share address once (08's [fixes 1 and 2](../08-low-level-design/27-sprint-006-screen-fixes.md)), passes its tests but is unreleased.
**Try:** on release 1, the account menu's "Link a different tracker" still shows the old form (screen 1). After the screen-fix release, a second account sees steps 1 and 2 and the address once, also after a refusal.
### Your map from the Daily tab · AC02, AC03, AC04
All pass: in the suites, and on release 1, where you saw the map match Daily and a sheet edit after a reload. Each row shows its circle, square, code, name and Current Focus, with 2 blue to −2 red and a blank cell white.
**Try, now:** open a category and a bucket with sub-buckets; the rows follow the Daily tab in sheet order (screens 2 and 3).
### Colors and the day, written to your sheet · AC05, AC06, AC07
All pass in the suites. On release 1, seven single-cell writes read back and the open day 2026-12-01 was stored. Close day has run only against the simulated tracker.
**Try, now:** the header should still show Tuesday, Dec 1, opened on 1 December, which is AC15's overnight step. Change one color, then check the sheet's File, Version history: only that cell changed.
### Offline, and new releases without closing tabs · AC08, AC19
AC08 passes in the browser suite and 10's probes. AC19, one reload shows a new release with no tab closed, passes its test and probes, but counts only at the release after the one that ships it.
**Try, now:** on a trusted device, turn the network off and reload; the map shows "Offline", its load time and "read-only" (screen 6).
### Your own initial and the Assistant link · AC17, AC18
Both pass their tests and wait for the release: the avatar shows the user's own initial and no email address, and "Assistant ↗" shows only to you, online, on the live map. 10's [screen-fix review](../10-document-review-and-release/sprint-006-screen-fixes-review.md) suggests 04 say "the user's email address" in AC17 (N1).
**Try:** release 1 still shows "P" for everyone and the link to everyone. After the release, you see your initial and the link, and a second account sees its own initial and no link.
### Safety, suites and release · AC09, AC11 to AC15
AC09, AC11, AC12 and AC13 pass: 401 before any Google call, no OAuth or key, one grant limited to the `lifebuckets-links` database, named failures, every suite green ([10's review](../10-document-review-and-release/sprint-006-review.md)). AC14 (release from this branch, merge after AC15) and AC15 (your walk-through) are unverified.

## GitHub board, issues and wiki

**Flag:** there is no Sprint 006 board or issue. The only issue, [issue 1](https://github.com/Elustondo-ai/lifebuckets/issues/1), and the only LifeBuckets Project, [TEST ONLY planner sync](https://github.com/orgs/Elustondo-ai/projects/2), test the planner sync. Syncing needs your Project Plan Sync request. The wiki has no pages yet, so publication is pending.

## What I need from you

**Try, on release 1 now:** open [the app](https://lifebuckets-bd43d.web.app); the header shows Tuesday, Dec 1. Change one color; the sheet's version history shows only that cell changed.
**Do:** approve the screen-fix release step by step, as on 11's [page 17](../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md): rename the release state file with a `c272413` suffix, then `preflight`, `provision`, `backend` and `hosting`. It worked if the new state's rollback targets are `lifebuckets-chat-00003-rx7` and `a8fcfb09f93974bc` and the Assistant still answers. `provision` adds one new OpenAI key version; keep the old one enabled.
**Do, after it:** check AC16 to AC18 with both accounts. Finish AC15: Close day blanks every Day cell and nothing else in version history, the next visit opens the new date with white squares, offline works on a trusted device, and a second account links its own copy and is refused yours. 11 records each step, with no email address. You and 10 decide whether the steps done on release 1 count.
**Decide 1, close or release first:** close Sprint 006 now as unfinished, carrying AC14 to AC19 forward, or release the fixes and close after your hosted checks. 00 and Planning recommend releasing first, because the fixes are reviewed and AC15's remaining steps need the hosted app anyway. Even then, closing as completed waits for AC19 at one more release and the merge.
**Decide 2, the status deck:** the packet checker answered "BLOCKED: named ASFG delegation unavailable on this client", and the PowerPoint builder is not installed. You can run `/asfg-report-project-status` in each specialist chat for its three slide sources, with no PowerPoint export and no assembled deck, or wait for a client with the builder. Planning recommends the per-chat sources if you need the status soon.
**Decide 3, the merge:** confirm that the branch merges into `main` only after AC15 passes, as AC14 says. Planning recommends confirming; an earlier merge would fail AC14 as written.
