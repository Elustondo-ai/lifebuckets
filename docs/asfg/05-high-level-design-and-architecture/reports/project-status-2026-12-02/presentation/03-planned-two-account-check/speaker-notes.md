# Planned: the two-account check, after the screen-fix release

What comes next is in Planning's Sprint 006 review report. Planning and 00 recommend releasing the six screen fixes before closing the sprint, because they're reviewed and the remaining checks need the hosted app anyway. That's Pablo's decision. If he approves, 11 runs the release, with a rollback to release 1 ready.

For architecture, the important step comes after the release. In Pablo's walk-through, a second account links its own copy of the tracker and tries to link Pablo's. Page 17 says that must be refused, with none of Pablo's values shown. That's the hosted proof of the design's main safety promise, and Planning has the merge into main wait for it.

No new architecture work is planned. Two things are unscheduled. The Drive spike left an OAuth client, a Picker key and the Picker API behind, and they'd be carried forward if the sprint closed now. And page 17's revisit triggers, such as the Assistant getting tools or users nearing the shared Sheets quota, have no plan item, which is fine until one of them happens.

## Fine print

- Planning record: 07's [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), 2 December 2026, a draft that was uncommitted at the snapshot. Its "What I need from you": Decide 1, close or release first, recommending release first; Decide 3, merge into `main` only after AC15. Status: both pending Pablo's decision.
- Owners: Pablo approves and walks through; 11 runs the release ([page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md)) and records each step; 10 and Pablo decide whether steps done on release 1 count.
- Success criteria: the release's rollback targets are `lifebuckets-chat-00003-rx7` and `a8fcfb09f93974bc`, and the Assistant still answers; then AC15 to AC18 pass hosted; AC19 counts at the release after.
- Carry-forward if closed now, from 00's review: AC15's remaining steps, the release and AC16 to AC18, AC19, the merge, 10's findings, the spike cleanup, the taxonomy path.
- The revisit triggers are page 17's own; 07 records no item for them.
