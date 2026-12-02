# Intended: what 09 builds to

![Three draft sources feed the active sprint state, which bounds 09's build.](slide.svg)

This slide answers one question: what has been approved for Build and Test to build right now?

The one thing that binds 09 is the sprint state. Sprint 006 is active. It restarted at 212aefa after its first closeout, with 60 scope paths and 19 criteria, S006-AC01 to AC19. Before writing any file, 09 checks it against those 60 paths.

The content comes from two other stages. 04 wrote the criteria on its page 14. 08 wrote the tracker specs and tasks on pages 23 and 24, and the six screen fixes on page 27, with the verdict READY_FOR_09.

Now the caution. None of those pages has a recorded approval. Page 14 says Pablo has not approved it. Page 27 says Pablo approved starting the fixes and then added fix 5 and the avatar, as 00 relayed it, but the page itself says nobody reviewed it. The review ledger has 178 events and none of them records a human approval.

So 09 works to the sprint state, and the approved document baseline is unknown. READY_FOR_09 is 08's verdict that the specs are ready to build. It is not an approval.

## Fine print

- **Sprint state:** `.asfg/sprint.json` at the snapshot: `status: active`, `SPRINT-006`, 60 scope paths, 19 criteria. 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md) records SHA-256 `ca6158f3…6df2` and the first [closeout receipt](../../../../../../../.asfg/sprint-closeouts/0809b0be-4942-4b70-be53-9c70905d789e.json). Current.
- **Criteria:** 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), Status line: "Pablo has not approved it and nobody has reviewed it." AC16 to AC19 were added on 2 December 2026. Draft.
- **Screen fixes:** 08's [page 27](../../../../../08-low-level-design/27-sprint-006-screen-fixes.md), Status line and "Verdict: READY_FOR_09" for fixes 1 to 5; fix 6 waited for the answer on AC14. 00's request of 2 December asked 09 to build all six. Draft.
- **Tracker tasks T1–T6:** 08's pages 23 and 24, as 07's [page 23](../../../../../07-planning/23-sprint-006-rescope.md) assigns them. Draft.
- **Ledger:** `.asfg/document-reviews.json`, read on 2 December 2026: 178 events (177 `AI-MODIFIED`, 1 `AI-REMOVED`), `human_approval` null in every one.
- **Not in the repository:** Pablo's decisions relayed by 00 in chat. They are reported here as relayed, not as observed.
- **Snapshot:** `7a92fb4` on `codex/sprint-006-screen-fixes`, 2 December 2026.
