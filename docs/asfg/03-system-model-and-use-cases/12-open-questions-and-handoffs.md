# Open questions and handoffs

These are the questions the use cases cannot settle, and the proposals for other stages that came out of the migration. Each handoff is a proposal for that stage's owner. Nothing outside this folder was changed.

```mermaid
flowchart LR
    uc["03 Use Cases"]
    p02["02 Purpose:<br/>Assistant in scope?"]
    p04["04 EvalStrategy:<br/>outcomes for acceptance"]
    p07["07 Planning:<br/>blocked use cases"]
    p08["08 Detailed Design:<br/>LB-004, LB-007, LB-011"]
    p09["09 Build and Test:<br/>tests cite scenarios"]
    p00["00 Governance:<br/>receipts, old README"]
    uc --> p02 & p04 & p07 & p08 & p09 & p00
```

*Figure: Where each proposal should go. The coordinator decides the actual routing.*

## Questions for the owner

- **Color meanings (OD-01).** Until they are decided, every scenario treats the five colors as meaningless labels.
- **First open day (OD-08) and closing a day (OD-03, OD-04).** Today only the stored record decides the date. Should the screen at least say when the open day is behind the calendar?
- **Sending changes (OD-05, backlog Sprint 007).** Automatic or deliberate? To Firestore or to a Google Sheet? Meanwhile, is losing unsent colors at sign-out acceptable?
- **Trusted devices (OD-09).** Should the choice be remembered between sign-ins, and how long may cached data stay?
- **The Assistant.** Should it ever see the life map? Should conversations be kept?

## Handoffs

| To | Proposal |
| --- | --- |
| 02 Purpose | UC-05 and UC-06 are modeled because the code has them. Please decide whether the Assistant belongs in the purpose; the intent still excludes AI automation. |
| 04 EvalStrategy | The observable outcomes in SC-01 to SC-06 can serve as the basis for acceptance checks. The old `04/use-cases` folder is yours to assess. |
| 07 Planning | UC-07, UC-08 and UC-09 are blocked by OD-03, OD-04, OD-05 and OD-08. The Google Drive connection now has a use case, UC-10, with scenarios [SC-08](14-scenario-connect-google-drive.md) and [SC-09](15-scenario-disconnect-or-revoke-drive.md); see the [SPRINT-006 review](13-sprint-006-alignment-review.md). |
| 08 Detailed Design | Update LB-004 and the LB-003 to LB-005 scenario to the coded row order. Decide whether LB-007 should mention the Assistant link, and what LB-011 means while nothing is sent. Detailed Design has migrated the same feature files into [its acceptance pages](../08-low-level-design/03-acceptance-scenarios.md). Since this stage owns scenario wording and outcomes, those pages and SC-01 to SC-07 should be reconciled so they do not drift apart. |
| 09 Build and Test | The Playwright specs cite neither LB nor SC numbers. Detailed Design's acceptance map links feature files to tests. Extending that map to the SC pages would let them cite current results instead of September ones. |
| 00 Governance | No exact-hash receipts were written to `.asfg/document-reviews.json`; the owner deferred them. The old `03` README still links to a file that does not exist. |

## Limits of this package

Nothing was built, run or tested for it. Every "passed" statement is quoted from a September 2026 record and was not repeated. The screenshots predate the current code by about eleven weeks, and the captions say what has changed since.
No human has reviewed this package, and no AI reviewer other than its author has checked it.
