# Dev website deploy workflow

[Source: deploy-dev-hosting.yml](deploy-dev-hosting.yml) deploys the LifeBuckets Dev website on every push to `dev` (S008-AC02). It builds the app with Node 24 and deploys Firebase Hosting's live channel in `lifebuckets-dev`, signing in to Google without a stored key. The backend is outside this file: a Cloud Build trigger deploys the `lifebuckets-chat` Cloud Run service (S008-AC01, 11's [page 20](../../docs/asfg/11-operational-reality-devops-and-user-acceptance/20-push-to-deploy-runbook.md)).

```mermaid
flowchart LR
    push["Push to dev"] --> co["checkout<br/>(no stored Git token)"] --> node["setup-node 24<br/>npm cache"]
    node --> envf["Write .env.hosted-dev<br/>from the dev environment's variables"]
    envf --> build["npm ci, then npm run build:dev<br/>(check-production.mjs --target dev first)"]
    build --> auth["google-github-actions/auth<br/>Workload Identity, no key"]
    auth --> dep["firebase deploy --only hosting<br/>live channel, lifebuckets-dev"]
```

*Figure: The job's steps in order. Google credentials exist only for the last step, after every package script has run.*

## Inputs: the `dev` environment's variables

| Variable | Used by |
| --- | --- |
| `VITE_APP_ENV`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_SIGN_IN_METHOD`, `VITE_CHATKIT_DOMAIN_KEY` | Written to `.env.hosted-dev` (mode 600), which `build:dev` reads with Vite's `hosted-dev` mode. |
| `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT` | The keyless sign-in. GitHub's OIDC token (`id-token: write`) is exchanged for the deploy service account. |
| `FIREBASE_PROJECT_ID` | `--project` for the deploy. It should be `lifebuckets-dev`. |

11 Operations set these up in the GitHub environment `dev`. There is no GitHub secret and no `firebase init`.

## Behavior

- **Trigger and order:** a push to `dev` only. The concurrency group `deploy-dev-hosting` runs one deploy at a time. A newer push waits, without cancelling the running deploy.
- **Build check:** [check-production.mjs](../../scripts/check-production.mjs) fails the job before any deploy if a value is missing or wrong, such as the project, auth domain, sign-in method or ChatKit domain key. Its errors name the key, never the value.
- **Deploy:** `firebase.json`'s `hosting` section only: `build/client` and its rewrites. The `/api/chatkit` and `/api/tracker` rewrites point at the existing `lifebuckets-chat` service and don't deploy it. Firestore rules and the emulators are untouched. The release message is `dev <short commit>`.
- **Pinned CLI:** `npx --no -- firebase` runs the lockfile's `firebase-tools` (15.30.0). `npx firebase-tools` would run a cached copy, or download one.
- **Logs:** no step echoes a value. GitHub still lists each step's `env:` and `with:` values in that step's log header, and it masks only secrets. These values are public by design, since the site bundle and the URLs carry them. For AC02's "no variable values", store them as environment secrets and change `vars.` to `secrets.` here.

## Prerequisites and rollback

The deploy identity, the service account in `GCP_DEPLOY_SERVICE_ACCOUNT`, needs three roles, which 11 granted:

- `roles/firebasehosting.admin` on the project, to create and release Hosting versions;
- `roles/serviceusage.serviceUsageConsumer` on the project, to call the Firebase APIs;
- `roles/run.viewer` on the `lifebuckets-chat` service only. Hosting checks every rewrite target, and without this role the deploy fails with 403 `run.services.get`.

The workload identity provider must also trust this repository. To roll back, follow 11's [rollback page](../../docs/asfg/11-operational-reality-devops-and-user-acceptance/20-push-to-deploy/07-rollback-and-lessons.md): restore the previous release from the Firebase console's Hosting release history, and revert the commit on `dev`, or the next push deploys it again.

Checked locally on 8 December 2026: the YAML parses, the env step run with fake values printed nothing, and `npm run build:dev` passed on Node 24 in the lifebuckets-dev checkout. Ran on 77b0877 in run 48212554084; passed after the run.viewer grant and a rerun of the failed job.
