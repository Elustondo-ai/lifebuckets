# Planned: finish Sprint 006, then choose the next sprint

![Planned: Pablo's decision, then five steps from the screen-fix release to closing Sprint 006, with what comes after still unselected.](slide.svg)

What Planning proposes next comes from the [review report](../../../../sprint-006-review-report.md) Planning wrote on 2 December. None of it is decided yet.

It starts with a decision for Pablo. He can release the screen fixes and close the sprint after his hosted checks, or close Sprint 006 now as unfinished. 00 and Planning recommend releasing first. The fixes are reviewed, and AC15's remaining steps need the hosted app anyway.

If Pablo chooses to release, there are five steps.
1. **The screen-fix release.** Pablo approves each step, and 11 runs them as set out on its page 17.
2. **Pablo's hosted checks**, with his own Google account and a second one: the rest of AC15, then AC16 to AC18. 11 keeps the record.
3. **The merge into main**, only after AC15 passes, as AC14 requires.
4. **The next release.** AC19, updating without closing tabs, can only be shown at the release after the one that ships it.
5. **Closing Sprint 006 as completed**, by 00 with Pablo, with a closeout receipt.

The release depends on two things from 11. The current release state file must be renamed first. And the old OpenAI key version must stay enabled while release 1 remains the rollback target.

After Sprint 006, no next sprint is selected. Page 23 deferred the History tab with a snapshot when a day closes, background refresh, and removing the frozen Firestore copy and the spike's OAuth client and Picker key. The backlog's candidate 007, Sheets sync, was written before the rescope and needs re-planning.

## Fine print

- **Plan source:** Planning's [review report](../../../../sprint-006-review-report.md), "What I need from you", 2 December 2026, uncommitted at the snapshot. Decision status: proposed, waiting for Pablo.
- **Owners:** Pablo decides and approves each cloud step, and runs the walk-through. ASFG-11 runs the release and keeps the record. 00 runs the close. Planning keeps the plan current.
- **Release steps and conditions:** 11's [page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md): rename the state file with a `c272413` suffix, then `preflight`, `provision`, `backend` and `hosting`, with rollback to `lifebuckets-chat-00003-rx7` and `a8fcfb09f93974bc`. 11's page is a proposal nobody has reviewed.
- **Success criterion:** S006-AC15 to AC19 pass on the hosted app, the merge follows AC15 as S006-AC14 requires, and a closeout records the outcome "completed". Criteria are on 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).
- **Close now instead:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md) lists what would carry forward, including 10's open findings L1, N1, L4 and L5.
- **After Sprint 006:** the deferred items are on [page 23](../../../../23-sprint-006-rescope.md#deferred). Candidate 007 is on the [Product Backlog](../../../../04-product-backlog.md), whose text predates the rescope. No owner has proposed a Sprint 007 definition, so the next sprint stays unknown.
