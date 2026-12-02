# Actual: release 1 is live, AC15 is partly done, the screen fixes are not released

Here is what we can actually show about the running app.

Release 1 went out on 2 December, from commit `c272413`. Cloud Run revision `lifebuckets-chat-00003-rx7` serves all traffic, and Hosting serves version `a8fcfb09f93974bc`. Each step ran with Pablo's approval. These facts come from 00, which also read back the project's permissions: one grant, limited to the links database, and no keys. Operations did not inspect anything live itself, so treat this as 00's record, not 11's observation.

On release 1, Pablo did the first part of his walk-through. He linked his tracker, the server added its LifeBuckets tab with the open day of 1 December, and the map matched the Daily tab. Color changes wrote single cells, seven of them read back, and an edit in the sheet showed after a reload.

The rest of AC15 is still open: checking version history, leaving the day open overnight and pressing Close day, the offline view, and the second account. There is also no monitoring, usage or cost signal recorded for production. Those are unknown, not failed.

Finally, the six screen fixes in `7a92fb4` are built and reviewed but not released, so AC16 to AC19 have no hosted evidence yet.

## Fine print

- **Release 1 identities and approvals:** 00's report of 2 December 2026, recorded on 11's [page 16](../../../../16-sprint-006-tracker-release.md#release-1-2-december-2026). The rollback targets are `lifebuckets-chat-00002-t8b` and Hosting `d369e00b6623fead`.
- **Grant readback and anonymous 401:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), rows AC09 to AC12 (uncommitted at the snapshot).
- **AC15 progress, step by step:** [page 16's AC15 record](../../../../16-sprint-006-tracker-release.md#ac15-hosted-check-record). Step 2's writes are done; its version-history check is not.
- **Not yet recorded:** the per-step record AC15 asks for (commit, revision, release, date, device, browser and a screenshot) has not been filed. Pablo and 10 have still to decide whether steps done on release 1 count once the screen fixes ship.
- **No monitoring:** 11's [handoffs](../../../../09-open-questions-and-handoffs.md) to 12 Observability; nothing has changed since.
- **Screen fixes not live:** 00's sprint review and 07's [review report](../../../../../07-planning/sprint-006-review-report.md): the hosted page lacks fix 5's version tag.
- **Limits:** 11 ran no cloud command and inspected nothing live. The suites (AC13) belong to 09 and 10 and are not counted here.
