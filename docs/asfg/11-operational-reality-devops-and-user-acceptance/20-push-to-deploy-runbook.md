# Push-to-deploy: GitHub to Google Cloud and Firebase

This is the single current guide to LifeBuckets' continuous deployment, and the entry point for setting it up in a new project from scratch. A push to a branch deploys the backend to Cloud Run and the website to Firebase Hosting. There is no approval click: the push is the approval (Pablo's decision, 6 December 2026).

**Status.**
- **Dev: set up and proven.** The trial push of 77b0877 on 8 December 2026 passed (S008-AC03).
- **Production: deferred by Pablo's decision.** His words on 8 December 2026 were "DEV is enough for now". The production steps are kept, but they are labelled as not run.

**Supersedes.** [Page 18](18-push-to-deploy.md) was the plan of 6 December. It proposed `firebase init` with a stored key, and was replaced by the keyless setup described here.
**Who this is for.** An agent or programmer who has never seen the project. Anything that was never executed is marked **UNVERIFIED**.

```mermaid
flowchart LR
  push["git push to the branch"] --> cb["Cloud Build trigger<br/>runs as default compute SA"] --> run["New Cloud Run revision<br/>image only, settings kept"]
  push --> gha["GitHub Actions workflow<br/>environment, branch-locked"] --> oidc["GitHub OIDC token"]
  oidc --> wif["Workload Identity pool + provider<br/>repo ID and branch condition"] --> sa["Deploy SA<br/>Hosting admin, usage consumer,<br/>run.viewer on the service"]
  sa --> host["New Firebase Hosting release"]
  host -. "/api rewrites" .-> run
```

*Figure: one push starts two built-in deploys. The website deploy signs in without a key, and its identity must be able to read the Cloud Run service that the Hosting rewrites point to.*

## Pages, in setup order

| Page | What it covers |
| --- | --- |
| [1. Before you start](20-push-to-deploy/01-before-you-start.md) | Placeholders, questions for the human, tools and access, and the read-only baseline |
| [2. Backend trigger](20-push-to-deploy/02-backend-trigger.md) | Cloud Run's "Connect to repo", the build-context fix, and the checks |
| [3. Keyless sign-in](20-push-to-deploy/03-keyless-sign-in.md) | Workload Identity pool, provider and deploy identity, with every role, including `run.viewer` |
| [4. GitHub environment and workflow](20-push-to-deploy/04-github-environment-and-workflow.md) | The environment, variable names and the workflow shape |
| [5. Trial push and checks](20-push-to-deploy/05-trial-push-and-checks.md) | The first deploying push, what to check, and the dev result |
| [6. Production (deferred)](20-push-to-deploy/06-production-deferred.md) | The same steps for `main`. Not run |
| [7. Rollback and lessons](20-push-to-deploy/07-rollback-and-lessons.md) | One way back for each part, and what went wrong the first time |
| [8. LifeBuckets record](20-push-to-deploy/08-lifebuckets-record.md) | What exists in lifebuckets-dev today, and what to record in a new project |

## Where the parts live

- **Backend:** a Cloud Build trigger in each Google Cloud project. There's no file in the repository.
- **Website:** `.github/workflows/deploy-dev-hosting.yml` and its companion `.md`, written by 09 Coding. Its [folder README](../../../.github/workflows/README.md) indexes the workflows.
- **Generic version:** ASFG Admin holds a project-neutral copy of this guide for the methodology. These pages stay the LifeBuckets record.
