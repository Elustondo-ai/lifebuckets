---
name: asfg-help
description: Explain ASFG commands, invocation syntax, examples and boundaries. Use for the command list, getting started or help with a named ASFG skill; explanation only.
---

# ASFG command help

Help the user find the command that fits their intent and understand what it does before invoking it.
Read [session policy](../asfg-focus/session-policy.md); preserve role, subject, attitude, title and project binding.
Use this project's installed definitions; resolve the client root as `../../..` from this canonical directory.
A help request explains commands only: do not execute the listed workflows, inspect peer chats, install anything, select a role, record acceptance or start project work or a sprint.

## Explain invocation and availability

In Claude Code use `/asfg-help`; in Codex use `$asfg-help`. Apply that prefix distinction to every skill below; these are chat skills, not terminal subcommands.
If native discovery is unavailable, ask the agent to read and follow `asfg/skills/asfg-help/SKILL.md`; do not claim the command is installed or working from source presence alone. In Claude Code, commands that only the human may start (`disable-model-invocation: true`, such as `asfg-focus` and `asfg-status`) are absent from the agent's own skill list but still appear in the human's `/` menu. Judge availability from `.claude/skills/<name>/SKILL.md`, never from the agent's own list.
With no topic, show the complete portable command table below, a few useful examples, and a link to the terminal reference. With a named command or task, explain the relevant entry first; show the full list when requested.
Read the relevant linked canonical skill before explaining arguments, prerequisites or effects in detail. Descriptions below are navigation, not replacement policy.
Keep missing client capabilities and optional dependencies visible: automated team setup and development panes require supported native tools; OpenSpec needs its separately installed workflow.
For “all commands,” include the terminal commands in [the reference](command-reference.md), and distinguish provider-only capabilities from the portable list. Do not invent aliases or expose private stage procedures as public commands.

## Portable chat commands

| Command (Claude spelling) | Purpose and effects |
| --- | --- |
| [/asfg-help](SKILL.md) | Explain commands and examples; changes nothing. |
| [/asfg-update](../asfg-update/SKILL.md) | As selected Admin, preview one update of methodology files and adapters; approve that exact plan before apply. |
| [/asfg-init](../asfg-init/SKILL.md) | Preview installation; apply only after explicit approval of the exact preview. |
| [/asfg-create-team](../asfg-create-team/SKILL.md) | Reuse/create the thirteen role chats, or the next numbered team in its own worktree and branch; shared sorting changes need approval. |
| [/asfg-team-create2](../asfg-team-create2/SKILL.md) | Copilot session tools: human or agent creates an independent top-level team with twelve specialists from any caller; no worktree or project work. |
| [/asfg-create-team-admin](../asfg-create-team-admin/SKILL.md) | Create one ASFG Admin chat in its own numbered worktree and branch; authorizes no rule change. |
| [/asfg-team-create](../asfg-team-create/SKILL.md) | Claude desktop app: type it in a fresh chat; it becomes the team lead and creates the twelve role chats; asks nothing. |
| [/asfg-team-members-create](../asfg-team-members-create/SKILL.md) | In a team lead chat, create the missing role chats 01–12. |
| [/asfg-focus](../asfg-focus/SKILL.md) · [/asfg-attitude](../asfg-attitude/SKILL.md) | Select a role, or use `subject` to change its topic independently. Use the second to select, clear or report a thinking attitude and scope. |
| [/asfg-status](../asfg-status/SKILL.md) | Report project/session facts and one project-wide next step; facts-only omits advice. |
| [/asfg-report-project-status](../asfg-report-project-status/SKILL.md) | Deliver editable Markdown, visuals and notes. A reviewed provider renderer produces the PowerPoint export. Governance delegation currently requires Codex named roles. |
| [/asfg-role](../asfg-role/SKILL.md) | Explain the current role's mandate and boundaries; no selection change. |
| [/asfg-admin](../asfg-admin/SKILL.md) | Explicitly select methodology Admin, or `clear` back to Governance; selection authorizes no edits. |
| [/asfg-approve](../asfg-approve/SKILL.md) | Record explicit human acceptance of a previously presented exact documentation bundle. |
| [/asfg-sprint-start](../asfg-sprint-start/SKILL.md) | Start a human-requested scoped sprint from clean Git on a new sprint branch. |
| [/asfg-sprint-align](../asfg-sprint-align/SKILL.md) | Have the team check a sprint from purpose to specifications before coding; reports readiness only. |
| [/asfg-project-plan-sync](../../07-planning/skills/project-plan-sync/SKILL.md) | Synchronize the local planner cache and GitHub Projects/Issues on request; preserves notes and separate sprint authority. |
| [/asfg-pre-code-review](../asfg-pre-code-review/SKILL.md) | Build a pre-code review PowerPoint with speaker notes from stages 01 to 08. |
| [/asfg-sprint-review](../asfg-sprint-review/SKILL.md) · [/asfg-sprint-review-report](../asfg-sprint-review-report/SKILL.md) | Assess sprint criteria with the first command. Use the second to create or refresh the story-by-story report for a human reviewer. |
| [/asfg-sprint-close](../asfg-sprint-close/SKILL.md) | Preserve review/unfinished work and end the explicitly selected sprint. |
| [/asfg-refresh-session](../asfg-refresh-session/SKILL.md) | Human-only: record a long chat's unwritten decisions and write its handover, then on your yes start a fresh chat for the same role. |
| [/asfg-suggestion](../asfg-suggestion/SKILL.md) | Recommend one useful next contribution; advice only. |
| [/asfg-view-dev](../asfg-view-dev/SKILL.md) | Open a relevant file and terminal in supported development panes; UI only. |
| [/asfg-documentation](../asfg-documentation/SKILL.md) | Author or review readable project documentation under the shared standard. |
| [/asfg-decision](../asfg-decision/SKILL.md) | Compare, document or revisit a material decision in the current role's context. |
| [/asfg-openspec-propose](../asfg-openspec-propose/SKILL.md) | Draft a proposal using installed OpenSpec and ASFG evidence; planning only. |

## Examples and boundaries

For orientation, use `/asfg-status` or `/asfg-role`. For role selection use `/asfg-focus Purpose`; for a topic within that role use `/asfg-focus subject onboarding`.
Use `/asfg-attitude Black for this review` for a temporary risk-focused review; `/asfg-attitude status` reports it and `/asfg-attitude NoAttitude` clears it.
Examples are quoted guidance, never activation requests. [More selectors and terminal commands](command-reference.md) explain clears, CLI syntax and optional tools.
Explaining approval or sprint commands grants no approval or transition; listing commands does not commit, push, publish, deploy or start work.
