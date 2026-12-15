# Release script

[Source: deploy.py](deploy.py) runs the explicit, commit-gated release steps for the Cloud Run service `lifebuckets-chat` and Firebase Hosting. Importing it changes nothing.

```mermaid
flowchart LR
    pre["preflight<br/>(read-only)"] --> prov["provision --execute"] --> back["backend --execute"] --> host["hosting --execute"]
    prov --> l["links: lifebuckets-links database,<br/>conditional grant, its rules"]
    prov --> d["drive: KMS key and OAuth secret,<br/>each granted by name"]
```

*Figure: The steps in order. Every mutation step needs `--execute`, the reviewed full commit and a clean tree on the release branch.*

## Command line

`python3 scripts/chatkit/deploy.py <preflight|provision|backend|hosting> --target <dev|prod> --owner-email <owner> [--commit <sha> --execute] [--oauth-client-id <id>]`. It exits 1 with "Deployment stopped: …", never echoing command output for secret operations or HTTP bodies.

## Targets (Sprint 007)

`--target` is required. `use_target(name)` points every step at one row; importing the module selects `prod`.

| Target | Project | Released only from | Release state | Build | OpenAI key |
| --- | --- | --- | --- | --- | --- |
| `prod` | `lifebuckets-bd43d` | `main` | `.env.chatkit-release.json` | `npm run build:production` | `provision` adds a secret version from `.env.local`, as before |
| `dev` | `lifebuckets-dev` | `dev` | `.env.chatkit-release.dev.json` | `npm run build:dev` | Pablo stores it in the secret `lifebuckets-chat-openai`; `provision` reads only the enabled version names, never the value, and stops until one exists |

- **Branch rule (S007-AC02, restating S006-AC14):** `committed_candidate` refuses any branch but the target's own, an uncommitted tree or another commit, before any cloud command.
- **Dev's first release (S007-AC05):** before the owner has signed in on dev, `preflight` finds no account and returns no UID; `backend` then sets `CHATKIT_OWNER_UID=owner-not-signed-in-yet`, which matches no Firebase UID, so the Assistant answers 403 to everyone. After the owner's first sign-in, running `backend` again sets their UID. A dev state saved without an owner may gain one; any other owner change is refused. Production still requires an existing enabled owner.
- Both targets keep the same service, repository, secret and database names inside their own project, so nothing is shared between them.

## Sprint 006 changes

| Part | Behavior |
| --- | --- |
| `RELEASE_BRANCH` | Now set per target (above). Originally `main`, by Pablo's decision of 4 December 2026: `main` is production and `dev` is where he tests by hand, so code reaches `main` from `dev` and is released from there. This supersedes the earlier sprint branch names (page 27, fix 6) and S006-AC14 as written; AC14 is to be restated when Sprint 006 closes. `committed_candidate` refuses any other branch, `dev` included, an uncommitted tree or another commit, before any cloud command. |
| `provision` | Also enables the Sheets, Drive and Firestore APIs, then `links`. |
| `links(state)` | Creates the `lifebuckets-links` Firestore database if missing; grants the runtime identity `roles/datastore.user` with the condition `resource.name=="projects/<target project>/databases/lifebuckets-links"`; deploys `firestore:lifebuckets-links` rules only. |
| `backend` | Sets `LIFEBUCKETS_TRACKER=google` and `LIFEBUCKETS_TRACKER_SHARE_WITH` to the runtime identity's address. |
| `verify_endpoint` | Expects 401 from both the anonymous chat request and `GET /api/tracker`. |

## SPRINT-012 changes: Drive under each member's own grant

05's pages 24 and 30 ask for a least-privilege runtime: one KMS key, the links database only, and two secrets.

| Part | Behavior |
| --- | --- |
| `provision` | Also enables Cloud KMS and the Docs API, then `drive`. |
| `drive(state)` | Creates key ring `lifebuckets` and key `refresh-tokens` (symmetric, software, 90-day rotation) in `northamerica-northeast1` if missing, and grants the runtime identity `roles/cloudkms.cryptoKeyEncrypterDecrypter` on that key only. Creates the secret `lifebuckets-oauth-client-secret` if missing and grants `roles/secretmanager.secretAccessor` on it only. Pablo stores the secret's value himself in the console; `drive` reads only enabled version names and records the newest, and says that Drive stays off when there is none. Records the key's full name. |
| `--oauth-client-id` | The target's OAuth web client ID, which Pablo creates in the console (11's page 26). It is not a secret; it is checked against the client ID form and saved in the release state. |
| `backend` | When the state holds the client ID, a secret version and the key, it adds `LIFEBUCKETS_OAUTH_CLIENT_ID`, `LIFEBUCKETS_OAUTH_REDIRECT_URI` (`https://<project>.web.app/api/drive/callback`) and `LIFEBUCKETS_KMS_KEY`, and the secret as `LIFEBUCKETS_OAUTH_CLIENT_SECRET`. Otherwise it sets none of the four and says so, because the server refuses to start with only some of them and answers 503 `drive_not_configured` with none. `--set-env-vars` replaces every setting, so a `backend` run without them turns Drive off even if they were set by hand. |
| `verify_endpoint` | Also expects 401 from an anonymous `GET /api/registration`. |

The server image now also copies `server/gwi/` and the starter xlsx, and Hosting sends every `/api/**` path to the service. The build upload follows `.gcloudignore` and `.dockerignore`, which must also allow `server/gwi/` and the starter; those two files are outside SPRINT-012's paths and wait for approval.

The Dockerfile's `server/*.py` copy already includes `server/tracker.py`. Each Google change still needs Pablo's approval at release (11's page 16). Tests: [test_hosted.md](../../server/tests/test_hosted.md).

**SPRINT-013 phase 1.** `provision` also enables the IAM Credentials API, which Cloud Run uses to impersonate the integration account. `--proof 'uid1;uid2|integration-account|client-id|secret-version'` saves the experiment endpoint's settings for dev, and `--proof off` removes them; `backend` then sets `LIFEBUCKETS_PROOF=on`, the test uids, `LIFEBUCKETS_INTEGRATION_ACCOUNT`, `LIFEBUCKETS_PROOF_CLIENT_ID`, the redirect `https://lifebuckets-dev.web.app/proof-callback.html`, `LIFEBUCKETS_KMS_KEY` and the secret `lifebuckets-hybrid-proof-client-secret`, which Pablo enters. Prod refuses them. A push deploys only the image and keeps these settings; a manual backend run sets them again, so they aren't lost.

**SPRINT-013's constrained flow (05's page 41, 32bc918c8178).** With `driveFlow: "constrained"` and `integrationAccount` in the state, `backend` also sets `LIFEBUCKETS_DRIVE_FLOW=constrained`, the integration account and the redirect `https://<project>.web.app/drive-callback.html`. The account must belong to the target's own project (ADR-11), and the proof and the flow must name the same one. `CONSTRAINED_RELEASED_PROJECTS` lists where the flow may run, dev only, and the target prod refuses it. The server keeps the same list and is the guard that holds, since Cloud Run settings can be changed outside this script; a test keeps the two lists equal. Pablo's release adds `lifebuckets-bd43d` in one reviewed commit. Setting the flow on dev is 11's step, with Pablo's yes.
