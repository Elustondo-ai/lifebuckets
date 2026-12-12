# LifeBuckets review and release

LifeBuckets is a personal web application for looking after one's life as a map of categories and "luckets", with a GPT Assistant. Its owner, Pablo, uses it and makes the release decisions.
This folder explains how a LifeBuckets change is meant to be reviewed and released, and what the September 2026 sprints actually went through.
A review produces findings and a recommendation. Only the owner accepts a change, merges it or authorizes a release.

```mermaid
flowchart TB
    build["Implementer checks<br/>09 Build and Test"] --> review["Independent review<br/>findings and recommendation"]
    review --> owner["Owner disposition"]
    owner -->|"separate decision"| dev["Merge into dev"]
    owner -->|"separate decision"| live["Deployment<br/>11 Operations"]
    dev -->|"separate decision"| main["Promotion to main"]
```

*Figure: The path a change is meant to follow. Each step after the owner's disposition needs its own decision. [How review and release work](01-how-review-and-release-work.md) explains the rules.*

**Baseline.** Migrated on 30 November 2026 from the pre-ASFG records at commit `5737a9b` on branch `asfg/team/001`. Nothing was built, run, deployed or independently reviewed for this migration.
**Status.** Proposed by ASFG-10 (Review and Release). No human has reviewed or accepted these documents. Old statuses are reported as they were written; old approvals do not carry over.

## Reading order

| Document | What it answers |
| --- | --- |
| [How review and release work](01-how-review-and-release-work.md) | Who checks, who reviews, who decides, and which decisions stay separate |
| [Release history by sprint](02-release-history-by-sprint.md) | How far each of Sprints 001–005 got, from checks to production |
| [Sprint 001 review handoff](03-sprint-001-review-handoff.md) | The independent review that is still pending, and what it must check |
| [Sprint 003 release record](04-sprint-003-release-record.md) | A release made after the owner's visual review, without independent review |
| [Sprint 004 review record](05-sprint-004-review-record.md) | Owner acceptance for dev integration, with the implementing agent as reviewer |
| [Sprint 006 review](sprint-006-review.md) | The tracker-sheet implementation reviewed before commit: verdict and findings |
| [Sprint 006 review evidence](sprint-006-review-evidence.md) | The suite re-runs, security checks and limits behind that review |
| [Sprint 006 screen fixes review](sprint-006-screen-fixes-review.md) | The six screen fixes reviewed before commit: verdict, findings and 00's five concerns |
| [Screen fixes review evidence](sprint-006-screen-fixes-review-evidence.md) | The suite runs, service-worker probes and limits behind that review |
| [Sprint 010 R1 review](sprint-010-r1-review.md) | GUI v2.0 and v2.1 reviewed before the merge into dev: verdict and findings |
| [Sprint 010 R1 criteria](sprint-010-r1-criteria.md) | Each of the 31 SPRINT-010 criteria graded, with evidence and gap |
| [Sprint 010 R1 evidence](sprint-010-r1-evidence.md) | The repeated suites and their logs, how the code was read, and the limits |
| [Sprint 010 R2 re-check](sprint-010-r2-recheck.md) | The R1 fixes re-checked, the eight failed criteria re-graded, and the merge verdict |
| [SPRINT-012 review evidence needs](sprint-012-review-evidence-needs.md) | What 10 will need to review registration, Drive OAuth, the close copy and Close account |
| [Review and disposition records](06-review-and-disposition-records.md) | What a review record and an owner's disposition record contain |
| [Migration notes](07-migration-notes.md) | Where each old record went, and what was skipped and why |
| [Handoffs and open questions](08-handoffs-and-open-questions.md) | Findings for other stages, and decisions only the owner can make |
| [Sources](09-sources.md) | Every old file these documents cite, by path and commit, and where its content lives now |

## How claims are labeled

- **The record states**: written in an old record and not re-checked here.
- **Inferred**: reasoned from the records, and said so where it appears.
- **Unknown**: no evidence available here.

The old records were kept in `docs/10-qa-review/`, which is due to be deleted. Each old source is cited by its path at commit `5737a9b`, and [Sources](09-sources.md) lists them all.
For the project's wider setting, see the [01 Context package](../01-context-and-domain-analysis/README.md).
