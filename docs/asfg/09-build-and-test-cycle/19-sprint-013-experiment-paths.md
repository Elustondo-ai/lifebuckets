# 09: SPRINT-013 phase 1, the experiment code and its paths

Written on 13 December 2026 for 08's page 37 (row T1) and 07's start definition. Pablo made SPRINT-013 one sprint in seven phases; phase 1 runs 06's experiments on deployed dev ([07 page 46](../07-planning/46-sprint-013-pablos-decisions.md)). Planning only: nothing starts and nothing is committed. Paths are checked against e7eb7f9; the full list is in [19-sprint-013-experiment-paths.json](19-sprint-013-experiment-paths.json). 06 owns the experiments and pass rules ([06 pages 17–22](../06-viable-proof-of-concept/17-sprint-013-hybrid-proof-plan.md)).

```mermaid
flowchart LR
    tester["T1 or T2<br/>Firebase sign-in"] --> screen["/proof screen<br/>new, hidden"]
    screen --> routes["/api/proof/*<br/>flag on dev only"]
    routes -->|"read, list, update, checks"| sa["lifebuckets-drive<br/>IAM token, no key"]
    routes -->|"create"| grant["drive.file grant<br/>proof client, KMS store"]
    google_consent["Google consent"] -->|"static callback page, then POST"| grant
    sa --> drive["Drive, Sheets, Docs"]
    grant --> drive
    routes --> logs["One log line per call<br/>no IDs, emails, tokens"]
```
*Figure: phase 1 on dev. The account reads, lists, updates and checks; only creation uses T1's drive.file grant.*

## How it runs
- **Flag.** One server setting, `LIFEBUCKETS_PROOF=on`, set on dev only. When it's off, every `/api/proof/*` route answers 404 and the screen says it isn't available. Deploy and the server's start-up check refuse it for production. Today's Register, Connect and Close code isn't touched in phase 1.
- **Who.** T1 and T2 only, signed in with Firebase as today, through the existing allowlist.
- **Integration account.** `lifebuckets-drive`, by impersonation: the runtime identity calls IAM Credentials `generateAccessToken`. No key and no new dependency.
- **Proof client.** It asks for `openid` and `drive.file` only, with no `email` scope; a grant that includes `drive` is refused. The refresh token sits under SPRINT-012's KMS key in its own `proof_credentials` collection, deleted at cleanup.
- **Callback, settled with 06 (06 page 18):** the client's only redirect is `https://lifebuckets-dev.web.app/proof-callback.html`, a static page served by Hosting. It loads nothing from other sites, sends no referrer, clears the code from the address and POSTs `{code, state}` to `/api/proof/callback`, which accepts POST only. So no code reaches Cloud Run's request log, and ADR-15 is tested under real conditions. No hosting change is needed.
- **Steps.** `POST /api/proof/run` runs one step of 06's A–G, or page 22's C6 and C3. Each Google call writes one log line with 06's fields and no ID, email or token, and the screen shows the same rows. For E, each run also says whether its token was minted on the server after the earlier one expired, and which scopes Google returned. C2's Picker and E4 are removed: Pablo's sprint authorization rules out the Picker and any Google token in the browser.
- **Proof-only switches** (06 pages 20 and 22): withhold one piece of evidence at a time (F4, failing closed); lower the subfolder-scan limit for one step (F6, `folder_too_large`); set a registration aside and restore it (F6, `folder_contains_other`); cut C6 off after its create, so the next run finds the file by its tracked ID (Q12). F6 also answers `folder_nested`, and refuses the next operation on a root moved under another member's root.
- **Create then place (Q12).** C6 runs through one path inside `server/gwi/placement.py`, which no route, service or agent can call directly. It tracks the exact new file ID, moves the file at once, verifies location, owner and permissions, handles partial failures, retries and orphans, and reports success only once the file is in place.
- **Quota headroom.** Every log line names the API and the identity, so each action's calls per minute per identity can be counted. After the session, 11 reads `lifebuckets-drive`'s Sheets per-user quota use in Cloud Monitoring (11 page 28: 60 reads and 60 writes a minute for all tenants together).

## Pablo's four requirements, in the code
1. **One namespace.** The owner check compares Drive permission IDs only: the owner's, as the account sees it, with the member's own from `about.get` under the drive.file grant. The callback validates the ID token's `aud`, `iss` and `exp`, and its `sub` must equal the Google subject in the Admin SDK's `getUser(uid).providerData` (05 page 43). One run shows both clients give T1 the same `sub`; consenting as T2 gets `account_mismatch`. No email enters an identity decision: email only matches the allowlist invitation and is shown on screen (05 page 43). Firebase UIDs are never compared with Google's identifiers.
2. **Overlap both ways.** Refuse a root inside another member's root, or one that contains another member's root, using a `proof_roots` registry.
3. **Fail closed.** A missing field, a 403 or 404, or a timeout answers a refusal, logged with its reason.
4. **Every later step** rechecks the root boundary as the account, with page 16's tested walk.

## Paths for row T1 (shared paths are already in T2, T4 and T5)
| Exists at e7eb7f9, changed | New |
| --- | --- |
| `app/routes.ts`, `app/routes/README.md`, `server/auth.py` + `.md` (the subject lookup) | `server/proof.py` + `.md`; `public/proof-callback.html`; `server/tests/test_proof.py` + `.md`; `server/gwi/folders.py` + `.md` and `server/tests/test_gwi_folders.py` + `.md` (T3 reuses them); `server/gwi/placement.py` + `.md` and `server/tests/test_gwi_placement.py` + `.md` (Q12, used only if C6 runs); `app/routes/proof.tsx` + `.md`; `app/features/proof/{README.md, ProofPanel.tsx, ProofPanel.md, proof.css}`; `app/data/proof.{ts, md, test.ts, test.md}`; `e2e/proof/proof.spec.ts` + `.md` |

**Shared, already in other rows.** T2: `server/gwi/integration.py` and its test (new), `oauth`, `credentials`, `simulated`, `server/app.py`, `test_hosted`, `deploy.py`. T4: the rules test. T5: `vite.config.md` (it documents `public/` files) and `e2e/README.md`.
**Dev settings:** the flag, `LIFEBUCKETS_INTEGRATION_ACCOUNT`, the proof client's ID and redirect, its secret `lifebuckets-hybrid-proof-client-secret` (11 page 29), and the IAM Credentials API enabled.
**Size of phase 1: L to XL, about 7–9 days**, including the dev session with Pablo; about 1 more if C6 runs. About 3 of those days are T2 and T3 work done early, so the sprint counts them once ([page 17](17-sprint-013-feasibility-sizes.md) has the whole sprint).
