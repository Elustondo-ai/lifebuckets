# Hosted contract tests

[Source: test_hosted.py](test_hosted.py) checks the production configuration and the release script without any cloud command or paid model request.

| Group | What it proves | Collaborators |
| --- | --- | --- |
| Owner gate | The Assistant answers 401 or 403 before reading the body, and a restart loses threads. | [app.py](../app.md), `test_chat` fakes |
| `production` fixture | A valid production environment, with `FirebaseVerifier`, `OpenAIProvider`, `GoogleSheets` and `FirestoreLinkStore` replaced by mocks. | `unittest.mock` |
| Refusals | Wrong project, provider, model, owner, key, emulators, a missing or simulated tracker, or a share address that is not a service account: `configured_app` raises before creating any client. | |
| Dev project | `lifebuckets-dev` passes the same production contract: owner gate, 401 for anonymous tracker requests, and the link store built for that project. | |
| Valid production | The owner gate holds, anonymous `GET /api/tracker` is 401, the simulated routes do not exist, and the store is built for the project. | |
| `local` fixture | Local runs refuse real Google, use the simulated tracker, and use the emulator's `lifebuckets-links` database when the emulator is set. | |
| Hosting config | One `/api/**` rewrite sends every API path to the service before the catch-all (SPRINT-012), and the links database has its own rules. | `firebase.json` |
| Server image | The Dockerfile copies `server/gwi/` and the starter xlsx to the path `drive_setup` reads. | `server/Dockerfile` |
| Drive settings (SPRINT-012) | `provision` enables Cloud KMS, creates the `refresh-tokens` key and the OAuth client secret's container, grants the runtime identity the key and each secret by name only, never adds a secret version or sends a value, and records the key and the newest secret version. `backend` sets all four Drive settings, with the client secret as a Secret Manager reference, or none of them when anything is missing. Only a web client ID is saved. In production, registration and account routes answer anonymous requests 401; Drive routes answer 503 `drive_not_configured` with no Drive settings and 401 with them; the simulated consent page is absent. The hosted build check refuses any `VITE_` setting named for OAuth, a client secret, KMS, tokens, a Picker or Google API key, or Drive. | [deploy.md](../../scripts/chatkit/deploy.md), [check-production.md](../../scripts/check-production.md) |
| Release script | Only the reviewed full commit, on a clean tree, on the target's own branch is accepted: `main` for `prod`, `dev` for `dev`; every other branch is refused, and only `git` runs. The two targets keep their projects, runtime identities, release states, hosts and builds apart. Dev's `provision` uses the key Pablo stored, never reads `.env.local` and never sends a key; dev's first `preflight` tolerates a missing owner while production's refuses it, and `backend` then closes the Assistant with `owner-not-signed-in-yet`. `links` creates the database, grants `roles/datastore.user` with a condition on that database, and deploys its rules alone. `backend` sets both tracker settings. `verify_endpoint` expects 401 from `GET /api/tracker`. | [deploy.md](../../scripts/chatkit/deploy.md) |

```mermaid
flowchart LR
    t["Tests"] -->|"monkeypatch run, cloud, save"| d["deploy.py"]
    t -->|"environment"| c["configured_app"]
    d -.->|"never"| g["gcloud or firebase"]
```

*Figure: Every command the release script would run is recorded by a fake; none reaches the cloud.*

Run with `npm run test:chat`. These tests do not prove the hosted service works; that is AC15.

**SPRINT-013 phase 1.** Production refuses `LIFEBUCKETS_PROOF=on` at start; with the flag off, every `/api/proof` route is absent; the release script sets the proof's settings on dev only (`LIFEBUCKETS_PROOF`, `LIFEBUCKETS_PROOF_UIDS` joined by semicolons, `LIFEBUCKETS_INTEGRATION_ACCOUNT`, `LIFEBUCKETS_PROOF_CLIENT_ID`, the static-page redirect, `LIFEBUCKETS_KMS_KEY` and the secret `lifebuckets-hybrid-proof-client-secret`), refuses malformed values, and refuses them for prod (S013-AC24, AC25). With `server.proof` blocked from importing, a start with the flag missing, `off` or empty still succeeds and serves no proof route, so the experiment's Drive client is never wired in anything that ships (05's page 41 guard).
| Constrained flow | `LIFEBUCKETS_DRIVE_FLOW=constrained` builds a drive.file grant by Google subject, refusing full drive, with no merged grants, and the integration account's token source; legacy is unchanged with no account; a wrong flow value, a missing or malformed account address, or a redirect other than the static page stops the start; the Drive adapter gets the account only in the constrained flow | S013-AC05, AC07; 05's pages 41 and 43 |
| Production refuses the flow | The constrained flow refuses to start on lifebuckets-bd43d and when the runtime reports another project; prod's legacy flow is unchanged; an account of another project is refused | 05's page 41 (32bc918c8178) |
| Released list | `CONSTRAINED_RELEASED_PROJECTS` is dev only, the same in the server and the release script, so the release shows in the diff | 05's page 41 |
| Deploy, constrained | On dev, `backend` sets the flow, this project's account and the static-page redirect; a wrong flow or another project's account is refused; prod refuses it | 05's page 41; 11's page 04 |
