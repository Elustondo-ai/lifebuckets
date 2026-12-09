# GitHub Actions workflows

This folder holds the GitHub Actions workflows that deploy LifeBuckets when a branch is pushed (Sprint 008, push-to-deploy). GitHub runs only the `.yml` files here; each one has a same-name `.md` companion. The backend isn't deployed from here: Cloud Build triggers in each Google Cloud project deploy the `lifebuckets-chat` service. 11's [page 20](../../docs/asfg/11-operational-reality-devops-and-user-acceptance/20-push-to-deploy-runbook.md) describes the whole setup and its rollback.

| Workflow | On | Deploys |
| --- | --- | --- |
| [deploy-dev-hosting.yml](deploy-dev-hosting.yml), guide [deploy-dev-hosting.md](deploy-dev-hosting.md) | Push to `dev` | The LifeBuckets Dev website, `lifebuckets-dev` Hosting live channel |

Production (`main` to `lifebuckets-bd43d`, S008-AC04) follows only after the dev trial passes. Start with [deploy-dev-hosting.md](deploy-dev-hosting.md).

**Rules for every workflow here:** sign in to Google keylessly through workload identity, never print a variable's value, and run `firebase-tools` from the lockfile.
