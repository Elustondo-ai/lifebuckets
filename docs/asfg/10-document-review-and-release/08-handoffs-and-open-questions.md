# Handoffs and open questions from the review migration

Migrating the review records turned up findings that belong to other stages, and questions only the owner can answer.
Each handoff is a proposal for that stage's owner. Nothing outside this folder was changed.

```mermaid
flowchart LR
    rr["10 Review and Release<br/>this migration"]
    p07["07 Planning<br/>registry links a missing folder<br/>and lists only Sprint 001"]
    p09["09 Build and Test<br/>split sprint evidence,<br/>taxonomy path follow-up"]
    p11["11 Operations<br/>Sprint 003 and 004 release<br/>procedures, open acceptances"]
    p00["00 Governance<br/>planned deletion of the old tree,<br/>no independent reviewer yet"]
    owner["Owner<br/>open decisions"]
    rr --> p07
    rr --> p09
    rr --> p11
    rr --> p00
    rr --> owner
```

*Figure: Where each finding should go next. The coordinator decides the actual routing.*

## Handoffs

| To | Proposal |
| --- | --- |
| 07 Planning | The sprint registry links the Sprint 001 handoff at `docs/10-review-and-release/`, which never existed, and lists only Sprint 001. Step 5 of its sprint checklist could point to this folder. |
| 09 Build and Test | Sprint evidence is split between `docs/09-build-and-test/` and `docs/09-engineering/`. Document 02 cites both. |
| 09 Build and Test | Coding follow-up, recorded by 09 in [before the old folders go](../09-build-and-test-cycle/13-before-the-old-folders-go.md): `docs/08-low-level-design/taxonomy.json` exists, but `scripts/fixtures/seed.mjs`, `e2e/app.spec.ts` and `scripts/production/initialize-owner.mjs` read `docs/08-specifications-as-code/taxonomy.json`. |
| 11 Operations | Keep the Sprint 003 procedure and operating notes, and the Sprint 004 release details and runbook. Keep the pending acceptances as written: Sprint 002 signed-in check, Sprint 003 live color edits and offline restart, Sprint 005 hosted microphone check. |
| 00 Governance | Commit `cd8aaac` restored the old `docs/` tree on `main` after `2e7b462` deleted it. The folders still exist, and the owner plans to delete them. 09's follow-up lists the code that still depends on them. |
| 00 Governance | No sprint has ever had an independent reviewer. Decide how one will be found, and whether exact-hash receipts are recorded for this folder (deferred by the owner). |

## Open questions for the owner

1. Should the Sprint 001 review stay open, be folded into a review of the current code, or be closed as superseded?
2. Four sprints reached personal production without review. Should the code in this repository get an independent review before the next release?
3. Was Sprint 005 ever merged into `dev`, and was any sprint promoted to `main`? Later plans record the 003 and 004 merges, but nothing records these.
4. Can the original repository history be recovered, so that the deployed commits can be traced to code?
5. Who authorized the Sprint 005 deployment, and who reviewed the commit its record calls "reviewed"?
