# Intended: no approved observability target exists yet

![Slide 1: the approved baseline is unknown; two proposals and two Sprint 006 criteria sit below it.](slide.svg)

This slide answers one question: what has been approved about observing LifeBuckets? The short answer is nothing yet.

Nobody has approved a Stage 12 page, and nobody has approved the Purpose. The review log holds 178 entries, all written by AI tools, and none carries a human approval. Purpose is still a draft, with the Assistant question open. So the approved baseline for what LifeBuckets should observe is unknown.

What exists are proposals. Stage 12's six pages, written on 30 November, describe the signals and suggest candidates C1 to C7. In September, an architecture note asked to "monitor latency, failures and spending together" before running more than one server instance. Both are proposals, and neither has been reviewed.

The closest thing to a commitment comes from the sprint Pablo started. Two of Sprint 006's criteria are about signals. AC12 says the page names each failure and never retries a failed write on its own. AC11 says no Google token appears in any log. They bind this sprint's work, but they don't set a monitoring target.

To settle this, Pablo would approve a target, even a small one. For example, and only as an example: know the monthly spend, and see server errors after each release.

## Fine print

- **Approvals.** `.asfg/document-reviews.json` at the snapshot: 178 events, all `AI-MODIFIED` or `AI-REMOVED`, with `human_approval` empty in every one. *Current.*
- **Purpose.** [02 Purpose README](../../../../../02-purpose/README.md), status line: draft, "Not reviewed or accepted." *Current; draft.*
- **Stage 12 pages.** [README](../../../../README.md) and [observability today](../../../../01-observability-today.md#intended), proposed by ASFG-12 on 30 November 2026 against commit `5737a9b`. *Draft, partly stale; see slide 2.*
- **Monitoring aim.** `docs/05-high-level-architecture/cloud-run-scaling.md`, line 41, at commit `5737a9b` (read with `git show 5737a9b:<path>`). Marked proposed. *Old proposal.*
- **Sprint criteria.** `.asfg/sprint.json`, SPRINT-006, status active, and 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), S006-AC11 and S006-AC12. *Current.*
- **Limits.** ASFG-12 checked the receipt log, the Purpose status and the sprint record. A decision Pablo made outside these records would not show here.
