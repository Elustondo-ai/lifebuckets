# LifeBuckets operations

This folder covers how LifeBuckets runs outside a developer's computer. It describes the personal production environment and the releases made to it in September 2026, then how to release and roll back safely. It also separates what was checked live from what the owner still had to check, and lists the operational risks open today.

**Baseline.** Sources were read at commit `5737a9b` on branch `asfg/team/001` on 30 November 2026. Nothing was deployed, built, run or inspected live for this work. **Status.** ASFG-11 (Operations) proposes these pages, migrated from the old records, for review. No human has reviewed or accepted them.

## Two deployment limits

- **What is running today has not been verified.** Four historical deployments are documented, R1 to R4, the last on 13 September 2026. **Owner reports:** at 17:50 local time on 30 November 2026, Pablo's phone screenshots of `lifebuckets-bd43d.web.app` showed the Google sign-in screen, then the owner's life map signed in, with an "Assistant ↗" link. So personal production is still in use, Google sign-in works, and the served web app has the Assistant link, which first shipped in R3 (**inferred**: R3 or a later release is serving). Nobody has inspected the project itself, so the build and Hosting release, the chat backend, rules, billing and whether R4 is serving remain unknown.
- **The backend release script still requires the old Sprint 004 branch.** [`scripts/chatkit/deploy.py`](../../../scripts/chatkit/deploy.py) (line 71) refuses its provision, backend and hosting steps unless the current branch is `codex/sprint-004-chatkit-poc`. Only the read-only preflight runs on other branches. So the documented backend release cannot be followed from any current branch without a code change, and how R4's backend was released is unexplained.

```mermaid
flowchart LR
    env["01 Environment<br/>where it runs"]
    proc["03 Release procedure<br/>how to ship"]
    safe["04 Safeguards<br/>rules every release keeps"]
    rel["02 Release history<br/>what was shipped"]
    back["05 Rollback<br/>how to undo"]
    acc["06 Live checks<br/>what was observed"]
    risk["07 Risks<br/>what is open"]
    env --> rel
    safe --> proc
    proc --> rel
    rel --> back
    rel --> acc
    acc --> risk
    back --> risk
```

*Figure: How the pages build on each other, from the environment to today's open risks.*

## Reading order

| Page | What it answers |
| --- | --- |
| [Personal production environment](01-production-environment.md) | What production consists of, its data and access rules, and how testing stays apart from it |
| [Release history](02-release-history.md) and [release procedure](03-release-procedure.md) | The four September 2026 releases and their identities, and how a web app release and an Assistant release are carried out |
| [Release safeguards](04-release-safeguards.md) | The rules every production change keeps, from decisions before provisioning to checks after publishing |
| [Rollback and recovery](05-rollback-and-recovery.md) | How to undo a release without touching personal data |
| [Live checks and acceptance](06-acceptance-evidence.md) | What was observed in production and what the owner still had to check |
| [Operational risks](07-operational-risks.md) | What could go wrong now, and proposed responses |
| [Migration record](08-migration-record.md) | What came from the old folders and what was left |
| [Open questions and handoffs](09-open-questions-and-handoffs.md) | Questions for Pablo and proposals for other stages |
| [Sprint 006 deployment checklist](10-sprint-006-deployment-checklist.md) | Superseded on 1 December 2026 by page 16, when Pablo closed the Drive sprint unfinished. Pages 10 to 15 stay as history |
| [Sprint 006 tracker release](16-sprint-006-tracker-release.md) and [screen-fix release](17-sprint-006-screen-fix-release.md) | Release 1 of 2 December 2026 (steps, rollback, the AC15 record), and the screen-fix release-state decision with the hosted checks for AC16 to AC19 (proposed; not run) |
| [Push-to-deploy plan (superseded)](18-push-to-deploy.md) | The 6 December plan and Pablo's decision that a push is the approval. Superseded by page 20 on 8 December 2026 |
| [Sprint 007 dev release 1](19-sprint-007-dev-release-1.md) | LifeBuckets Dev live on 8 December 2026: revision, Hosting release, checks, the IAM retry, the network block on the MacBook Air, and what's still open |
| [Push-to-deploy: GitHub to Google Cloud and Firebase](20-push-to-deploy-runbook.md) | The single current CI/CD guide, in [eight pages](20-push-to-deploy/): set it up from scratch in any project, with the keyless website deploy, every role, the checks, rollback and lessons. Dev: PASS on 8 December 2026. Production: deferred by Pablo |
| [Browser testing with Claude in Chrome](21-browser-testing-with-claude-in-chrome.md) | Recommended setup: install and pair the official extension so an agent can run hosted checks in the owner's signed-in Chrome; what it can and can't check, rules, a check script, and the first results |
| [Dev releases by push](22-dev-push-releases.md) | Every push-to-deploy release of LifeBuckets Dev since 9 December 2026: build, revision, workflow run and Hosting release per commit, up to `99c9a36` (Sprint 010 GUI v2.1), with checks and rollback |
| SPRINT-012 operations: [consent screen and client](23-sprint-012-oauth-consent-and-client.md), [test accounts and the first close](24-sprint-012-test-accounts-and-first-close.md); [Sprint 010 dev use](25-sprint-010-dev-use-record.md); [dev setup for `drive`](26-sprint-012-dev-oauth-setup.md) and [its commands](27-sprint-012-dev-setup-commands.md) | Answers to 07's page 42 for `drive.file` OAuth (D2), the disposable accounts, and Pablo's real tracker under D3. Page 26 is the current ordered dev setup for the full `drive` scope and server code flow. Proposed; nothing changed. Plus the record of Pablo's 10–11 December dev use against AC14 and AC33 (not met) |
| SPRINT-013 operations: [integration identity and consent](28-sprint-013-integration-identity-and-consent.md), [test accounts and folders](29-sprint-013-test-accounts-and-folders.md), [migration and rollback](30-sprint-013-migration-and-rollback.md), [F5: codes in logs](31-sprint-013-oauth-codes-in-logs.md), [manual setup before start](32-sprint-013-manual-setup-before-start.md), [phase 2 gate evidence](33-sprint-013-phase-2-gate-evidence.md), [production release preconditions](34-sprint-013-production-release-preconditions.md) | 11's answers to 07's page 44 for the hybrid model on dev: a keyless `lifebuckets-drive` used by impersonation, `drive.file` only on the consent screen, test accounts T1 and T2, the move of the one stored full-drive grant, and F5. Planning only; nothing changed |
| [Methodology drafts](methodology-drafts/README.md) | General stage 11 guides for any project (cloud environments, push-to-deploy, browser acceptance testing), waiting for ASFG Admin to install them in `asfg/11-…/docs/` |

## How to read the claims

- **Records report**: stated in the September 2026 records and not re-checked. Every cloud fact falls here. **Code shows**: read directly in the source at the baseline commit.
- **Owner reports**: seen by Pablo and shared with the team, not inspected by Operations, such as the screenshots of 30 November 2026. **Inferred**: reasoned from the above, and said so where it appears. **Unknown**: no evidence available, including what is live today.

Past releases are history, not the current live state. Old sources are cited by path at commit `5737a9b`, because the old folders may be deleted; read one with `git show 5737a9b:<path>`. Evidence files the pages rely on are copied into `evidence/`, starting with the [R1 build log](evidence/r1-2026-09-11/build.log.txt).
