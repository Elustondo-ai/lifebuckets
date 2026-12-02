# Intended: no 08 design page is approved yet

![Four tiers from approved to history: no approved 08 page, the sprint's 19 criteria as the committed target, pages 23 to 27 as drafts, and older pages as history.](slide.svg)

## What to say

This slide answers one question for Detailed design: what has Pablo approved? The short answer is that no 08 page carries a recorded approval yet.

Start with the top tier. The project's review log, `.asfg/document-reviews.json`, holds AI-modification events only, and Pablo deferred review receipts. The [08 README](../../../../README.md) says plainly that every page is a proposal for review. So the approved design baseline is unknown, and I won't present the drafts as if they were accepted.

The second tier is what the sprint commits to. The active sprint, SPRINT-006, has one objective: any signed-in Google user links a tracker they own, and the map reads and writes it. It has 19 criteria, S006-AC01 to AC19, in the sprint state. 04 owns those criteria in its [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md). 08's pages serve them.

The third tier is the five draft pages 09 actually built from:

- [Endpoints and errors](../../../../23-sprint-006-tracker-specs.md), [browser changes and tasks](../../../../24-sprint-006-tracker-browser-and-tasks.md), [reading and writing](../../../../25-sprint-006-tracker-data-and-storage.md) and [linking and ownership](../../../../26-sprint-006-tracker-linking-and-ownership.md) define the tracker as the map's source.
- [Screen fixes](../../../../27-sprint-006-screen-fixes.md) adds six fixes after Pablo's first hosted look. Its status line records that Pablo approved starting the fixes. That approves the work, not the page.

The bottom tier is history. Pages 01 to 10 describe the first screen as the code stood at `5737a9b`. Pages 11 to 22, on Drive access, were superseded when Pablo closed that sprint on 1 December.

What would resolve the gap: Pablo reviews pages 23 to 27 and records his acceptance with `/asfg-approve`, when he chooses to take receipts again.

## Fine print

- **Review log:** `.asfg/document-reviews.json` at `7a92fb4` has 178 events, 177 AI-MODIFIED and 1 AI-REMOVED, and no `human_approval`. Current.
- **Sprint state:** `.asfg/sprint.json`, read through `asfg status --json` on 2 December 2026: active, 60 scope paths, 19 criteria. It records no approver; ASFG starts a sprint only on an explicit request. Current.
- **AC14** now names `codex/sprint-006-screen-fixes`, which answers page 27's question about it.
- **Drafts:** pages 23 to 27 are unreviewed as documents. 10 reviewed the code against page 27, not the page itself. Draft.
- **Pages 01 to 10** were not re-checked against `7a92fb4`; see the Actual slide. Stale.
- Nothing here approves a page, a release or a sprint transition.
