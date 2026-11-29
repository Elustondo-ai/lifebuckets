---
name: asdg-create-team-new
description: Start or resume the twelve ASDG specialist chats directly under this Claude session.
disable-model-invocation: true
---

Run `python3 .claude/skills/asdg-create-team-new/roster.py` from the project root.
It returns the exact role ID, chat title, role entry and opening prompt for each specialist.
If it fails, report the error before creating any sessions.

1. Inspect this session's direct children. Identify each specialist by its assigned role ID in its original launch prompt or its own exact ready reply. Ignore unrelated chats. If existing children cannot be inspected, or two children claim one role, report the ambiguity and stop before launching.
2. Reuse identified children, including any still loading. For every missing role, start one native Claude child session directly under this session, sharing this checkout. Pass the row's exact title and prompt. Submit all missing starts before waiting for replies. If the tool temporarily limits concurrency, continue as slots open. If a launch result is uncertain, check the children before retrying.
3. After activation, compare actual chat titles with the roster. Correct any drift on the existing child when supported. Preserve the role ID and the child. Count a role as ready only upon its own exact `<role_id> ready` reply.
4. Report one line with counts for created this run, present, ready and correctly titled. List any outstanding role IDs with the observed reason. Completion means twelve unique direct specialist children with the exact titles and twelve ready replies, idle pending a task. A repeat on a complete team creates zero chats.

The invoking session is the parent. The launch authorizes all twelve roles in this checkout. Leave unrelated sessions, project files and Git untouched.
