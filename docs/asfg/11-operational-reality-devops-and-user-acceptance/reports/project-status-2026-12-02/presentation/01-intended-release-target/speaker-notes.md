# Intended: Pablo set the release target; 11's release pages are proposals

For Operations, the approved target is what Pablo put into the sprint record when he restarted Sprint 006 on 2 December. Two of its nineteen criteria are about operations.

AC14 says the release script runs only from the screen-fix branch, and that branch merges into `main` only after the hosted check passes. AC15 is that hosted check: Pablo's own walk-through on the hosted app, with each step recorded by commit, Cloud Run revision, Hosting release, date, device and browser, and no email address or token. AC11 adds the safety limit: the runtime identity is the only Google identity, and its one grant reaches only the links database.

What Operations wrote is a different thing. Page 16 records release 1 and lays out the steps and rollback. Page 17 plans the screen-fix release, starting with renaming the release state file. Both are proposals. Nobody has reviewed them, and no review receipt exists, because Pablo deferred receipts. So the slide shows them in amber, apart from what Pablo decided.

In short: the target is settled, and the plan for reaching it is written down but not yet accepted.

## Fine print

- **Approved target:** [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json), SPRINT-006, criteria S006-AC11, AC14 and AC15, read at `7a92fb4` through `asfg/scripts/cli.py status --json`.
- **Pablo's decision of 2 December 2026:** the `human_decision` field of the [first closeout](../../../../../../../.asfg/sprint-closeouts/0809b0be-4942-4b70-be53-9c70905d789e.json), which led to the restart at `212aefa`. 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md) confirms the restart; that page was uncommitted at the snapshot.
- **Proposals, not approved:** 11's [page 16](../../../../16-sprint-006-tracker-release.md) and [page 17](../../../../17-sprint-006-screen-fix-release.md), and the [folder index](../../../../README.md), which says no human has reviewed or accepted these pages.
- **No receipts:** `.asfg/document-reviews.json` holds only methodology installation receipts and none for `docs/asfg/11-operational-reality-devops-and-user-acceptance/`.
- **Not approval:** 10's [screen-fix review](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md) recommends ACCEPT WITH CONDITIONS, which is a recommendation.
- **Status line:** `cli.py status` records release status "none" and stage 11 readiness "MISSING", so the CLI does not yet see the folder's pages as stage evidence.
