# Actual: what the suites show

![Evidence ladder for release 1 and the screen fixes, above the seven suite results at 7a92fb4.](slide.svg)

This slide is about what demonstrably works, and how far each piece of work has got.

On 2 December, 09 ran every suite on Node 24 against the six screen fixes, and 10 then re-ran them on its own. Typecheck and build pass. Unit tests pass 35 of 35, the Python server 198 of 198, the Firestore rules 4 of 4, and the production configuration 3 of 3. The browser suite passes 32, with one test skipped because it needs the hosted app.

Those files became commit 7a92fb4. For this report, 09 compared the commit with the hashes 10 recorded during its review: all 37 files match. So the commit is exactly what was tested and reviewed.

Hosted is a different story. The app runs release 1, commit c272413. On it, Pablo linked the tracker, the server created its LifeBuckets tab, and the map matched the Daily tab. That comes from 00's review, not from 09.

What we can't say yet: whether the screen fixes work on the hosted app. They aren't released, so nobody has seen them there. AC19, one reload for a new release, only counts at the release after the one that ships it. One more gap: 09's own folder still describes the 30 November baseline. The repository record of these runs is 10's evidence page.

## Fine print

- **09's runs:** 2 December 2026, the uncommitted worktree over `212aefa` on `codex/sprint-006-screen-fixes`, Node 24.23.0, OpenJDK 21 for the Firebase emulators. Recorded in 09's session notes, outside the repository.
- **10's runs:** [screen-fix review evidence](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md), suite table. The skipped test is `e2e/chatkit/hosted.spec.ts`, which runs only when `CHATKIT_HOSTED_CHECK=1` is set. Verdict ACCEPT WITH CONDITIONS in 10's [review](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md). 10 is an AI reviewer that did not build the change.
- **Hash check:** 10's [reviewed-files list](../../../../../10-document-review-and-release/evidence/sprint-006-screen-fixes-reviewed-files-sha256.txt) against `git show 7a92fb4:<path>`, 37 of 37 identical. 09 ran this read-only on 2 December 2026.
- **Release 1:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md) (uncommitted at the snapshot): AC01 to AC13 PASS, AC14 to AC19 UNVERIFIED, none FAIL. 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) records revision `lifebuckets-chat-00003-rx7` and Hosting `a8fcfb09f93974bc`. Release 1 was checked by 10's earlier [review](../../../../../10-document-review-and-release/sprint-006-review.md).
- **Limits:** the tests simulate Google and the clock; 09 made no live Google call. Hosted evidence predates the fixes. AC15, Pablo's walk-through, is half done.
- **Stale:** 09's [README](../../../../README.md) baseline is `5737a9b`, 30 November 2026; 09's folder has no Sprint 006 page.
