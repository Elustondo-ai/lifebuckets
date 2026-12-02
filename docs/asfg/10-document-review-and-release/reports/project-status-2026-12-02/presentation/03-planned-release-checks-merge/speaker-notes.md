# Planned: release, hosted checks, then the merge

What comes next is in 07's Sprint 006 review report, dated today.
It is a proposal. Planning accepts nothing there, gives no dates, and every step waits for Pablo.

First, Pablo decides whether to release the fixes now or close the sprint as unfinished.
00 and Planning both recommend releasing first. The fixes are reviewed, and the rest of Pablo's walk-through needs the hosted app anyway.

If he releases, 11's page 17 has the steps.
Rename release 1's state file so its rollback record survives, then run preflight, provision, backend and hosting.
It worked if the new state names release 1 as its rollback target and the Assistant still answers.
That rename settles the release-state item my review left open.

After the release, Pablo checks AC16 to AC18 with both accounts and finishes AC15.
Only then does the branch merge into `main`, as AC14 says.
AC19, where one reload shows a new release, can only count at the release after this one.

For 10, 07's record has one decision: Pablo and 10 decide whether the walk-through steps done on release 1 count.
My findings L1, N1, L4 and L5 carry forward.
07 schedules no further 10 review before this release. That fits while the release ships the reviewed code; code added after `7a92fb4` would need a fresh look.

## Fine print

- **Plan of record.** 07's [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), prepared by ASFG-07 on 2 December 2026 and uncommitted at the snapshot. Its section "What I need from you" holds Try, Do, Do after it, Decide 1, Decide 2 and Decide 3. Every item is proposed and waits for Pablo.
- **Release steps.** 11's [page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md), proposed by ASFG-11; nobody has reviewed it and nothing in it has run. It is in commit `7a92fb4`, and 10 has not reviewed it.
- **Carry-forward list.** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), Recommendation and limits.
- **Owners.** Pablo decides, approves and checks. 11 runs the steps and records each check. 10 joins one decision. The records name no owner or date for L1, N1, L4 and L5.
- **Dependencies.** The release needs the state-file rename. The merge needs AC15. AC19 needs one more release.
- **Unknown.** When the release happens, whether Pablo accepts this order, and whether commits after `7a92fb4` will need a fresh look.
