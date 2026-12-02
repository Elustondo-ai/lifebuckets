# Intended: the release bar, and what makes it binding

This is the Review and Release view of what has been agreed for LifeBuckets.

The bar a change has to clear before it reaches people is written into Sprint 006 itself.
S006-AC13 says every suite passes, with a simulated Google and no live Google call.
S006-AC14 says the release script accepts only the screen-fixes branch, and refuses any other branch, an uncommitted tree or an unreviewed commit. It also says the branch goes into `main` only after Pablo's hosted check.
S006-AC15 is that check: Pablo's own walk-through on the hosted app.

Those criteria are in the active sprint record, so they are the bar in force today.
One caveat: 04's page that words them says Pablo has not approved the wording, and nobody has reviewed it.

What is not agreed yet is 10's own process.
The pages in 10's folder propose an independent review before every commit, and a separate owner decision for each merge and each release.
00 has asked for that review each time, and it happened, but no human has accepted those pages.

And no exact-state approval is on record.
The review ledger holds 178 entries. All of them record AI changes, and none carries a human approval, because Pablo deferred receipts.
So when a review of mine recommends acceptance, that is a recommendation, not an approval.

## Fine print

- **Criteria in force.** `.asfg/sprint.json`, SPRINT-006, SHA-256 `ca6158f3…6df2`, criteria S006-AC13, AC14 and AC15 of 19, read on 2 December 2026.
- **Their wording.** [04's page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), Status line: it records no approval by Pablo and no review.
- **10's process.** [How review and release work](../../../../01-how-review-and-release-work.md) and the [10 index](../../../../README.md), whose Status line says no human has reviewed or accepted the pages.
- **Approvals.** `.asfg/document-reviews.json`: 177 AI-MODIFIED and 1 AI-REMOVED entries, with `human_approval` empty in every one.
- **Methodology.** The review vocabulary and documentation limits come from the ASFG package under `asfg/`, which is not a LifeBuckets artifact.
- **Unknown.** Whether starting the sprint with these criteria counts as Pablo's approval of them. Only Pablo can say.
