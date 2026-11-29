---
name: asdg-create-team-new
description: Create a numbered Claude team in its own Git worktree, or resume the same team.
disable-model-invocation: true
---

Each new team uses a fresh parent chat. Its three-digit ID and checkout are independent of sprint assignments.

1. Inspect this parent and its direct children before Git writes. On a rerun, recover the existing team ID from this parent's prior setup result or its children's launch prompts. Identify specialists by role ID and worktree in their launch prompts. Ignore unrelated chats. If ownership or inventory is ambiguous, stop.
2. From the source project root, use `python3 -B .claude/skills/asdg-create-team-new/team.py` with these arguments:
   - Fresh parent: run `--suggest`. Ask once, “Use Team 001 or give it a nickname?” Substitute the proposed ID. After the user chooses, run `--create ID`, adding `--nickname "NICKNAME"` as one safely quoted argument if supplied. If the nickname is taken, ask for a different one. If the suggested ID is stale, show the new proposal.
   - Existing team in this parent: run `--resume ID` and use its saved name.
   Report errors before launching specialists. Rename the parent to the returned title. The parent may stay open in the source checkout.
3. Reuse existing direct children for this team, including those still loading. For each missing role, start one native Claude child directly under this parent, setting its actual checkout to the returned `worktree` path, and use the row's exact title and prompt. If the native launcher cannot explicitly target that folder from this parent, stop before launching and report the path. Submit all missing starts before waiting. If concurrency is limited, continue as slots open. If a launch result is uncertain, check the children before retrying.
4. Check titles after activation and correct drift on the existing child when supported. Count a role as ready upon its own exact `<role_id> ready` reply following the checkout and role checks. Report the parent title, branch, worktree, and counts for created this run, present, ready, and correctly titled. List outstanding roles and the observed reason. A completed team has twelve unique specialists, idle pending a task. A repeat creates zero new chats.

Team setup creates a local branch and worktree. The specialist launch only loads roles and waits.
