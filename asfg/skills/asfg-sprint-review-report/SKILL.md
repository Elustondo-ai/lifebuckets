---
name: asfg-sprint-review-report
description: Create or refresh a human-readable, story-by-story ASFG sprint report with GitHub evidence, a running-app walkthrough and decisions for the reviewer. Accepts the active sprint or a named sprint.
---

# Sprint review report

Give the reviewer one Markdown page they can read on a tablet. A human can request it directly, during planning, after a story finishes, or after deployment. Examples include `/asfg-sprint-review-report` and `/asfg-sprint-review-report 006`.

## Find the sprint and its evidence

Preserve the caller’s role and follow the client bootstrap. Start with the requested sprint or the active sprint in the current checkout. Read its approved definition or historical snapshot, the Planning story list, and the latest specialist evidence for that scope. A rescope can supersede earlier plans under the same sprint number.
For a named sprint outside the checkout, use `git worktree list --porcelain`, then read the candidate worktree’s sprint records and Git revision in place. For a closed sprint, consult its closeout. If several candidates still match, ask which one. With no identifiable sprint, ask for its number or branch.
07 Planning owns the page and checks the links. The team lead coordinates any missing contributions from the appropriate specialists. Use existing evidence first. In a team lead chat, work through the verified planner when available. Any caller can receive the full report in chat even when a team is unavailable. Identify outstanding evidence and its owner without claiming an unobserved handoff.
Reuse the [sprint review](../asfg-sprint-review/SKILL.md)’s criterion assessments when available. Keep test evidence, a verified deployment and a human acceptance decision distinct. Record gaps where evidence is unavailable.

## Write the page

Open with the sprint goal in ordinary language, what the user can do now, and what remains open. Identify the sprint branch and reviewed commit. Give each story a short heading using its real name or issue ID.

| Where to look | What to give the reader |
| --- | --- |
| GitHub branch | Link the reviewed commit, story docs, PR or code diff, and test results. For a pre-code or specs-only review, link the OpenSpec scenarios if available and state the decision needed. Embed the branch’s mockups in screen order using readable images with captions. |
| Running app | Link the preview or production deployment, name the version it runs, and give one action and expected result for each runnable story. Verify the version against deployment evidence. If the URL serves an older or unknown build, say so and give the next available way to try the story. |
| GitHub Project and issues | Link the sprint view and relevant story issues. Identify delivered, open and deferred work with its next owner. Flag disagreements between the board and the implementation. |
| GitHub Wiki after deployment | Link the specific new or updated pages and explain what the reader will learn. Before deployment, mark publication pending. If documentation has been deployed or published separately, verify the page and its relevance to this release. |

Use local artifacts and available read-only lookups to check destinations. Build code and document links from the actual GitHub remote and a revision verified as published. Label local-only work, unavailable access and unverified links. A homepage, guessed issue number or deployment URL alone cannot establish delivery.
Finish with **What I need from you**. Under **Try**, give the link, action and expected result. Under **Do**, explain the human-only action and how to tell it worked. Under **Decide**, give the question, options, recommendation and effect. Include only applicable asks, or say that review alone is enough.

## Return and refresh

Planning updates the existing review page for that sprint in its worktree. If none exists, use `docs/asfg/07-planning/sprint-NNN-review-report.md` with the actual sprint number. Follow the project’s [documentation ownership and receipt procedure](../../00-governance/docs/documentation-authority.md). Preserve human notes and decisions, refresh affected stories in place, and avoid rewriting identical content.
Return a link to the page and the most important open question. If there is no authorized writer in the intended worktree, return the complete Markdown in chat. Link to GitHub as the report’s location only when that version is present there.
Generating the report grants no approval to publish, commit, push, deploy, update Issues or Projects, edit the Wiki, accept work or close the sprint.
