# How a LifeBuckets change is reviewed and released

The pre-ASFG records define review and release as a chain of separate steps, each owned by a different party.
The implementing agent checks its own work, an independent reviewer reproduces and judges it, and the owner decides.
This page restates those rules for ASFG. It is a proposal drawn from the old records, not an approved policy.

```mermaid
flowchart TB
    subgraph impl["Implementing agent"]
        checks["Runs the gate: typecheck,<br/>unit, rules, browser tests"]
        handoff["Hands over scope, test report<br/>and reproduction steps"]
    end
    subgraph rev["Independent reviewer"]
        repro["Reproduces the full gate"]
        rec["Findings and recommendation"]
    end
    subgraph own["Owner"]
        disp["Disposition"]
        merge["Merge into dev"]
        deploy["Deployment"]
        promote["Promotion to main"]
    end
    checks --> handoff --> repro --> rec --> disp
    handoff -.->|"no reviewer available:<br/>review stays pending"| disp
    disp -->|"separate decision"| merge
    disp -->|"separate decision"| deploy
    merge -->|"separate decision"| promote
```

*Figure: Who produces what. The dashed path is what the rules allow when no independent reviewer exists. Sprints 002 to 005 all reached production without an independent review, as the [release history](02-release-history-by-sprint.md) shows.*

## Rules in the old records

1. Implementer checks are never labelled independent. A reviewer who also built the change must say so ([verification tasks][tasks]).
2. An independent reviewer reproduces the end-to-end run and lists which checks still rely on the implementer's evidence ([test strategy][strategy], [review format][review]).
3. If no reviewer is available, the review is marked pending and the reviewer gets concrete reproduction steps ([verification tasks][tasks]).
4. A recommendation is not acceptance, and "no findings" is a valid result ([review format][review]).
5. Integration into `dev`, deployment and promotion to `main` are distinct decisions ([old index][index]). Commits, pushes, merges and branch deletion are the owner's actions ([disposition format][disposition]).
6. Release preparation needs a declared target and an independent review; deployment is authorized separately ([roadmap][roadmap]).
7. A sprint closes by linking its review and disposition, linking any deployment, and recording the merge into `dev` and branch cleanup ([sprint registry][registry]).

## What changes under ASFG

- The old formats said to record approval "by commit". Under ASFG a commit, a file name or a status label is not approval. Human acceptance needs an explicit decision on an exact state ([documentation standard](../../../asfg/00-governance/docs/documentation-standard.md)).
- Reviewer initials stay retired, as the [adaptation record][adaptation] already decided.
- Review records now belong in this folder. The old formats pointed to `docs/10-review-and-release/`, a folder that does not exist in this repository.
- ASFG-10 evaluates and recommends. It does not repair the code it reviews, approve, or release ([role contract](../../../asfg/10-document-review-and-release/types/contract.md)).

Old sources are linked at commit `5737a9b`; [Sources](09-sources.md) gives each path and where its content lives now.

[tasks]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/sprint-001-read-only-life-map/08-verification-tasks.md
[strategy]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md
[review]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/templates/review.md
[disposition]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/templates/disposition.md
[index]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/10-qa-review/README.md
[roadmap]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/roadmap.md
[registry]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/07-planning/sprints/README.md
[adaptation]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/reference/methodology-adaptation.md
