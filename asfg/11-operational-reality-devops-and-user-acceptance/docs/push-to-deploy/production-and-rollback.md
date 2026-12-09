# Push-to-deploy, phase G: production, rollback and lessons

Part of [push-to-deploy](README.md), which draws the flow and defines the placeholders.

## Phase G: production (`main`)

Set up production only after the dev trial push passes, and only when the human approves the first merge of `dev` into `main`. **That merge deploys production.**
Repeat phases A–F with production's values, and keep these differences:

- **Project**: production's own project. Take a fresh `baseline.json` first.
- **Trigger**: branch `^main$`, on production's own Cloud Run page, with the same build-context fix.
- **Keyless sign-in**: create the pool, provider and deploy identity **inside the production project**, with the condition `refs/heads/main`. Never share them with dev.
- **GitHub**: environment `production`, limited to the `main` branch. It holds production's own build variables.
- **Workflow**: a second file (for example `deploy-prod-hosting.yml`) with `on: push: branches: [main]`, `environment: production`, production's env file and build script.
- **Ask the human**: "Is dev's trial push green?", "Do you approve merging `dev` into `main` now?" and "Is now a good time for production to change?"
- **After the first production push**: check owner-only features and secrets still work. The trigger keeps the service's settings, but verify against the baseline anyway.

## Rollback (one command each)

None of these commands has been run in a real rollback yet, so each stays **UNVERIFIED** until one is.

| What | Command |
| --- | --- |
| Backend: send traffic back to the previous revision | `gcloud run services update-traffic <SERVICE> --project <PROJECT_ID> --region <REGION> --to-revisions <PREVIOUS_REVISION>=100` (**UNVERIFIED**) |
| Website: restore the previous release | Firebase console → Hosting → Release history → **Rollback** on the previous release. A CLI alternative is `firebase hosting:clone <SITE_ID>@<PREVIOUS_VERSION_ID> <SITE_ID>:live` (**UNVERIFIED**). |
| Stop automatic backend deploys | `gcloud builds triggers update github <TRIGGER_ID> --project <PROJECT_ID> --disabled` (**UNVERIFIED**), or delete it in the Cloud Build → Triggers console. |
| Stop automatic website deploys | Disable the workflow: `gh workflow disable <file> --repo <OWNER>/<REPO>` (**UNVERIFIED**). |
| Cut GitHub's access to Google | `gcloud iam workload-identity-pools providers disable <REPO> --workload-identity-pool github --location global --project <PROJECT_ID>` (**UNVERIFIED**) |

A rollback doesn't undo the commit: the next push deploys again. Revert the commit on the branch too. After a traffic rollback, the next trigger deploy sends 100% of traffic to its new revision.

## What went wrong the first time, so it doesn't again

1. **The console's build context is the Dockerfile's folder.** If the Dockerfile needs the repository root, the first build fails. Fix it right after saving (phase B).
2. **The branch box defaults to `^main$`.** For dev, change it before saving.
3. **The console's buttons have new names**: the button is **Connect to repo** on the **Source** tab.
4. **`firebase init hosting:github` needs the human's browser on the setup machine**, and it stores a long-lived key. Use keyless sign-in instead (phase C).
5. **An IAM edit can clash with Google's own.** If `add-iam-policy-binding` fails with "concurrent policy changes", Google's own system account was editing at the same moment. Rerun it; it's harmless.
6. **Office networks may block new `*.web.app` sites.** A corporate web filter can reset HTTPS to a new `*.web.app` site. Test from another network before blaming the deploy.
7. **A hand-run release script's rollback record goes stale.** Once a trigger deploys, a script's own file of "previous revision" no longer names the live one. Read the current revisions from Cloud Run before rolling back.

## What the agent records when finished

- On the project's operations page: the trigger ID and its service account; the pool, provider and deploy identity names and their roles; the GitHub environment name and its variable **names**; the workflow file path; the trial push's build ID, revision and Hosting release; the check results; and the rollback commands, with real IDs.
- Mark anything not checked as **UNVERIFIED**.
- Leave out emails, user IDs, keys and secret values.
