# What a review record and a disposition record contain

The pre-ASFG project defined two records for closing a change. The reviewer writes a review record with evidence and a recommendation.
The owner's decision goes into a disposition record, along with what that decision does and does not authorize.
Neither record was ever filled in for a LifeBuckets sprint. This page keeps their content as guidance for the next review.

```mermaid
flowchart LR
    subgraph review["Review record: written by the reviewer"]
        direction TB
        who["Identity, and independence<br/>from the implementation"]
        what["Exact scope, revision<br/>and artifact links"]
        find["Findings by severity, with<br/>evidence and failure mode"]
        repro["Checks reproduced, and checks<br/>relying on implementer evidence"]
        rec["Recommendation"]
        who --> what --> find --> repro --> rec
    end
    subgraph disp["Disposition record: the owner's decision"]
        direction TB
        dec["The actual decision<br/>and where it was given"]
        each["Each blocker, condition<br/>and accepted risk"]
        fix["Corrections and<br/>follow-up owners"]
        auth["Actions now authorized,<br/>with their targets"]
        notyet["Actions still not authorized"]
        dec --> each --> fix --> auth --> notyet
    end
    review -->|"recommendation"| disp
```

*Figure: The review ends in a recommendation, and the owner's disposition answers it. An agent writes the decision down only after the owner gives it.*

## The review record

It assesses scope, correctness, tests, security, interface contracts and documentation against the exact revision under review.
The recommendation is one of ACCEPT, ACCEPT WITH CONDITIONS, CHANGES REQUIRED, REJECT or BLOCKED. "No findings" is a valid result.
A recommendation is not acceptance and grants no release authority.
Under ASFG the reviewer also applies the [documentation review criteria](../../../asfg/00-governance/docs/documentation-review.md). A reviewer who helped build the change says so, and its evidence does not count as independent.

## The disposition record

The decision stays empty until the owner actually gives it; an agent never invents one.
Acceptance does not silently authorize anything else. Commits, pushes, merges, rebases, amendments and branch deletion remain the owner's actions.
Listing the actions still unauthorized keeps a later agent from reading more into the decision than was given.

## Proposed use under ASFG

- **Proposal:** save each sprint's records in this folder as `sprint-NNN-review.md` and `sprint-NNN-disposition.md`, and link them from the Stage 07 sprint record.
- Approval references from the old formats do not apply. Under ASFG, a commit or file name is not approval, and reviewer initials stay retired.
- A disposition documents what the owner decided; it does not replace any separate ASFG approval step.

## Sources

Old paths are at commit `5737a9b`; each link opens that commit.

- [`docs/templates/review.md`][review] and [`docs/templates/disposition.md`][disposition], migrated as guidance rather than blank forms.
- [`docs/templates/README.md`][templates], whose rules on approval and initials are discussed above.

[review]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/templates/review.md
[disposition]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/templates/disposition.md
[templates]: https://github.com/Elustondo-ai/lifebuckets/blob/5737a9b754eac012f900eb84af86a12164168cab/docs/templates/README.md
