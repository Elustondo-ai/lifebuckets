# Planned: release the screen fixes, then Pablo's checks

This is what Stage 07 proposes next, from its review report of 2 December. None of it is approved yet.

First comes the screen-fix release. 07 and 00 recommend releasing before closing the sprint, because the fixes are reviewed and AC15's remaining steps need the hosted app anyway. Pablo approves the release step by step, following 11's page 17, and release 1 stays available as the rollback target.

Then come Pablo's hosted checks. With two accounts, Pablo checks AC16 to AC18: numbered steps with the address once, each user's own initial, and the Assistant link only for the owner. Pablo also finishes AC15: version history, Close day, the next visit, offline on a trusted device, and a second account that links its own copy and is refused Pablo's. 11 records each step, with no email address.

The merge into main comes only after AC15 passes, as AC14 says, and 07 asks Pablo to confirm that. AC19 needs one more release after the screen-fix release: one reload must show it while other tabs stay open. So even when everything else passes, closing the sprint as completed waits for that release and the merge.

One item belongs to 04. 10's note N1 points out that AC17's "No email address appears" would also forbid the share address that AC16 requires, which is the service account's address. The tests check only the users' addresses, so the fix is wording: AC17 should forbid the user's email address. Stored criteria change only by Pablo's decision, so this waits for one.

## Fine print

- **Plan (draft: uncommitted at the snapshot):** 07's [review report](../../../../../07-planning/sprint-006-review-report.md), its figure and "What I need from you" (Do, Decide 1, Decide 3), 2 December 2026. ASFG-07 owns the plan; Pablo decides; 11 runs the release steps and keeps the records.
- **Release procedure:** 11's [page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md).
- **Success criteria:** S006-AC14 to AC19 on 04's [page 14](../../../../14-sprint-006-tracker-criteria.md). Closing as completed needs every one; see 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), "Recommendation and limits".
- **Dependencies:** release, then checks, then merge; AC19 also needs one more release.
- **N1 (current):** 10's [screen-fix review](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md), finding N1, cited by 07. It is not a planned item and has no decision.
- **Status:** every step is proposed. No approval is recorded for the release, the merge or the close.
