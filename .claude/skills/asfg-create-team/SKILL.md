---
name: asfg-create-team
description: Set up governance and twelve specialist chats, reusing confirmed existing chats. Creates the team only when the user requests setup.
disable-model-invocation: true
---

# ASFG create team — discovery adapter

In Claude Desktop, this command creates or resumes a numbered team using the numbered Claude workflow at `.claude/skills/asfg-create-team/WORKFLOW.md` in the primary LifeBuckets checkout. Read that file and follow it. If starting from a linked worktree, resolve the primary checkout with Git before loading it.
This is the Claude entry point for numbered team setup.

In Codex, read and follow [the canonical workflow](../../../asfg/skills/asfg-create-team/SKILL.md).
Resolve the link from this file's directory; retain the user's project and preferences.
Use native project/chat tools, preserve this chat's focus, and report actual creation and activation outcomes.
This setup utility assigns no project work and changes no sprint, approval or hook trust.
