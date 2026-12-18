# SPRINT-013: risks, migration, future backlog and the deliverable map

Status: deliverables 13, 14, 15 and 18, assembled by 07 on 13 December 2026 from the owners' pages on [page 45](45-sprint-013-owner-answers-and-decisions.md). The table at the end maps all 18 deliverables of the assignment to their pages. Planning only.

```mermaid
flowchart LR
    r1["drive.file can't create<br/>in the pasted folder"] -->|"experiment C1"| g{"Gate"}
    r2["one account reaches<br/>every folder"] -->|"F, T15, T16"| g
    r3["old full-drive grant<br/>rides along"] -->|"revoke first, M2"| m["Migration"]
    g --> b["Build"] --> m --> bl["Future backlog:<br/>context, memory, scale"]
```

*Figure: The top risks and where each is caught, before the future work they unlock.*

## Migration and rollback (deliverable 13)

[11 page 30](../11-operational-reality-devops-and-user-acceptance/30-sprint-013-migration-and-rollback.md) and [05 page 43](../05-high-level-design-and-architecture/43-sprint-013-credential-lifecycle.md) give the plan. Dev holds one stored full-drive grant. Steps M0 to M5b:
- revoke the old grant before the new consent;
- share the root with the integration account and re-consent with `drive.file`;
- check that no `drive` scope remains, then end the legacy shares with the runtime identity.

Rollback is traffic back to the last good revision: `00017-g67` with Hosting `2cf8b82ab83b7364` (before `e2c6830`, T19 on `00018-cvm`), `00014-hh7` for the state before the proof was on (secret `:3`; 11 page 22), or `00012-4bl` to undo phase 1 too, which works only while the exposed `:2` secret exists (S4 keeps it until a real Drive connect works on `:3`). Never a full-drive re-consent: Pablo ruled out full-Drive authorization, and a D3 user stays in local mode until Q14 is answered. `drive` leaves the consent screen last, at M5. Each revoke and unshare needs Pablo's yes.

## Dependencies and risks (deliverable 14)

| Risk | Source | How SPRINT-013 meets it |
| --- | --- | --- |
| `drive.file` can't create in a folder the user pasted | 09 risk 1 | Experiment C1 decides. If it fails: C6 under Q12, or the app-made folder, Pablo's choice at the gate. No Picker |
| One integration account reaches every member's folder | 09 risk 2; 05 T15, T16, A2 | Pablo's five checks, `folder_nested`, no listing of shares, negative tests for both identities, a kill switch |
| Tags set by one identity unseen by the other | 09 risk 3 | Experiment C checks it; Firestore IDs in a registry shape |
| The account has no storage quota | 09 risk 4 | The member's grant creates every file; the account only fills and reads |
| D3's tracker outside the root is no longer reached | 09 risk 5 | Q9: the user moves it in or starts a new one |
| The old full-drive grant is kept silently | 09 risk 6 | Revoke first; the server refuses any grant that includes `drive` |
| The share outlives Disconnect | 05 page 43; 09 risk 9 | Q8; the page says so until a check confirms the share is gone |
| Pablo's time for P0 and the gate | 06 page 21 | About half a day in one session, early in the sprint |

## Future backlog (deliverable 15), not in SPRINT-013

- **Context and memory** (05 page 46): change detection, provenance on every statement, tombstones, a retention schedule, and a "What LifeBuckets keeps" page.
- **A reusable integration** (09 page 18): an artifact registry for every file, a workspace facade by kind, Docs create and replace, and find across folders, about 3–5 days. Moving today's fixed IDs into the registry is about M.
- **Scale** (05, A2): cohort integration accounts behind the same interface.
- **Personal context direction:** 02's restatement 3 (Q7), which can wait.
- **Parked from the dev tests:** R5 (the starter's names), R8b (analytics across days) and R9 (planning days ahead).
- **Production:** the hybrid release to production, and Google brand verification (05 page 47). Prerequisites before the four-step flow ships ([11 page 34](../11-operational-reality-devops-and-user-acceptance/34-sprint-013-production-release-preconditions.md), the full list): no Firebase Auth role by design, since the account check reads Google's subject from the verified ID token (05 page 43, after phase 1 row 4 failed closed with `account_mismatch` on 15 December); only if that fails on dev, a custom role with just `firebaseauth.users.get`, never `roles/firebaseauth.viewer`. And S10c, the daily cleanup of unfinished grants. The privacy policy, still due for brand verification (05 pages 33 and 47), names every stored item from 05 page 46, including the Google subject ID kept up to 10 minutes in the callback state. It also says, as the Connect screen does, that LifeBuckets reads files other people put in the member's folder and may send their content to OpenAI (05, 15 December; Q18). **Domain (Pablo, 15 December):** production uses **lifebuckets.ca** (page 46): the home page and privacy policy on it, the domain verified in Search Console, a Firebase Hosting custom domain, and lifebuckets.ca as an authorized domain on the consent screen. Also (google-verification, 05 page 47): move Firebase sign-in's handler to the domain, with `authDomain` set to lifebuckets.ca and `https://lifebuckets.ca/__/auth/handler` as a redirect URI on the sign-in client, since every listed authorized domain must be verified (11 and 09); and put the production Drive callback page (ADR-15) on lifebuckets.ca before submission, because changing a redirect URI restarts brand review. **Order (05 and google-verification, 15 December):** lifebuckets.ca comes first, since the redirect, home page, authorized domains and brand verification all need it; a manual brand review usually takes 2–3 business days; the `authDomain` move is a small item for 09's code and 11's console step, scheduled with the release, not before. Phase 1's finding 13: the consent screen and Google Account show dev's address, not the brand, so brand verification must set the name members see (google-verification with 05).
- **Proof pages out of the production build (09, at 00's request, 15 December):** the production front-end build excludes the hidden `/proof` page (`app/routes.ts` → `routes/proof.tsx`, `app/features/proof/*`, `app/data/proof.ts`) and `public/proof-callback.html`, with a test that the production bundle holds neither. Owner: GUI — React. Before anything from SPRINT-013 reaches production, and not before phase 1's day 2, which needs both on dev. The server side is already closed: since `a938046` (dev revision `00016-jgk`) `server/proof.py` isn't imported unless `LIFEBUCKETS_PROOF=on`, and a test proves it.
- **Zero data retention with OpenAI, for live mode (Pablo, 17 December):** revisit before production. To 05's sixth SPRINT-016 question, "Zero Data Retention with OpenAI?", recommended "not now, revisit before production", Pablo answered "not now". It needs OpenAI's approval; until then, the live-mode privacy line states the 30 days.
- **Regression automation, 04's options 2a and 2b with option 5 (candidate, 15 December; [04 page 25](../04-benchmarks-and-eval-strategy/25-sprint-013-regression-automation-options.md)):** a dev-only job runs about 15 proof rows as T1 and T2 after each dev deploy (2a); a runner drives the dev screens in Chrome profiles Pablo signed in as T1 and T2, never Pablo's main profile, with no custom token (2b, revised); and a test keeps `simulated.py` honest (5). About 5 days for 09 and half a day for 11, plus a dev cloud change; Pablo's time per release falls to about 2 to 5 minutes, or 15 when sharing or revocation code changes. It needs its own criterion and 05's design, and 05 agrees on the next sprint. 05's early limits: it runs only rows that read, edit or create inside the test roots, never revoke, unshare or connect (a revoke ends the test account's whole grant, sign-in included); a keyless invoker with an OIDC token starts it after a deploy, and it runs as the runtime identity, so no new key or token store. If Pablo says yes, it is the next sprint's first item (page 54).
- **Dependency security (candidate, 14 December):** 88 open Dependabot alerts, all npm, mostly dev-only and transitive (11, read-only). Runtime-scope first: react-router, which is in the browser bundle (2 high, 1 medium, including XSS; fixed in 8.5.1); websocket-driver (8, one critical; 0.8.3); re2js (1 high; 2.8.7); @grpc/grpc-js (1 high, 1 low; 1.13.6). SPRINT-013's scope can't widen, so this is a small upgrade item right after SPRINT-013, or the first item of the next sprint, with react-router first. For Pablo's decision through 00.

## The 18 deliverables and their pages

| # | Deliverable | Page |
| --- | --- | --- |
| 1 | Current state | [07 page 48](48-sprint-013-current-state.md) |
| 2–7 | Alternatives, ADRs, the four diagrams | [05 pages 39–44](../05-high-level-design-and-architecture/39-sprint-013-hybrid-access-alternatives.md) |
| 8 | Proof plan | [06 pages 17–21](../06-viable-proof-of-concept/17-sprint-013-hybrid-proof-plan.md) |
| 9 | User stories | [03 pages 22–23](../03-system-model-and-use-cases/22-sprint-013-connect-in-four-steps.md) |
| 10, 12 | Criteria and testing strategy | [04 pages 21–22](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md) |
| 11 | Work breakdown | [08 page 37](../08-low-level-design/37-sprint-013-task-table.md) |
| 13–15 | Migration, risks, backlog | This page |
| 16–17 | Scope, order and owners | [07 page 49](49-sprint-013-scope-order-and-owners.md) |
| 18 | Open decisions | [07 page 45](45-sprint-013-owner-answers-and-decisions.md), with Pablo's answers on [page 46](46-sprint-013-pablos-decisions.md) |
