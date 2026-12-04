# Release script

[Source: deploy.py](deploy.py) runs the explicit, commit-gated release steps for the Cloud Run service `lifebuckets-chat` and Firebase Hosting. Importing it changes nothing.

```mermaid
flowchart LR
    pre["preflight<br/>(read-only)"] --> prov["provision --execute"] --> back["backend --execute"] --> host["hosting --execute"]
    prov --> l["links: lifebuckets-links database,<br/>conditional grant, its rules"]
```

*Figure: The steps in order. Every mutation step needs `--execute`, the reviewed full commit and a clean tree on the release branch.*

## Command line

`python3 scripts/chatkit/deploy.py <preflight|provision|backend|hosting> --owner-email <owner> [--commit <sha> --execute]`. It exits 1 with "Deployment stopped: …", never echoing command output for secret operations or HTTP bodies.

## Sprint 006 changes

| Part | Behavior |
| --- | --- |
| `RELEASE_BRANCH` | `codex/sprint-006-screen-fixes` (page 27, fix 6; S006-AC14 restated). `committed_candidate` refuses any other branch, an uncommitted tree or another commit, before any cloud command. |
| `provision` | Also enables the Sheets, Drive and Firestore APIs, then `links`. |
| `links(state)` | Creates the `lifebuckets-links` Firestore database if missing; grants the runtime identity `roles/datastore.user` with the condition `resource.name=="projects/lifebuckets-bd43d/databases/lifebuckets-links"`; deploys `firestore:lifebuckets-links` rules only. |
| `backend` | Sets `LIFEBUCKETS_TRACKER=google` and `LIFEBUCKETS_TRACKER_SHARE_WITH` to the runtime identity's address. |
| `verify_endpoint` | Expects 401 from both the anonymous chat request and `GET /api/tracker`. |

The Dockerfile's `server/*.py` copy already includes `server/tracker.py`. Each Google change still needs Pablo's approval at release (11's page 16). Tests: [test_hosted.md](../../server/tests/test_hosted.md).
