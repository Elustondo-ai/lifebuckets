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
| Hosting config | `/api/tracker` and `/api/tracker/**` go to the service before the catch-all, and the links database has its own rules. | `firebase.json` |
| Release script | Only the reviewed full commit, on a clean tree, on the target's own branch is accepted: `main` for `prod`, `dev` for `dev`; every other branch is refused, and only `git` runs. The two targets keep their projects, runtime identities, release states, hosts and builds apart. Dev's `provision` uses the key Pablo stored, never reads `.env.local` and never sends a key; dev's first `preflight` tolerates a missing owner while production's refuses it, and `backend` then closes the Assistant with `owner-not-signed-in-yet`. `links` creates the database, grants `roles/datastore.user` with a condition on that database, and deploys its rules alone. `backend` sets both tracker settings. `verify_endpoint` expects 401 from `GET /api/tracker`. | [deploy.md](../../scripts/chatkit/deploy.md) |

```mermaid
flowchart LR
    t["Tests"] -->|"monkeypatch run, cloud, save"| d["deploy.py"]
    t -->|"environment"| c["configured_app"]
    d -.->|"never"| g["gcloud or firebase"]
```

*Figure: Every command the release script would run is recorded by a fake; none reaches the cloud.*

Run with `npm run test:chat`. These tests do not prove the hosted service works; that is AC15.
