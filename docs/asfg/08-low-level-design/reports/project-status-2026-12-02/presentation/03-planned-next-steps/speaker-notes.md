# Planned: release the screen fixes, then Pablo's hosted checks

![A five-step path: release 1 is live; next the screen-fix release, Pablo's hosted checks, the merge into main, and the release after, where AC19 counts.](slide.svg)

## What to say

Planned comes from 07, which owns the integrated plan. 08 keeps no schedule of its own. The current record is 07's [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), dated 2 December 2026. It proposes the path on this slide, and it approves nothing.

Step one is done: release 1 is live. Step two is the screen-fix release, on Pablo's approval, following 11's [release plan](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md). Its dependency is the local release-state file, which is still bound to `c272413`. The release script refuses another commit while that file exists, so 11 proposes renaming it first. That dependency came out of 08's page 27.

Step three is Pablo's hosted checks. He finishes AC15 and checks AC16 to AC18 with two accounts: numbered link steps, his own initial, and the Assistant link only for him, online. Step four, the merge into `main`, waits for AC15, as AC14 says. Step five is the release after, because AC19 can only be seen once the new worker is already in place.

The success criterion is simple. When every step is done, Sprint 006 can close as completed.

There's one open decision, and it's Pablo's: close Sprint 006 now as unfinished, or release first and close after the checks. 07 and 00 both recommend releasing first.

For 08 itself, 07's records assign no new design task. One item is ours: [OD-11](../../../../../07-planning/05-open-decisions.md), the exact tracker mapping and deeper hierarchy. 07 lists it as answered in practice with no recorded decision. Page 25 describes the mapping as built, but no decision record exists yet.

## Fine print

- **07's review report** was uncommitted at the snapshot and is a proposal. Its three decisions (close or release first, the status deck, the merge) are open. Draft.
- **11's page 17** is proposed and unreviewed, and nothing in it has run. Draft.
- **OD-11:** 07's open-decisions page, migrated on 30 November 2026. The owner is 08 Detailed Design, with no date or priority recorded. Stale since the rescope.
- **Owner and sequence:** Pablo approves, 11 runs and records the release, and 10's conditions apply. 07 gives no dates.
- **After Sprint 006:** 07's backlog still lists candidate Sprint 007, Sheets sync, written before the rescope. How it relates to Sprint 006 is not recorded, so it stays unknown.
