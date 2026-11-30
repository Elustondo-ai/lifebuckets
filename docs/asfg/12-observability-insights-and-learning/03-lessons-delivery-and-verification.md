# Lessons from Sprints 001–005: delivery and verification

No sprint held a retrospective, so these lessons come from the sprint records. Each one is something that happened in more than one sprint. Each states what happened, what it suggests and how strong the evidence is.
[Tooling and operations lessons](04-lessons-tooling-and-operations.md) are on a separate page.

```mermaid
flowchart LR
    s1["Sprint 001<br/>read-only map"]
    s2["Sprint 002<br/>local color editing"]
    s3["Sprint 003<br/>status matrices"]
    s4["Sprint 004<br/>GPT Assistant"]
    s5["Sprint 005<br/>dictation"]
    l1["L1 The riskiest paths are<br/>never checked in production"]
    l2["L2 The implementer<br/>reviews its own work"]
    l3["L3 Unsent edits pile up<br/>with no path to the server"]
    l4["L4 Records fall behind<br/>after each release"]
    s3 --> l1
    s4 --> l1
    s5 --> l1
    s1 --> l2
    s3 --> l2
    s4 --> l2
    s5 --> l2
    s2 --> l3
    s4 --> l3
    s1 --> l4
    s3 --> l4
    s4 --> l4
```

*Figure: Each arrow means that sprint's records show the lesson. Sources are cited below. Paths under `docs/` outside `docs/asfg/` are old records at commit `5737a9b`; read one with `git show 5737a9b:<path>`.*

## L1 — The riskiest paths are never checked in production

In production, nobody made a new color edit, restarted offline or signed in fresh (Sprint 003 deployment: `docs/11-operational-reality/production-deployment-2026-09-12.md`). Nobody checked a phone keyboard with the Assistant (Sprint 004 validation: `docs/09-engineering/sprint-004/hosted-validation.md`), and the hosted microphone check has no recorded result (Sprint 005: `docs/11-operational-reality/sprint-005-hosted-deployment.md`). Color edits and offline restart pass locally against emulators, and dictation worked locally on a desktop. The phone keyboard was not checked anywhere.
*Suggests:* live checks prove the release went out, not that the app works for its user. *Evidence:* strong; the records say so themselves.

## L2 — The implementer reviews its own work

The Sprint 001 review is still a pending handoff (handoff: `docs/10-qa-review/sprint-001-review-handoff.md`). Sprints 003 and 004 say no independent technical review took place (release: `docs/10-qa-review/sprint-003-release.md`, review: `docs/10-qa-review/sprint-004-review.md`). Sprint 005 has no review record at all.
*Suggests:* Pablo's visual approval is the only check by someone other than the implementer. *Evidence:* strong.

## L3 — Unsent edits pile up with no path to the server

Since Sprint 002, color edits are saved only in the browser, and clearing that storage loses them (Sprint 002 report: `docs/09-build-and-test/sprint-002-report.md`). On 12 September one device held 18 unsent changes (Sprint 004 review: `docs/10-qa-review/sprint-004-review.md`). The fix is server synchronization, proposed as Sprint 007 in the backlog (`docs/07-planning/backlog.md`).
*Suggests:* the longer synchronization waits, the more personal data is at risk. *Evidence:* one observation, on one device; the current count is unknown.

## L4 — Records fall behind after each release

The Sprint 003 and 004 release evidence was left uncommitted for Pablo to keep. The sprint registry still lists only Sprint 001. The cited release commits are not in this repository ([01 Context drift](../01-context-and-domain-analysis/10-repository-drift.md)).
*Suggests:* recording lessons and release evidence does not happen unless a sprint step requires it. *Evidence:* strong for drift; the cause is inferred.
