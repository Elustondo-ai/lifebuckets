# Release script

[Source: deploy.py](deploy.py) runs the explicit, commit-gated release steps for the Cloud Run service `lifebuckets-chat` and Firebase Hosting. Importing it changes nothing.

```mermaid
flowchart LR
    pre["preflight<br/>(read-only)"] --> prov["provision --execute"] --> back["backend --execute"] --> host["hosting --execute"]
    prov --> l["links: lifebuckets-links database,<br/>conditional grant, its rules"]
```

*Figure: The steps in order. Every mutation step needs `--execute`, the reviewed full commit and a clean tree on the release branch.*

## Command line

`python3 scripts/chatkit/deploy.py <preflight|provision|backend|hosting> --target <dev|prod> --owner-email <owner> [--commit <sha> --execute]`. It exits 1 with "Deployment stopped: …", never echoing command output for secret operations or HTTP bodies.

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

The Dockerfile's `server/*.py` copy already includes `server/tracker.py`. Each Google change still needs Pablo's approval at release (11's page 16). Tests: [test_hosted.md](../../server/tests/test_hosted.md).
