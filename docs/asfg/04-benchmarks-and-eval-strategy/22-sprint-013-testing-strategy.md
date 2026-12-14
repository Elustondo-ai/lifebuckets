# SPRINT-013 testing strategy: hybrid Google access (draft)

This page is deliverable 12 of the assignment in 00's note `next-sprint-assignment-hybrid-access.md` (`7df3d41b9421`), requested by 07's [page 44](../07-planning/44-sprint-013-planning-brief.md). It says how the evidence for the [SPRINT-013 criteria](21-sprint-013-criteria.md) is gathered, keeping the evidence ladder of [page 01](01-evaluation-approach.md).
**Status.** Draft, ASFG-04, 13 December 2026. Not reviewed. It uses 05's pages 39 to 47, mainly the [threat model](../05-high-level-design-and-architecture/45-sprint-013-threat-model.md); 03's stories S013-US01 to US20; 11's pages 28 to 31, mainly [page 29](../11-operational-reality-devops-and-user-acceptance/29-sprint-013-test-accounts-and-folders.md) on test accounts; 09's pages 16 and 17; 08's GUI 34 to 36 and its [people test](../08-low-level-design/36-sprint-013-people-test-protocol.md); and 06's proof plan, mainly its [gate](../06-viable-proof-of-concept/21-sprint-013-proof-gate-and-options.md). Nothing here runs before Pablo approves the sprint. Pablo decided on 13 December that the experiments run on the deployed lifebuckets-dev, inside one sprint of seven phases: local runs help development, but only deployed results count, and the sprint ends with the deploy and live test of AC33 and AC22.

```mermaid
flowchart TB
    subgraph before["Before the build"]
        direction LR
        exp["Experiments A to G<br/>deployed dev, T1 and T2"] --> rec["Recorded results<br/>calibrate the fakes"]
    end
    subgraph auto["Every change, no live Google"]
        direction LR
        py["Python<br/>simulated Google"] --> br["Browser<br/>320 px and desktop"] --> sec["Security scans<br/>canary, logs, imports"]
    end
    subgraph dev["On dev, by people"]
        direction LR
        walk["Walkthrough<br/>Pablo, AC22"] --> first["First-time people<br/>AC14 · AC16"] --> mig["Moving the dev grant<br/>11, AC13"]
    end
    before --> auto --> dev
```

*Figure: Three stages of evidence. The live proof comes first and fixes how the simulated Google behaves, the suites guard every change, and people judge on dev.*

## Levels and what each proves

| Level | Who runs it | What only it can show | Criteria |
| --- | --- | --- | --- |
| Proof experiments A to G on the deployed lifebuckets-dev, behind a test path, with the gate of 06 page 21, as AC24 to AC32 on [page 23](23-sprint-013-proof-criteria.md) and the gate AC20 set it | 06 and Pablo, T1 and T2, one session of about half a day | How Google really treats shares, drive.file grants, offline use and revocation | AC03 to AC05, AC07 to AC12, AC19, AC20, AC23 |
| Python with simulated Google | 09, in CI | Routing, root and tenant checks, idempotency, credential storage, Close day | AC02, AC04 to AC13, AC17, AC23 |
| Browser with simulated Google | 09, in CI | The four steps, messages, copy control and the dev-test fixes, at 320 px and on desktop | AC01, AC02, AC06, AC12, AC15, AC34, AC35 |
| Security scans | 09, in CI | No token or code outside the store, no stray Google import, no broad scope | AC07, AC11, AC17 |
| Walkthrough on dev, phases 6 and 7 | Pablo, disposable account, from the URL and instructions | The whole flow with real Google, as screenshots | AC01, AC07, AC11, AC16, AC18, AC22, AC33 |
| People test on dev, 08 page 36 | Pablo observes P1 and P2 | That the steps, the checks in Google and Disconnect make sense without technical knowledge | AC14, AC16 |
| Migration, rehearsed in Python, then the one stored dev grant | 09, then 11 with Pablo | The move off full Drive access, and its recovery; check M | AC13 |

## Test identities and data

- **Accounts, from 11's page 29.** T1 is the test account of Pablo and owns the main folders; T2 is a second consumer account, used for the other tenant. Neither is a Workspace account. SA is the dev integration account. People-test accounts are P1 and P2 (08 page 36). No test account gets full drive, since each such grant uses one of the 100 lifetime users of the project (06 page 20). The accounts of Pablo and the family testers are real users, and are never used.
- **Folders.** LB013-root holds an existing Doc, an existing Sheet, a file made in the Sheets app, and a Nested folder with a Doc. LB013-private is never shared. A shortcut in the root points into it, and a Moved Doc is moved there by hand during F. LB013-T2-root is shared with the same SA for the tenant tests. 06 page 18 adds a viewer-only folder, a folder shared to T1 by someone else, a file added after sharing and a deeper subfolder.
- **Limits.** Pablo creates and operates every account and folder. Agents never sign in to them or type their passwords. Records name folders, never their IDs or the account addresses. No real grant is revoked, and no real share removed, without explicit authorization from Pablo.

## Keeping the simulated Google honest

- Each behavior of the fake cites the experiment record or the Google page it copies. A behavior not yet proven is marked as unproven, and its tests are re-run once 06 records the result.
- The fake has two identities, as 09 plans for `gwi/simulated.py`. The integration account sees only shared folders and cannot create files. The drive.file grant sees only files the app made or was given. Unsharing and revoking are separate events, and app properties stay private to the identity that wrote them until Experiment C says otherwise. A fake that lets every call through proves nothing.

## Security tests

- Tenant isolation gets the strongest tests, because one integration account reaches every folder (05's threats T1 and T2). The negative matrix crosses the cases of Experiment F with both identities, and with every endpoint that takes a file or folder ID, adding the IDs of B. The five binding checks each get a case, the hidden owner email included, and F repeats them live with T1 and T2.
- Canary tokens and codes are searched for in browser storage, cookies, responses and logs. A static scan limits Google clients and credentials to the integration component, keeps delete, trash, sharing and move calls out of it (T11), and finds no listing of the files shared with the integration account (T16). The authorization request is checked against the allowed scopes. The callback page is checked for resources from other sites, its referrer policy and a cleared address. PKCE is tested on dev before anything relies on it.

## Rules

- Passed, failed, skipped and blocked are reported separately, with the revision, environment, fixtures and commands, and with no email address or token. Runs by an agent never count as live evidence. The suite table of AC21 also maps each of 03's stories S013-US01 to US20 to its criteria and tests.
- **People test (AC14, AC16).** 08 page 36 is the protocol: the observer says only the opening words, help ends the task, and Q1 to Q3 and tasks T1 to T3 have expected answers. Sheets and recordings stay outside the repository, and 04 receives a summary per criterion. Pablo sets the pass rule.
- A live run stops at once, as 06 page 18 says, if a call reaches anything outside the test folders, a token, secret, email or file ID appears, the consent shows any other scope, Google asks for verification, or a confirm-only result contradicts Google. The test grant is then revoked, and the run goes back to 05.

## Open points

- Settled: the pass rules and the gate are on 06 pages 19 to 21, and M is recorded only. 06 may still add Pablo's A1 as a variant of C.
- One integration account means every member shares its rate limit (09's risk 7); 11 found it counts as one Sheets user for every tenant, at 60 requests a minute. The walkthrough records any 429 answer. 05 moved the reads and writes of a tracker LifeBuckets created to the token of the member, and AC35 checks both quotas.
- Settled: the dev consent screen is In production and unverified, not in Testing (07, from its pages 40 and 43 and 11's page 26). So the seven-day expiry of refresh tokens does not apply to Experiment E.
