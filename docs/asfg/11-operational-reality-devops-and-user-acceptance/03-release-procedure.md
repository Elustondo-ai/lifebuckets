# How a release reaches production

Two release paths were used in September 2026. A **web app release** publishes only Firebase Hosting. An **Assistant release** also builds and deploys the chat backend on Cloud Run before publishing Hosting.
This page explains both paths as the records describe them and as the release code at commit `5737a9b` implements them. It is a procedure, not a permission: every production release needs Pablo's explicit request, and agents do not commit, push or merge.

```mermaid
flowchart TB
    ask(["Pablo explicitly requests a release"])
    gate{"Committed<br/>and clean?"}
    stop(["Stop"])
    kind{"Backend<br/>changed?"}
    build["npm run build:production<br/>refuses a wrong project or missing keys"]
    save["Record the current Hosting release"]
    fb["firebase deploy --only hosting<br/>--project lifebuckets-bd43d"]
    pf["deploy.py preflight<br/>reads project, billing, owner"]
    prov["deploy.py provision<br/>with --execute:<br/>APIs, registry, identity, secret"]
    be["deploy.py backend<br/>with --execute: Cloud Build,<br/>deploy by digest, health and 401"]
    ho["deploy.py hosting<br/>with --execute: build,<br/>save prior release, publish"]
    live["Live smoke checks, then owner checks"]
    rec["Record identities and actual results"]
    ask --> gate
    gate -->|no| stop
    gate -->|yes| kind
    kind -->|no| build --> save --> fb --> live
    kind -->|yes| pf --> prov --> be --> ho --> live
    live --> rec
```

*Figure: The two release paths. The left path follows the Sprint 003 release note (`docs/10-qa-review/sprint-003-release.md` at `5737a9b`); the right path is the four steps of [`deploy.py`](../../../scripts/chatkit/deploy.py).*

## Web app release

Build with `npm run build:production`. **Code shows** that [`check-production.mjs`](../../../scripts/check-production.mjs) stops the build unless the target is `lifebuckets-bd43d`, the auth domain is approved, a sign-in method is chosen and a registered ChatKit domain key is present. Record the current Hosting release, deploy Hosting only with the explicit project, then confirm that the live files match the build and that owner sign-in still works.

## Assistant release with `deploy.py`

The command is `server/.venv/bin/python scripts/chatkit/deploy.py STEP --owner-email <owner>`. `preflight` only reads. **Code shows** that the other steps refuse to run without `--execute` and `--commit <full SHA>`. The SHA must equal `HEAD`, the tree must be clean, and the branch must be exactly `codex/sprint-004-chatkit-poc`, which is now out of date ([risks](07-operational-risks.md)).

- `provision` enables Cloud Run, Cloud Build, Artifact Registry and Secret Manager. It creates the registry, runtime identity and secret if absent, and copies the key from the ignored `.env.local` once.
- `backend` builds in Cloud Build and deploys by image digest: 0 to 1 instances, concurrency 8, 1 CPU, 512 MiB, 60-second timeout. It stops unless health returns `openai/temporary` and an anonymous chat returns 401.
- `hosting` requires Node 24, builds, saves the prior Hosting release, publishes, then repeats the health and 401 checks through Hosting.
- Release state goes to the ignored `.env.chatkit-release.json` (mode 600): candidate, owner UID, secret version, build, image, revision, prior traffic and prior Hosting release, never the key. Keep it for retries and rollback. The script refuses a state file from another candidate.

Prerequisites from the hosted runbook (`docs/09-engineering/sprint-004/hosted-runbook.md` at `5737a9b`): Pablo enables billing on the intended account; the public ChatKit domain key is registered separately on OpenAI's platform and placed in the ignored `.env.hosted`; permission denials stop the release, and no broad roles are granted on speculation.

## What every release record captures

Taken from the old deployment record template (`docs/templates/deployment.md` at `5737a9b`):

1. The explicit authorization and the environment it applies to.
2. Target identity, source revision and artifact identity.
3. Preflight results and the rollback plan.
4. The actual command, operator and time.
5. The observed result and release identities.
6. Live smoke checks, with evidence.
7. Failures, rollback actions and remaining limits.
