# Actual: what demonstrably works on 2 December

![Actual: 19 criteria with 13 passed and 6 unverified, beside what was seen on the hosted app and what was not.](slide.svg)

This slide separates what has been seen working from what only the tests show.

On the hosted app, release 1 is live, from commit `c272413`. On it, Pablo linked his tracker, saw the map match his Daily tab, changed colors in the app and saw them in the sheet, and saw a sheet edit in the app after a reload. The server's logs show the link, the reads, the open day and the color writes, with Google answering each one. A request with no sign-in is refused with 401.

The current code is commit `7a92fb4`, which adds six screen fixes. ASFG-10 ran every suite on it, on Node 24, and all of them pass. One browser test was skipped, because it needs the hosted app.

So 00's sprint review counts 13 criteria passed, 6 unverified and none failed. The unverified six need the screen-fix release, Pablo's own walk-through and the merge, and AC19 needs one more release after that.

Two things in Planning's own area are behind. The Planning index, the sprint history and the backlog still describe Sprint 006 as proposed and not started. And GitHub has no Sprint 006 board or issues: the only issue and the only LifeBuckets Project are tests of the planner sync.

## Fine print

- **Criteria results:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), 2 December 2026, uncommitted at the snapshot. Planning reused it and re-ran nothing.
- **Suites:** 10's [screen-fix evidence](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md) at the 37 changed files of `7a92fb4`: typecheck and build pass, unit 35 of 35, Python 198 of 198, production configuration 3 of 3, rules 4 of 4, browser 32 passed and 1 skipped (`e2e/chatkit/hosted.spec.ts`). The reviewer is an AI agent that did not build the change.
- **Release 1:** 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md): Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting version `a8fcfb09f93974bc`, released 2 December 2026. Pablo's observations come from his reports in 00's chat; the log lines and a gcloud readback come from 00. Planning inspected none of them.
- **Planning's own checks, 2 December:** the hosted page lacks the version tag that screen fix 5 adds, so the fixes are not live, and an anonymous `GET /api/tracker` answers 401. Read-only GitHub queries found one issue and one LifeBuckets Project, both marked TEST ONLY, and no wiki pages.
- **Limitation:** hosted evidence is from release 1, not from `7a92fb4`. Only Pablo's own walk-through counts for AC15; agent runs never do.
- **Stale Planning records:** [README](../../../../README.md), [sprint history](../../../../01-sprint-history.md) and [Product Backlog](../../../../04-product-backlog.md). Updating them is Planning's follow-up, outside this report.
- **Story-by-story view:** Planning's [review report](../../../../sprint-006-review-report.md).
