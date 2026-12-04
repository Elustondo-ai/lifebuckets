# Sprint 006 deployment checklist

This checklist prepares the production release of SPRINT-006, "Google Drive access", for Pablo's hosted check (S006-AC10). Pablo asked for it on 30 November 2026. It is documentation only: nothing has been built, set up in Google or deployed for it, and no cloud service was contacted to write it.

**Baseline.** Branch `codex/sprint-006-google-drive-access` at `c64efe1`, with other stages' uncommitted alignment pages, read on 30 November 2026. No Sprint 006 code exists, so every step that names code describes 08's specification, not something built.
**Status.** ASFG-11 (Operations) proposes it for review; nobody has reviewed or approved it. Every Google or cloud change needs Pablo's explicit approval at the time.

```mermaid
flowchart TB
    spike["06 spike, run locally by Pablo"]
    build["Readiness, then 09 builds<br/>08's tasks T01 to T16"]
    review["10 reviews the release commit"]
    look["Read-only look at production"]
    b5["B5 Google production setup"]
    rel["Release steps"]
    ac10["Pablo's hosted check, AC10"]
    rb["Rollback and cleanup"]
    spike --> build --> review --> look --> b5 --> rel --> ac10
    rel -. "stop condition" .-> rb
    ac10 -. "stop condition" .-> rb
    classDef ops fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class look,b5,rel,ac10,rb ops
```

*Figure: Where deployment sits in the sprint. Blue steps are covered by this checklist, and each needs Pablo's approval.*

## Pages

| Page | What it covers |
| --- | --- |
| [Production Google setup (B5)](11-sprint-006-google-production-setup.md) | Console steps in order, what the spike covers, and Google behavior not verified |
| [Release steps](12-sprint-006-release-steps.md) | The `deploy.py` branch change (AC11), secret bindings, step order and the preflight |
| [Hosted check record](13-sprint-006-hosted-check-record.md) | What AC10's record must hold: commit, revision, Hosting release, date, device, browser and screenshots |
| [Rollback and cleanup](14-sprint-006-rollback-and-cleanup.md) | Undoing Hosting and the backend, and what to revoke or delete |
| [Approvals and the read-only look](15-sprint-006-approvals-and-read-only-look.md) | Thirteen approvals, one line each, and the inspection to authorize first |

## Limits that still apply

- **Live state.** Owner screenshots from 30 November show production in use, but the serving release, backend, rules and billing are unverified ([two deployment limits](README.md#two-deployment-limits)). So the read-only look comes before any change.
- **Release branch.** `deploy.py` refuses every branch except Sprint 004's until T14 adds `RELEASE_BRANCH` (AC11).
- **Missing commits.** The R1 to R4 commits are not in this repository, so the Sprint 006 release commit must be pushed and kept.

## Handoffs

| To | Proposal |
| --- | --- |
| 08 and 09 | T14: with a fresh release state, `provision` re-adds the OpenAI key; decide whether it should reuse the existing version. Pin the client secret's version in `--set-secrets`. |
| 05 | Add the Drive API to the B5 list, as 06 asked. Consider whether publishing "In production" widens who reaches Google sign-in (unverified). |
| 07 | H1 is this checklist. Add the read-only look before H3. H2 and H3 stay with Pablo. |
| 04 | D30's log line and AC13's restart need a Cloud Logging read, which is approval 11. |
| 06 | Report spike results that change B5, especially P1, P2 and P5a. |

Sources: 04's [criteria](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md) and [methods](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md); 05's pages [11](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md), [12](../05-high-level-design-and-architecture/12-sprint-006-oauth-and-revocation.md), [13](../05-high-level-design-and-architecture/13-sprint-006-commitments-traced.md) and [15](../05-high-level-design-and-architecture/15-sprint-006-correction-round.md); 06's [setup](../06-viable-proof-of-concept/09-sprint-006-spike-setup.md) and [run guide](../06-viable-proof-of-concept/10-sprint-006-spike-run-guide.md); 08's pages [17](../08-low-level-design/17-drive-simulated-google-and-settings.md), [19](../08-low-level-design/19-sprint-006-taxonomy-and-release.md) and [22](../08-low-level-design/22-sprint-006-tasks.md); 07's [gates](../07-planning/17-sprint-006-sequence-and-gates.md).
