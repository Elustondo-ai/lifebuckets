# Cloud environments: setup, preflight and rollback

Part of [cloud environments](README.md), which draws the environment layout and lists the questions to ask first.
Do dev first, prove it, then repeat for production.

## Setup checklist (per environment)

| # | Step | Who | Check |
| --- | --- | --- | --- |
| 1 | Create the Google Cloud project and add Firebase to it | Human | `gcloud projects describe <PROJECT_ID>` |
| 2 | Link billing | Human | `gcloud billing projects describe <PROJECT_ID>` shows `billingEnabled: true` |
| 3 | Enable sign-in providers (Authentication → Sign-in method) | Human | the identity toolkit config shows the provider enabled |
| 4 | Register the web app in Firebase and copy its config into the local, gitignored env file for that environment | Human or agent | the build's own check accepts it |
| 5 | Store each outside service key in Secret Manager | Human | the agent lists version **names** only |
| 6 | Provision: enable APIs, Artifact Registry repository, runtime service account, secret access, databases and rules | Agent, after approval | each resource exists; grants are scoped |
| 7 | First backend release to Cloud Run | Agent, after approval | health 200; anonymous calls refused (401) |
| 8 | First website release to Firebase Hosting | Agent, after approval | the site loads; sign-in works |
| 9 | Owner signs in once; owner-only features are then enabled for that account | Human, then agent | the owner sees owner features; others don't |
| 10 | Set up [push-to-deploy](../push-to-deploy/README.md) | Both | a trial push deploys both parts |
| 11 | Set up [browser acceptance testing](../browser-acceptance-testing/README.md) | Human | an agent can run checks in the owner's browser |

## Read-only preflight (before any change)

The agent runs these checks and reports PASS or BLOCKED:

- the current branch and commit, and a clean tree;
- the project resolves (`projects describe`), billing is enabled, and the sign-in provider is enabled;
- the active `gcloud` and `firebase` accounts (masked), flagging any mismatch with the intended owner;
- what already exists: the service, secrets (names only), databases and service accounts.

Stop before provisioning, deployment, IAM changes or secret access until the human approves.

## Things that went wrong before

- **A concurrent IAM edit.** `add-iam-policy-binding` can fail with "concurrent policy changes" right after a database is created, because Google's own system account edits the policy at the same time. Retry; it is harmless.
- **Wrong Node version.** The build may require a specific Node major version (check `engines` in `package.json`). Put that version first on `PATH` for local releases, and pin it in workflows.
- **A network blocks the site.** HTTPS resets on one network but not another usually means a network filter, such as a corporate web filter's category block, not a deploy fault. Test from a second network.
- **Release state tied to one commit.** If the release tool records the commit it released, moving the branch forward makes a later partial rerun refuse. Plan a fresh release of the new commit instead.
- **The owner-only feature stays closed** until the owner has signed in at least once, because the owner's ID doesn't exist before then. Plan for one more backend step after the first sign-in.

## Rollback

- Backend: send traffic back to the previous revision (`gcloud run services update-traffic ... --to-revisions <REV>=100`).
- Website: Firebase console → Hosting → Release history → Rollback.
- Take an environment offline: disable Hosting, or remove the service. Ask the human first, and record it.
