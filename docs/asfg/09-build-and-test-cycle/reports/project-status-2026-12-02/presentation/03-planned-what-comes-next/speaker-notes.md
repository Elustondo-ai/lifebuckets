# Planned: what comes next

![07's five-step sequence to finish Sprint 006, above four unscheduled carry-forwards for 09.](slide.svg)

This slide covers what Planning proposes next, and where 09 fits in.

07's review report of 2 December proposes releasing the screen fixes before closing the sprint. 11 has the release plan on its page 17. It runs step by step, with Pablo approving each step. After the release, Pablo checks AC16 to AC18 with both accounts and finishes the AC15 walk-through.

Closing the sprint as completed needs two more things. AC19 only counts at the release after that one. The merge into main waits until AC15 passes, which is what AC14 says. Two of Pablo's decisions are still open: close now as unfinished or release first, and confirming the merge rule. 00 and 07 both recommend releasing first.

For 09 itself, no new build task is selected. Four carry-forwards touch code 09 would build. L1 is a test 10 suggested, where an old tab needs a file the new release dropped. L4 is a stale sheet record after an ownership transfer. L5 is rows past row 1000, which 08 has to decide. The last is the taxonomy path that the production owner setup still reads from a folder that no longer exists.

None of them has a sprint, an owner decision or a date, so they're candidates, not plans. Any of them needs a sprint whose scope includes the file.

## Fine print

- **07:** [Sprint 006 review report](../../../../../07-planning/sprint-006-review-report.md), "What I need from you": Do, and Decide 1 and 3. Prepared by ASFG-07 on 2 December 2026 and uncommitted at the snapshot. It says it "accepts nothing and approves no release, merge or close". Draft.
- **11:** [page 17](../../../../../11-operational-reality-devops-and-user-acceptance/17-sprint-006-screen-fix-release.md), screen-fix release: proposed, not reviewed, and none of its steps has run.
- **00:** [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), "Recommendation and limits": closing now would be unfinished. Its carry-forward list names L1, N1, L4, L5 and the taxonomy path. N1 is 04's wording in AC17, so it is left off this slide.
- **10:** L1 in the [screen-fix review](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review.md); L4 and L5 in the [first review](../../../../../10-document-review-and-release/sprint-006-review.md). All are Low and none blocks a commit.
- **Taxonomy:** 09's [page 15](../../../../15-follow-up-taxonomy-path.md), open since 30 November 2026. 07's [delivery gaps](../../../../../07-planning/02-delivery-gaps.md) name 09 as owner. At `7a92fb4`, `scripts/fixtures/seed.mjs` reads `docs/08-low-level-design/taxonomy.json` and the browser suite passes. `scripts/production/initialize-owner.mjs`, line 12, still reads `docs/08-specifications-as-code/taxonomy.json`.
- **Unknown:** the release date, who owns each carry-forward, and anything after Sprint 006. 07's report also notes there is no Sprint 006 board or issue on GitHub.
