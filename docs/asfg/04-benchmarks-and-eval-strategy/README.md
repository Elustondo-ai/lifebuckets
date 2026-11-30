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
    drive["Sprint 006 Drive<br/>review, criteria, methods"]
    approach --> drive
```

*Figure: The approach defines the criteria; coverage compares them with the actual tests; the last two pages say what the evidence cannot yet show.*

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
| [Sprint 006 alignment review](10-sprint-006-alignment-review.md) | How each Google Drive commitment is shown to hold, and 04's verdict |
| [Sprint 006 criteria](11-sprint-006-drive-criteria.md) | The final Drive criteria for Pablo to approve, marked stays, changed or added |
| [Sprint 006 evidence methods](12-sprint-006-evidence-methods.md) | The simulated Google tests, the credential leak scan and the hosted record |
| [Sprint 006 sign-in design criteria](13-sprint-006-sign-in-design-criteria.md) | Considered and not chosen: the wording if Drive had been requested at Google sign-in |

## How claims are labeled

- **Code shows**: read directly in the source at the baseline commit.
- **Documents report**: stated in the September 2026 records and not re-checked here.
- **Inferred**: reasoned from the above, and said so.
- **Unknown**: no evidence available here.

The criteria use the identifiers of their sources (`LB-…`, `S1-…`, `S005-AC…`) so that older records stay traceable.
The old `docs/` folders are due to be removed, so old documents are cited by path at commit `5737a9b` rather than linked. Two screenshots stay linked where they are: the browser tests write them, so those folders are kept.
The project context, including known drift between documents and code, is in [01 Context](../01-context-and-domain-analysis/README.md).
