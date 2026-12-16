# Evaluating LifeBuckets

LifeBuckets is a personal web application with two screens: a life map of seven categories and 49 "luckets", and a GPT Assistant.
This folder says what evidence would show that it works and is useful to its one user, how that evidence is gathered, and how far today's evidence reaches.

**Baseline.** Migrated from the pre-ASFG `docs/` tree, read at commit `5737a9b` on branch `asfg/team/001` on 30 November 2026. Nothing was built, run or tested for this migration. Test results quoted here come from September 2026 records.
**Status.** Proposed by ASFG-04 (Benchmarks) for review. No human has reviewed or accepted it. The sources were labeled "proposed"; no approval carries over.

```mermaid
flowchart TB
    approach["How LifeBuckets is evaluated<br/>three questions, evidence ladder"]
    map["Life map criteria"]
    data["Offline, ownership and<br/>editing criteria"]
    chat["Assistant criteria"]
    cover["Acceptance coverage<br/>what the tests check today"]
    valid["Evaluation validity<br/>where the evidence is weak"]
    later["Deferred evaluations<br/>gated by open decisions"]
    approach --> map
    approach --> data
    approach --> chat
    map --> cover
    data --> cover
    chat --> cover
    cover --> valid
    cover --> later
    drive["Sprint 006 tracker<br/>criteria"]
    map --> drive
```

*Figure: The approach defines the criteria; coverage compares them with the actual tests; the last two pages say what the evidence cannot yet show. Sprint 006's criteria build on the map criteria.*

## Reading order

| Document | What it answers |
| --- | --- |
| [How LifeBuckets is evaluated](01-evaluation-approach.md) | Which questions the evidence must answer, and what each kind of test can prove |
| [Life map criteria](02-life-map-criteria.md) | What the map, its rows, its matrix and the open day must do |
| [Offline, ownership and editing criteria](03-offline-ownership-and-editing-criteria.md) | What must survive on a device and what must never leak |
| [Assistant criteria](04-assistant-criteria.md) | What the chat and dictation must do, and what is not yet judged |
| [Acceptance coverage](05-acceptance-coverage.md) | Which criteria the code's tests check, which only people checked, and which nobody has |
| [Evaluation validity](06-evaluation-validity.md) | Why today's evidence may not prove what it seems to |
| [Deferred evaluations](07-deferred-evaluations.md) | Evaluations to design once open decisions are made |
| [Migration record](08-migration-record.md) | What came from which old document, and what was left behind and why |
| [Handoffs and open questions](09-handoffs-and-open-questions.md) | Findings for other stages, and questions for the owner |
| Superseded: pages [10](10-sprint-006-alignment-review.md), [11](11-sprint-006-drive-criteria.md), [12](12-sprint-006-evidence-methods.md) and [13](13-sprint-006-sign-in-design-criteria.md) | The Drive-read criteria, kept as history after Pablo closed that sprint unfinished on 1 December 2026 |
| [Sprint 006 tracker criteria](14-sprint-006-tracker-criteria.md) | The rescoped sprint's criteria: each user's own tracker spreadsheet as the life map's source, read and write |
| Daily-cycle sprint: [align review](15-daily-cycle-align-first-pass.md), [criteria](16-daily-cycle-criteria.md), [GUI v2.1 criteria](17-daily-cycle-v2.1-criteria.md) , [restated rows](18-sprint-009-rows-restated-for-v2.1.md) and [SPRINT-010 criteria](19-sprint-010-criteria.md) | Whether the proposed criteria can be observed and keep what Sprint 006 required, the list S009-AC01 to AC20, AC21 to AC33 for GUI v2.1, the fourteen rows v2.1 restates, and the 31 criteria for SPRINT-010 |
| [SPRINT-012 criteria](20-sprint-012-criteria.md); SPRINT-013 drafts: [criteria](21-sprint-013-criteria.md) and [testing strategy](22-sprint-013-testing-strategy.md), with [phases 1 and 2](23-sprint-013-proof-criteria.md), [applied row changes](24-sprint-013-proposed-row-changes.md) and [regression automation options](25-sprint-013-regression-automation-options.md) | Registration, local mode, a folder the user owns, a verified copy at each close, account closure and exact Today counts; then hybrid Google access, with a shared folder and drive.file, how it is tested on deployed dev |

## How claims are labeled

- **Code shows**: read directly in the source at the baseline commit.
- **Documents report**: stated in the September 2026 records and not re-checked here.
- **Inferred**: reasoned from the above, and said so.
- **Unknown**: no evidence available here.

The criteria use the identifiers of their sources (`LB-…`, `S1-…`, `S005-AC…`) so that older records stay traceable.
The old `docs/` folders are due to be removed, so old documents are cited by path at commit `5737a9b` rather than linked. Two screenshots stay linked where they are: the browser tests write them, so those folders are kept.
The project context, including known drift between documents and code, is in [01 Context](../01-context-and-domain-analysis/README.md).
