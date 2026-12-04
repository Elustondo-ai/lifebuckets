# Actual: release 1 shows the map from the User's own tracker

Slide: [slide.svg](slide.svg). Kind: `status`.

This slide asks what demonstrably works, measured against the purpose. Purpose tested nothing itself. It reads 00's Sprint 006 review and 07's review report, both from 2 December.

Two things were seen on the hosted app, release 1. Pablo's own tracker was linked, the server added its LifeBuckets tab, and the map matched the Daily tab. Seven single-cell color writes were read back from the sheet. Those are exactly the two things page 07 allowed: the tracker as the map's source, and explicit color edits written back.

The rest is only partly seen. The open day of 1 December was stored, but nobody has checked it overnight yet. Close day has run only against a simulated tracker. Offline, read-only passes the browser suite and probes, but not on the hosted app. An anonymous request is refused, but no second account has tried to reach someone else's sheet. All of these are steps in Pablo's walk-through, AC15, which is half done.

The purpose's real test has no evidence at all: whether reviewing actually gets better for the User, and whether they keep coming back to it. Overall the sprint stands at 13 PASS and 6 UNVERIFIED, with none failing. The six screen fixes are built and reviewed but not released.

## Fine print

- **Evidence, draft.** 00's [Sprint 006 review](../../../../../00-governance/01-sprint-006-sprint-review.md) (`2ee2ce1a3a3a`), rows AC01 to AC15, and 07's [review report](../../../../../07-planning/sprint-006-review-report.md) (`d17dee8dd1ec`), stories. Both were uncommitted at the snapshot.
- **Environment.** Release 1: commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`. Hosted evidence is from release 1, not from `7a92fb4`.
- **Tests.** 10 ran the suites at `7a92fb4`: unit 35 of 35, Python 198 of 198, browser 32 passed and 1 skipped. 00 did not re-run them, and Purpose ran nothing.
- **Limits.** The records don't say whether the hosted map was viewed on a phone, and 08's mockups are drawings, not screenshots. Neither review record has evidence for acceptance questions 5 or 6.
- **Sprint state.** `.asfg/sprint.json` (`ca6158f39c34`): SPRINT-006 active.
