---
name: asfg-refresh-session
description: Replace a long ASFG role chat with a fresh one in the same folder, after recording every durable decision made only in chat and writing the role's handover page. Human-invoked only; no commit, push, sprint transition or approval.
---

# Refresh a long role chat

A long chat re-reads its whole history on every call. A fresh chat starts from durable records instead, so record first: whatever stays only in chat is lost by design.
Read [session policy](../asfg-focus/session-policy.md), [session fields](../asfg-focus/session-state.md) and [documentation authority](../../00-governance/docs/documentation-authority.md); resolve the client root as `../../..` from this directory.
Use only when the human invokes it in the chat being refreshed: 00 Governance, ASFG Admin or any specialist. Any role may suggest a refresh, for example at a sprint boundary, but never starts one.
Role, subject and attitude stay as they are. Writes stay within the acting role's documentation ownership.

## 1. Start from a known state

Show `git status --short`. The human commits pending work, or the handover names each uncommitted path and its owner.

## 2. Extract the human's own messages

Read this chat's transcript. In Claude Code it is `~/.claude/projects/<project-slug>/<session-id>.jsonl`: keep user messages, minus tool results and system notices. With no readable transcript, say so and ask the human which decisions to keep.
For each short answer, keep the end of the question it answered; "yes" alone means nothing. Text pasted from other tools or chats is not the human's decision.
Keep the extract in a scratch location, never in project documents: it can hold personal details.

## 3. Audit what is recorded

One read-only check, a subagent where available, marks each durable decision RECORDED, PARTIAL or MISSING against the project's records: stage pages, sprint pages, closeout receipts, the agent memory, `AGENTS.md` and the Git log.
Durable means product, design, process, preference, permission, environment, scope, naming or privacy. One-off actions already done, and decisions later reversed, do not count.
The check reads the same transcript and records as this chat; report that shared source instead of claiming independence.

## 4. Record what is missing

Record each MISSING or PARTIAL decision where its owner keeps it: this role's own pages, the agent memory for working preferences, or a note to the owning role. Never edit another role's pages.

## 5. Write the handover page

Write or replace one handover page in the role's own `docs/asfg/` folder, for example `docs/asfg/00-governance/05-handover.md`, and link it from that folder's README. Git keeps the earlier versions.
Its sections: read first, in order; where things stand; tests and how to run them; how we work now; the audit's counts and what it recorded; open items; what waits on the human.
Follow the [documentation standard](../../00-governance/docs/documentation-standard.md).

## 6. Report and ask

Report the decisions recorded and link the handover. Ask one question: start the fresh chat now?

## 7. Start the fresh chat

On yes, start one chat in the same folder and branch, never a new worktree. Its first message quotes the human's refresh request and yes word for word as the explicit selection of the same role, then says to read the startup sources and the handover first.
In the Claude desktop app use `start_session` with fresh context in this folder; elsewhere give the human that first message to paste into a new chat they open there.
When the new chat confirms it has read the handover, offer to archive this one; archive only on the human's yes.

## Limits

No commit, push, merge, sprint transition, approval or hook trust follows from this skill.
It never recreates the team or changes other members' chats; idle chats cost nothing.
Claim a recorded decision only with its saved file, and a fresh chat only with the tool's result.
