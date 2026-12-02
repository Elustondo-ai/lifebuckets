# Actual: the tracker design runs hosted; the screen fixes are not released

![An evidence grid: tracker specs are built, tested and hosted with Pablo's check half done; screen fixes are built and tested but not hosted; older first-screen pages are stale or not re-checked.](slide.svg)

## What to say

This slide shows what we can demonstrate about 08's design, one row per group of pages, from "specified" to "Pablo checked". A design page proves only that a design exists. Each step after that needs its own evidence.

The tracker specs, pages 23 to 26, have come furthest. Release 1 runs them on the hosted app: commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, recorded in 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md). There, Pablo linked his tracker, the LifeBuckets tab was created, and the map matched the Daily tab. Seven single-cell writes read back, and a call without sign-in was refused with 401. That's 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md). Pablo's own walk-through, AC15, is only half done, so the last circle is yellow.

The screen fixes on page 27 are built at `7a92fb4`. 10's [review](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md) found all six match the page and recommends ACCEPT WITH CONDITIONS. On Node 24 its runs show unit 35 of 35, Python 198 of 198 and browser 32 passed with 1 skipped ([evidence](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md)). But none of it is released, so the hosted app still shows "P" for everyone and the Assistant link to everyone.

The last row is a gap I want to name. Pages 01 to 10 describe the code at `5737a9b`. Two of them no longer match the running map:

- [Page 05](../../../../05-data-contract.md) says the map is stored in Firestore. AC02 now says Firestore isn't used for the map.
- [Page 07](../../../../07-local-color-editing.md) says color changes stay in the browser. They now go to the tracker.

The other pages weren't re-checked.

Overall: 13 criteria pass and 6 are unverified, AC14 to AC19. None fails.

## Fine print

- **Hosted evidence** is release 1 only, observed by Pablo and by 00's read-only checks. Nothing hosted comes from `7a92fb4`. Current.
- **Suites:** 10's runs of the uncommitted tree over `212aefa`, which matches `7a92fb4` file for file. 10 is an AI reviewer that didn't build the change; Pablo decides whether that counts as independent. 08 and 00 re-ran no suite.
- **AC19** counts only at the release after the one that ships it, because that release still loads through the old worker.
- **Mockups** of release 1 exist, drawn from code at `14558e7` ([mockups](../../../../images/sprint-006-mockups/README.md)). None shows the fixed screens.
- **Stale pages:** 05 and 07 by inspection of their opening lines against AC02 and AC05. The 08 README still says every page describes `5737a9b`.
- **00's review** was uncommitted at the snapshot. Draft.
