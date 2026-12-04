# Intended: the proof rides on the sprint's hosted check

What has been approved for the proof of concept? Nothing in 06's own folder. The only accepted baseline 06 can point to is the sprint itself.

The active Sprint 006 record holds 19 criteria, and four of them carry what 06 wanted proven.
AC01 stores a tracker link only when the user's verified Google email is among the file's Drive owners.
AC10 refuses a tracker that someone else owns, even when it is shared with the server.
AC11 says production calls Sheets and Drive only as the Cloud Run runtime identity, with links in a separate Firestore database behind one narrow grant.
AC15 is Pablo's walk-through on the hosted app, and it includes a second Google account.

06's own decision is page 11. There is no separate spike, because the hosted walk-through is the proof, as Pablo asked. The page names six checks, U1 to U6, and the results that send the design back to 05 Architecture.
That page is a draft. No person has reviewed it, and the review log records no human approval for any 06 page.

One check has no place in the criteria. U3 asks whether Google's quotas and speed are acceptable. Page 11 proposed 3 seconds for a warm load or a write, and 10 seconds after the server has been idle. No criterion carries those numbers, so speed is not part of acceptance.

The Drive spike planned for the first version of Sprint 006 never ran, and page 11 supersedes it.

## Fine print

- **Accepted baseline:** [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json), SPRINT-006, status active, 60 scope paths, 19 criteria; AC01, AC10, AC11 and AC15 read at the snapshot. 06 did not see the start decision itself; 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md) reports the restart at `212aefa`.
- **Mapping on the slide:** U1 to AC01, AC05–AC07 and AC15; U2 to AC11; U4 to AC01, AC03, AC04 and AC15; U5 to AC01, AC10 and AC15; U6 to AC10 and AC11. The mapping is 06's reading of the criteria text, not a recorded decision.
- **Draft:** [page 11](../../../../11-sprint-006-rescope-proof.md), "Residual uncertainties" and "Stop at once if", committed in `fa6c20e`; status line "no person has reviewed it".
- **Approvals:** `.asfg/document-reviews.json` has one 06 event, AI-MODIFIED, and no human approval anywhere in the file.
- **Superseded:** pages [07](../../../../07-sprint-006-poc-decision.md) to [10](../../../../10-sprint-006-spike-run-guide.md) carry a "Superseded on 30 November 2026" line.
- Snapshot `7a92fb4` on `codex/sprint-006-screen-fixes`, 2 December 2026. Slide: [slide.svg](slide.svg).
