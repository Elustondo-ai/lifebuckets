# Planned: Stage 07 plans no observability work yet

![Slide 3: Stage 07's four Sprint 006 steps on top; Stage 12's seven candidates below, outside the plan.](slide.svg)

What does Stage 07 plan next for observability? Nothing yet, and that is the main point of this slide.

07's current record is the Sprint 006 review report of 2 December. It plans to finish Sprint 006: release the six screen fixes when Pablo approves, have Pablo check AC15 to AC18 on the hosted app, merge into main only after AC15 passes, and count AC19 at the release after. 07's README still lists Sheets sync, candidate 007, waiting on decisions. None of these is about observing the app.

Stage 12 proposed seven candidates on 30 November, and none of them appears in a Stage 07 record. Sprint 006 has changed several. C1's logging fix shipped, and release 1's logs show tracker lines, but nobody has reported the chat duration line it asked for. C2 no longer applies, because colors now go straight to the sheet. C3's live checks overlap AC15's hosted steps. C5 is partly met: in this sprint, 10 reviewed code it did not build.

My proposal, for Pablo and 07 to weigh, is C4 first: a budget alert and a monthly spend figure. 11 asked for the same. It worked if a monthly figure is recorded and an alert threshold exists. It needs Pablo's billing and OpenAI accounts, and it should record totals only. This is a proposal, not a plan.

Until 07 records a decision, the owner, timing and status of any observability work are unknown.

## Fine print

- **07's plan.** [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), prepared by ASFG-07 on 2 December 2026 and uncommitted at the snapshot, and the [07 README](../../../../../07-planning/README.md). Both accept nothing. *Current; draft.*
- **Search.** ASFG-12 searched `docs/asfg/07-planning/` for observability, logging, telemetry, Stage 12 and the candidate IDs. No planning item matched. *Current.*
- **Candidates.** Stage 12's [candidate page](../../../../05-candidate-next-cycle-work.md), against `5737a9b`. *Draft; partly stale.*
- **C1.** [`server/app.py`](../../../../../../../server/app.py), lines 35 to 44, and 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md). **C2.** S006-AC12, "no queued edit after a reload", in 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md). **C3 and C5.** 00's [Sprint 006 review](../../../../../00-governance/01-sprint-006-sprint-review.md).
- **11's request.** [Open questions and handoffs](../../../../../11-operational-reality-devops-and-user-acceptance/09-open-questions-and-handoffs.md): a budget alert and basic Cloud Run signals.
- **Limits.** No decision status, owner or horizon exists for observability work. A proposal here authorizes nothing.
