# Planned: 07 proposes the screen-fix release next; Pablo has not decided yet

07's latest planning record, its Sprint 006 review report of 2 December, puts the screen-fix release next. It is a proposal waiting for Pablo, not a decision.

The release follows Operations' page 17. First, Pablo renames the release state file, adding a `c272413` suffix, so the script starts with a fresh state. Then he approves the four steps one at a time: preflight, provision, backend and hosting. The success check is simple: the new state must name `lifebuckets-chat-00003-rx7` and `a8fcfb09f93974bc` as its rollback targets, and the Assistant must still answer. Provision adds one new OpenAI key version, and the old one stays enabled while release 1 is a rollback target.

After that, Pablo checks AC16 to AC18 with both accounts and finishes AC15's remaining steps, and Operations records each one. The branch merges into `main` only once AC15 passes. AC19 can only count at the release after this one.

Two decisions are still Pablo's. Decide 1: release first and close afterwards, which 07 and 00 recommend, or close now as unfinished. Decide 3: confirm that the merge waits for AC15.

One gap: Operations proposed a read-only inspection of production, and 07 has no work item for it yet. 07's gap list also names three older checks for Pablo with Operations, with no date or order.

## Fine print

- **The plan:** 07's [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), "What I need from you" (Do, Do after it, Decide 1 and Decide 3). It was uncommitted at the snapshot and accepts nothing.
- **Release steps and conditions:** 11's [page 17](../../../../17-sprint-006-screen-fix-release.md), proposed and not reviewed.
- **Owner and authority:** Pablo approves each cloud step and the merge (S006-AC14 in [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json)). 11 records the evidence. 10's [conditions](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md) also apply: commit exactly the reviewed files and release that commit.
- **Dependencies:** the screen-fix release comes before the AC16 to AC18 checks; AC15 passing comes before the merge; AC19 needs one more release.
- **Older gaps:** 07's [delivery gaps](../../../../../07-planning/02-delivery-gaps.md): owner sign-in and offline check (Sprints 001 and 002), the hosted microphone check (Sprint 005), and the missing release history (Sprints 003 to 005). None has a date, order or decision.
- **Inspection:** 11's [handoffs](../../../../09-open-questions-and-handoffs.md) asked 07 for the item. No 07 record mentions it as of the snapshot.
- **Not planned here:** the spike cleanup (OAuth client, Picker key, Picker API) is listed only as carry-forward in 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md).
