# Sprint 006 alignment brief, part 2: questions, constraints and sources

This continues the [SPRINT-006 alignment brief](13-sprint-006-alignment-brief.md). All four reviewers receive both pages; each answers its own question and the shared scope question below.

```mermaid
flowchart LR
    brief["Same brief<br/>pages 13 and 14"]
    r02["02 report<br/>in 02-purpose/"]
    r03["03 report<br/>in 03-system-model-and-use-cases/"]
    r04["04 report<br/>in 04-benchmarks-and-eval-strategy/"]
    r05["05 report<br/>in 05-high-level-design-and-architecture/"]
    co["Coordinator reconciles;<br/>07 records coverage"]
    brief --> r02 & r03 & r04 & r05
    r02 & r03 & r04 & r05 --> co
```

*Figure: Each reviewer saves its first-pass report in its own folder; nobody writes in another stage's folder.*

## One question per reviewer

| Stage | Question for SPRINT-006 | Suggested report |
| --- | --- | --- |
| 02 Purpose | Why does this change matter to the owner, what outcome does it deliver, and which constraints and non-goals must every commitment respect? Confirm or reject Planning's proposed exclusions: no Drive writes and no Assistant use of Drive content. | `docs/asfg/02-purpose/06-sprint-006-alignment-review.md` |
| 03 Use Cases | Who does what and what does the owner observe? Supply the missing Drive use case (B2): connect, approve, read, refused read, disconnect and revoked at Google, including what the owner can approve and what they see after a read. | `docs/asfg/03-system-model-and-use-cases/13-sprint-006-alignment-review.md` |
| 04 Benchmarks | How is each commitment shown to hold? Adopt or revise AC01 to AC10 (B4) with methods and observations: simulated Google tests, a credential leak scan and a hosted evidence protocol. Say whether S006-RELEASE-BRANCH and S006-COMPANIONS need criteria. | `docs/asfg/04-benchmarks-and-eval-strategy/10-sprint-006-alignment-review.md` |
| 05 Architecture | How does the design deliver the commitments (B3)? Cover responsibilities, interfaces, data flow, the OAuth flow and minimum scope, where credentials and approvals are stored, revocation, and alternatives. Confirm or replace the assumption that Drive endpoints join the existing Python server under `/api/drive`. | `docs/asfg/05-high-level-design-and-architecture/10-sprint-006-alignment-review.md` |

Use the next free number if a folder has changed since this brief was written.

## Could a smaller scope meet every commitment?

Pablo remarked "I think there is too much coding, but yes, please." Every reviewer also answers, from its own stage: would a smaller design and scope still meet every commitment ID, and which of the 36 paths could go?
05 Architecture should answer in most detail, for example by naming any new directory, route or tooling change the design does not need.
Reviewers only propose. Any change to the scope stays Pablo's decision through sprint start.

## Constraints every review must respect

- **One owner.** In production the Python server admits only the configured owner, and 02's constraint is that a life map is personal.
- **Existing request path.** Hosting rewrites `/api/chatkit` to one Cloud Run Python service, which verifies the Firebase ID token itself. The offline shell never caches `/api/` traffic.
- **Data and test isolation.** Firestore denies every browser write and every unknown path. Local and test runs refuse live projects and use emulators.
- **Release tooling.** `scripts/chatkit/deploy.py` refuses any branch except `codex/sprint-004-chatkit-poc`.
- **Gates.** Implementation may touch only the 36 scope paths. Google OAuth setup, cloud changes and production deployment each need Pablo's separate approval, and Sheets sync belongs to Sprint 007.

## Sources

| Path | SHA-256 at `0ec542d` (first 12) | Why it matters |
| --- | --- | --- |
| `docs/asfg/07-planning/08-sprint-006-proposal.md` to `12-sprint-006-alignment.md` | `5d662f6a6361`, `0c91e12fb374`, `d74d2255010a`, `6258d2911672`, `747cb14e0793` | The proposal: definition, scope, drafts, blockers B1 to B9 and alignment needs |
| `docs/asfg/07-planning/04-product-backlog.md` | `5027d8627042` | The candidate's outcome and definition, quoted from `docs/07-planning/backlog.md` at `5737a9b` |
| `docs/asfg/02-purpose/02-outcomes-and-boundaries.md`, `03-acceptance-questions.md` | `e0c42cd126d4`, `1c12dab66a53` | Outcomes, constraints, D2 as it stood; 02 is updating both now |
| `docs/asfg/03-system-model-and-use-cases/02-use-cases.md`, `12-open-questions-and-handoffs.md` | `147f34c1e517`, `958bf2acde0d` | Use cases UC-01 to UC-09; the Drive use-case gap |
| `docs/asfg/04-benchmarks-and-eval-strategy/07-deferred-evaluations.md` | `9abf2660352b` | 04's rule that criteria are written there first |
| `docs/asfg/05-high-level-design-and-architecture/03-assistant-chat-path.md`, `04-deployment-and-environments.md` | `b6e524c767b4`, `b19a3768afcd` | The existing request path and deployment |
| `docs/asfg/01-context-and-domain-analysis/13-how-the-owner-works-today.md` | `e3237339e5f7` | How the owner already uses Drive folders |
| `docs/asfg/11-operational-reality-devops-and-user-acceptance/01-production-environment.md` | `a01469df4ce1` | Production project, region and secrets |
| `server/app.py`, `server/auth.py`, `firebase.json`, `scripts/chatkit/deploy.py` | `d884fb760796`, `6d601d7561ef`, `dbe1abf6a9d5`, `4a7cdfed2a00` | The code the commitments change |

When Planning checked at 21:44 UTC, every source above matched the commit in the working tree, except the two 02 files, which 02 is editing to record D2.
