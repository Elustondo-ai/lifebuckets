# Planned: finishing AC15 settles U5 and U6

What does Planning propose next? 07's review report of 2 December, which was not yet committed at the snapshot, gives Pablo one sequence.

First comes Decide 1: close Sprint 006 now as unfinished and carry AC14 to AC19 forward, or release the screen fixes and close after his hosted checks. 00 and Planning recommend releasing first, because AC15's remaining steps need the hosted app anyway.
Then the screen-fix release, step by step as 11's page 17 lays it out, with Pablo approving each step.
Then his checks: AC16 to AC18 with both accounts, and the rest of AC15. That means version history, leaving the day open overnight and closing it, offline on a trusted device, and the second account.

That second-account step is where the proof finishes. A second Google account links its own copy of the tracker and sees only that copy. Then it tries to link Pablo's tracker and is refused, and none of his values appear. That settles U5's refusal and U6's isolation on the hosted app. Pablo owns the step, and 11 records it.

No experiment is planned. Nothing in 07's plan covers three things 06 cares about: measuring U3's speed, 06's result page, and cleaning up after the Drive spike. That cleanup means the OAuth client, the Picker key and the Picker API, if they were created; 00's review lists it to carry forward.
Those stay unknown until 07 picks them up. And a plan does not authorize anything: every cloud step still needs Pablo.

## Fine print

- **Plan:** 07's [review report](../../../../../07-planning/sprint-006-review-report.md), "Do", "Do, after it" and "Decide 1", dated 2 December 2026 and uncommitted at the snapshot (draft). Decision status: recommended, waiting on Pablo.
- **Release steps:** 11's [page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md).
- **Success criterion:** AC15 in [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json): "A second Google account links its own copy of the tracker and sees only that copy, then tries to link the tracker Pablo linked and is refused."
- **Carry-forward:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), "Recommendation and limits", lists the spike cleanup.
- **06's result page:** promised in [page 11](../../../../11-sprint-006-rescope-proof.md), "Evidence, authority and handoffs"; 06's own proposal, with no 07 work item.
- Snapshot `7a92fb4`, 2 December 2026. Slide: [slide.svg](slide.svg).
