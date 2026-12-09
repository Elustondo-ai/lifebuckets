# 8. LifeBuckets record

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 8 of 8. This is what exists in Google Cloud and GitHub as of 8 December 2026. It holds no emails, user IDs, keys or secret values.

## Dev (`lifebuckets-dev`): live

| Item | Value |
| --- | --- |
| Cloud Build trigger | `39912c47-e207-4bdc-979d-e9d3e57dad2c`, branch `^dev$`, `server/Dockerfile`, context fixed to the repository root. It runs as the default compute SA. |
| Backend revisions | `00003-xt7`, the first one from the trigger, on 8 December. `00004-cht`, the trial push, took 100% on 9 December at 02:24 UTC. |
| Keyless sign-in | Pool `github`, provider `lifebuckets`. The condition is repository ID `1445137531` and `refs/heads/dev`. |
| Deploy identity | `github-hosting-deploy`, with `firebasehosting.admin` and `serviceusage.serviceUsageConsumer` on the project, and `run.viewer` on `lifebuckets-chat` only. The repository's principal set has `workloadIdentityUser`. |
| GitHub | Environment `dev`, limited to branch `dev` with no approval. It holds the 10 variables listed on [page 4](04-github-environment-and-workflow.md) and no secrets. |
| Workflow | `.github/workflows/deploy-dev-hosting.yml` (09 Coding), on `dev` since `77b0877` |
| Latest Hosting release | "dev 77b0877", 9 December 2026 at 02:26 UTC |
| Trial | PASS ([page 5](05-trial-push-and-checks.md)) |

## Production (`lifebuckets-bd43d`): deferred

Nothing is set up. There's no trigger, no pool, no deploy identity, no `production` environment and no workflow. Production is still released by hand. See [page 6](06-production-deferred.md).

## Still open, outside push-to-deploy

- **S007-AC05:** the dev Assistant stays closed until the owner UID is set. The hand-run release state names commit `3fbd549`, so that step needs an agreed approach.
- **Build identity:** the trigger's default compute SA has broad rights.

## What to record in a new project

- the trigger ID, its branch and its service account;
- the names of the pool, the provider and the deploy identity, and every role with its scope;
- the GitHub environment and its variable **names**;
- the workflow file path;
- the trial's commit, build ID, revision, Hosting release and check results;
- the rollback commands, filled in with real IDs.

Mark anything not checked as **UNVERIFIED**.
