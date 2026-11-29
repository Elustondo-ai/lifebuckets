---
name: asdg-create-team-new
description: Create a numbered Claude team in its own Git worktree, or resume the same team.
disable-model-invocation: true
---

Open a fresh Claude parent for a new team. A repeat in the same parent resumes it. Team IDs and checkouts are independent of sprints.

**Orchestration pseudocode.** Claude supplies the native operations below. `helper` runs `python3 -B` with the primary checkout’s installed `.claude/skills/asdg-create-team-new/team.py` as an argument vector and reads its JSON. Keyword arguments map to CLI flags (omit nulls, expand the member pair). Use the helper’s absolute path when calling from a linked worktree. The first worktree listed by Git is the primary checkout.

```python
parent = current_session()                       # observed Claude ID and optional section
children = list_direct_children(parent.id)       # include loading sessions
saved = helper("--lookup", parent=parent.id)
team_id = resolve_team(saved, parent.history, children)
if team_id is None:
    team_id = helper("--suggest")["team_id"]
    nickname = ask_name(team_id)                 # default Team NNN or unique nickname
    team = helper("--create", team_id, parent=parent.id, section=parent.section, nickname=nickname)
else:
    team = helper("--resume", team_id, parent=parent.id, section=parent.section)
rename_session(parent.id, team["title"])
members = {}
created = 0
for row in team["specialists"]:
    role = row["role_id"]
    prior = team["sessions"].get(role)
    child = match_direct_child(children, prior, row, team["worktree"])
    if child is None:
        child = start_direct_child(parent.id, team["worktree"], row["title"], row["prompt"])
        created += 1
    members[role] = child.id                     # confirmed native result or inventory ID
    helper("--checkpoint", team_id, parent=parent.id, member=(role, child.id), replaces=prior)
checks = verify_children(parent.id, members, team)
if checks.all_twelve_ready_and_correctly_titled:
    helper("--finish", team_id, parent=parent.id)
report(team, created, checks)
```

- **Discover.** Use Claude Desktop's current-session lookup, session history and direct-child inventory. Resolve the team from the registry and corroborating setup history or child launch prompts. Use that evidence to adopt pre-registry teams. A title alone cannot establish ownership. Stop on conflicts, incomplete inventory or multiple candidates.
- **Name and start.** Ask the user once for the proposed ID or nickname. On a stale ID or taken nickname show the helper error and ask again. Use the native rename and start-session actions. Target the returned worktree explicitly and submit every missing start before waiting for readiness. Continue as capacity opens.
- **Match and checkpoint.** Match actual parent, role ID and worktree using each child's checkout and launch brief, including children still loading. Reuse a matching child even if its checkpoint is missing. Replace a stored ID only after confirming the old session is absent. After an uncertain start, refresh inventory and reconcile before any retry; stop if the outcome remains unknown. Stop on helper errors.
- **Verify and report.** Inspect each direct child's title and own reply after checkout and role activation. Correct title drift on the existing child when supported. Require its exact `ASDG-NN ready` line. Report parent title, branch, worktree, created/present/ready/correct-title counts and outstanding roles with reasons. Specialists then wait for a task.
