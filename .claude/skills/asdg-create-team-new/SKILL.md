---
name: asdg-create-team-new
description: Create a numbered Claude team in its own Git worktree, or resume the same team.
disable-model-invocation: true
---

Open a fresh Claude parent for a new team. A repeat in the same parent resumes it. Team IDs and checkouts are independent of sprints; a team checkout may later move to another named branch, and a resume follows it, but a checkout with no current branch (detached HEAD) stops the run.

**Orchestration pseudocode.** Claude supplies the native operations below. `helper` runs `python3 -B` with the primary checkout’s installed `.claude/skills/asdg-create-team-new/team.py` as an argument vector and reads its JSON. Keyword arguments map to CLI flags (omit nulls, expand the member pair). Use the helper’s absolute path when calling from a linked worktree. The first worktree listed by Git is the primary checkout.

```python
parent = current_session()                       # observed Claude ID and optional section
children = list_direct_children(parent.id)       # include loading sessions
saved = helper("--lookup", parent=parent.id)
team_id = resolve_team(saved, parent.history, children)
if team_id is None:
    team_id = helper("--suggest")["team_id"]
    nickname = ask_name(team_id)                 # waits for the user's answer; None keeps Team NNN
    team = helper("--create", team_id, parent=parent.id, section=parent.section, nickname=nickname)
else:
    team = helper("--resume", team_id, parent=parent.id, section=parent.section)
rename_session(parent.id, team["title"])
found = {row["role_id"]: matching_children(children, row, team["worktree"]) for row in team["specialists"]}
duplicated = [role for role, same in found.items() if len(same) > 1]
if duplicated:                                   # one parent, role and worktree twice, even if one has the saved ID
    stop("duplicate specialists", duplicated)    # before any start, checkpoint or finish
members = {}
created = 0
for row in team["specialists"]:
    role = row["role_id"]
    prior = team["sessions"].get(role)
    child = found[role][0] if found[role] else None
    replaces = prior if prior and (child is None or child.id != prior) else None
    if replaces and not confirm_absent(parent.id, replaces):   # refreshed inventory
        stop("saved session still exists", role, replaces)     # a conflict, never a duplicate start
    if child is None:
        child = start_direct_child(parent.id, team["worktree"], row["title"], row["prompt"])
        created += 1
    members[role] = child.id                     # confirmed native result or inventory ID
    helper("--checkpoint", team_id, parent=parent.id, member=(role, child.id), replaces=replaces)
MAX_WAITS = 20                                   # 30-second waits: about ten minutes in all
checks = verify_children(parent.id, members, team)
waits = 0
while checks.awaiting_activation and waits < MAX_WAITS:
    wait_for_update(members)                     # one background timer, then reread these same sessions
    waits += 1
    checks = verify_children(parent.id, members, team)
if checks.all_twelve_ready_and_correctly_titled:
    helper("--finish", team_id, parent=parent.id)
    if current_session().cwd != team["worktree"]:  # native folder of this same Governance chat
        checks.lead_move = change_directory(path=team["worktree"])
report(team, created, checks)                    # outstanding roles say how to resume here
```

- **Discover.** Use Claude Desktop's current-session lookup, session history and direct-child inventory. Resolve the team from the registry and corroborating setup history or child launch prompts. Use that evidence to adopt pre-registry teams. A title alone cannot establish ownership. Stop on conflicts, incomplete inventory or multiple candidates.
- **Name and start.** Ask once in plain text, “Use Team NNN or give it a nickname?”, and wait for the reply; a question tool must offer both choices. A rejected or unanswered question is not an answer, so never pick the name yourself: a nickname can only be set at creation. On a stale ID or taken nickname show the helper error and ask again. If the helper lists uncommitted files, show them and stop, because a team starts from committed HEAD. Use the native rename and start-session actions. Target the returned worktree explicitly and submit every missing start before waiting for readiness. Continue as capacity opens.
- **Match and checkpoint.** Identify a child by its actual parent ID, role ID and worktree, read from its checkout and launch brief, including children still loading; never compare the rest of the brief, which names the branch checked out at launch. Two children with the same parent, role and worktree are a conflict even when one has the saved ID: name the role and stop before any start, checkpoint or finish. Reuse a matching child even if its checkpoint is missing. Replace a stored ID, and pass `replaces`, only after a refreshed inventory confirms the old session is absent; if it still exists, stop before starting another. After an uncertain start, refresh inventory and reconcile before any retry; stop if the outcome remains unknown. Stop on helper errors.
- **Verify and report.** Inspect each direct child's title and own reply after checkout and role activation. Correct title drift on the existing child when supported. Require its exact `ASDG-NN ready` line. Report parent title, branch, `current_branch` when it differs, worktree, created/present/ready/correct-title counts and outstanding roles with reasons. Specialists then wait for a task.
- **Wait through activation.** Keep this setup turn open until every child has replied or the waits run out, even though Claude Desktop's start result says to end the turn. A start returns before the child is ready, and the host may never call this parent back: during Team 010's setup it did not. For each `wait_for_update`, run Bash `sleep 30` with `run_in_background`, because a foreground `sleep` is blocked, and continue when it exits; a background command wakes this session even after its turn ends. Then reread the same checkpointed IDs: `list_sessions` with `linked` true gives each child's running state, title and folder, and `list_events` gives the final reply of each child that has stopped. A child is still activating while it runs without that reply. One that stopped without its exact ready line has failed: report it and never wait on it. A first snapshot with zero ready is normal. After `MAX_WAITS` waits, report each outstanding role with its state, and say that running `/asdg-create-team-new` again in this parent resumes the same children and finishes the team.
- **Move the lead last.** On both create and resume, use Claude Desktop’s native `mcp__ccd_directory__change_directory` on this chat with the absolute worktree returned by the helper. The existing worktree supplies the branch. A shell `cd` only changes the shell. If Claude queues the move, report that it takes effect at turn end. If the action is unavailable or declined, report the lead’s outstanding move separately from the specialist counts.
