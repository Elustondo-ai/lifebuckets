# Shared ASFG skills

Canonical workflows live here; native discovery adapters remain thin references.

| Skill | Purpose |
| --- | --- |
| [Update](asfg-update/SKILL.md) | Preview one update of a selected distribution and its adapters; explicit approval of that plan |
| [Help](asfg-help/SKILL.md) | Explain all ASFG commands, examples and invocation syntax without executing them |
| [Initialize](asfg-init/SKILL.md) | Bootstrap the explicitly identified client |
| [Create team](asfg-create-team/SKILL.md) | Set up governance and twelve specialist chats, or the next numbered team in its own worktree and branch |
| [Team create2](asfg-team-create2/SKILL.md) | Human- or agent-invoked Copilot setup: one independent top-level team and twelve specialist chats, no worktree or project work |
| [Create team admin](asfg-create-team-admin/SKILL.md) | On explicit request, create one ASFG Admin chat in its own numbered worktree and branch for changes to ASFG |
| [Team create](asfg-team-create/SKILL.md) | In the Claude desktop app, type it in a fresh chat: that chat becomes the team lead, in the team's own folder and branch from team 2, and creates its twelve role chats |
| [Team members create](asfg-team-members-create/SKILL.md) | In a team lead chat, create the team's twelve role chats one at a time, skipping those that exist |
| [Focus](asfg-focus/SKILL.md) | Select a role; use `subject` to change its topic independently |
| [Attitude](asfg-attitude/SKILL.md) | Choose a thinking approach, temporary scope, NoAttitude or read-only status |
| [Status](asfg-status/SKILL.md) | Show status, a suggested next step, then observations and technical debt |
| [Report project status](asfg-report-project-status/SKILL.md) | Author an illustrated Markdown presentation with slide sources and speaker notes. Export PowerPoint last |
| [Role](asfg-role/SKILL.md) | Explain the selected role's responsibilities, outputs and boundaries |
| [Admin](asfg-admin/SKILL.md) | Explicitly switch this chat to ASFG Admin for rule maintenance, or clear back to 00 Governance |
| [Approve](asfg-approve/SKILL.md) | Resolve the current reviewed documentation baseline and record explicit human acceptance |
| [Sprint start](asfg-sprint-start/SKILL.md) | Require clean Git status, create a sprint branch, then activate the chosen scope |
| [Sprint align](asfg-sprint-align/SKILL.md) | Coordinate stage reviews from purpose to specifications and report implementation readiness; no state change |
| [Pre-code review](asfg-pre-code-review/SKILL.md) | Assemble stages 01 to 08 into a pre-code review PowerPoint with speaker notes; no state change |
| [Sprint review](asfg-sprint-review/SKILL.md) | Assess evidence against the sprint criteria without changing state |
| [Sprint review report](asfg-sprint-review-report/SKILL.md) | Prepare or refresh Planning’s human review page with story evidence, a walkthrough and decisions |
| [Sprint close](asfg-sprint-close/SKILL.md) | Preserve the review and end the explicitly selected sprint, retaining unfinished work |
| [Refresh session](asfg-refresh-session/SKILL.md) | Human-invoked: record a long role chat's unwritten decisions, write its handover, then start a fresh chat for the same role. Why: in LifeBuckets' SPRINT-014 about 97% of the tokens were the lead chat re-reading some 220k tokens of history on every call |
| [Suggestion](asfg-suggestion/SKILL.md) | Recommend one useful next step from project evidence and priorities |
| [Development view](asfg-view-dev/SKILL.md) | Open a useful project file and terminal alongside the chat |
| [Documentation](asfg-documentation/SKILL.md) | Preserve readable, evidence-based project documents |
| [Decision](asfg-decision/SKILL.md) | Shared decision method with optional specialist-local enrichment |
| [OpenSpec proposal](asfg-openspec-propose/SKILL.md) | Connect ASFG evidence to the installed native proposal workflow; planning only |

Each numbered stage owns its bounded specialist procedure under its local `skills/` folder.
Its optional `skills/decision/SKILL.md` enriches Decision through the [shared interface](asfg-decision/specialization.md); absence uses generic behavior.
One Focus picker entry interprets natural-language requests for all thirteen roles; ambiguous intent prompts a choice, and 00 Governance is the default role.
Presentation/video and ASFG component-development tooling are outside this client core.
Native discovery and actual behavior must be checked in the selected Codex runtime.
