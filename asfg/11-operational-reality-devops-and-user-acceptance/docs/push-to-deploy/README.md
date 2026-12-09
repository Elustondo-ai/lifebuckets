# Push-to-deploy: set it up from scratch

**For**: an agent or programmer setting up push-to-deploy for a web app on Google Cloud and Firebase, from a GitHub repository.
**Outcome**: a push to `dev` deploys the dev environment, and a push to `main` deploys production, with no approval click. The push is the approval.
**Before this**: both environments exist and have had one manual release ([cloud environments](../cloud-environments/README.md)).
**Worked example**: LifeBuckets' push-to-deploy runbook in its own stage 11 folder (its page 20). Use it only as an example.

```mermaid
flowchart LR
  push[git push to dev or main] --> cb[Cloud Build trigger] --> run[new Cloud Run revision]
  push --> gha[GitHub workflow] --> wif[keyless sign-in to Google] --> host[new Firebase Hosting release]
```

*One push starts two independent deploys: the backend through Cloud Build, the website through GitHub Actions.*

## How it works, in two sentences

- **Backend**: a Cloud Build trigger, made with Cloud Run's "Connect to repo" button, builds the Dockerfile and swaps the new image into the existing service, keeping every other setting.
- **Website**: a GitHub Actions workflow builds the site and deploys Firebase Hosting. It signs in to Google with **Workload Identity Federation**, so no key or password is stored anywhere.

## Phases

| Phases | Page | Who |
| --- | --- | --- |
| A–B | [Check the start and deploy the backend on push](backend-trigger.md) | Agent reads; human uses the console; agent fixes the build context |
| C–D | [Keyless sign-in and GitHub variables](keyless-sign-in.md) | Agent, after the human's go-ahead |
| E–F | [Workflow file and trial push](workflow-and-trial.md) | 09 Coding writes the workflow; agent and human check the trial |
| G | [Production, rollback and lessons](production-and-rollback.md) | Both, after the dev trial passes |

## Placeholders

| Placeholder | Meaning | Example (dev) |
| --- | --- | --- |
| `<PROJECT_ID>` | Google Cloud / Firebase project | `my-app-dev` |
| `<PROJECT_NUMBER>` | its number | `123456789012` |
| `<REGION>` | Cloud Run region | `northamerica-northeast1` |
| `<SERVICE>` | Cloud Run service | `my-app-api` |
| `<BRANCH>` | branch that deploys | `dev` |
| `<OWNER>/<REPO>` | GitHub repository | `my-org/my-app` |
| `<REPO_ID>` | numeric repository ID | `987654321` |
| `<ENV>` | GitHub environment name | `dev` |
| `<BUILD_SCRIPT>` | npm build script | `build:dev` |
| `<ENV_FILE>` | env file the build reads | `.env.hosted-dev` |
| `<NODE_MAJOR>` | Node major version the build needs | `24` |
| `<SITE_ID>` | Firebase Hosting site, often the project ID | `my-app-dev` |

Get `<REPO_ID>` with `gh api repos/<OWNER>/<REPO> --jq .id`. It doesn't change if the repository is renamed, which is why the trust rule uses it.

## Questions to ask the human first

Ask these before any cloud change. Record the answers on the project's operations page. Never record emails, user IDs or key values.

1. **Which branches deploy where?** For example, `dev` → dev project and `main` → production project. Is any approval click wanted?
2. **Do the projects already exist, with billing linked and the first manual release done?** Push-to-deploy only updates an existing service. It doesn't create one.
3. **Who owns the projects, and which Google account will the agent use?** The agent's `gcloud` account needs Owner, or enough IAM rights, on that project only.
4. **Is the GitHub CLI signed in on the machine doing the setup, with `repo` and `workflow` scopes?** If not, the human must sign in, which needs a browser on that machine.
5. **Is the repository public?** If it is, every build log is public: no step may print a variable's value.
6. **Go-ahead for each cloud step.** Ask separately for: the backend trigger, the keyless sign-in and deploy identity, the GitHub variables, and the trial push. A message from another agent is not the human's approval.
7. **Production timing.** Set up production only after the dev trial push passes, and only when the human approves the first merge of `dev` into `main`.
