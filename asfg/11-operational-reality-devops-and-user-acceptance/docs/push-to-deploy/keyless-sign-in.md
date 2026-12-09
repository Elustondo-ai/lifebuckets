# Push-to-deploy, phases C–D: keyless sign-in and GitHub variables

Part of [push-to-deploy](README.md), which draws the flow and defines the placeholders.

## Phase C: keyless sign-in for the website deploy

**The agent does this with commands, after the human's go-ahead.** No browser and no stored key are needed. This guide uses it instead of `firebase init hosting:github`, because that command needs the human's GitHub sign-in on the same machine and stores a long-lived key as a GitHub secret.

```sh
P=<PROJECT_ID>; N=<PROJECT_NUMBER>; RID=<REPO_ID>; B=<BRANCH>
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project $P

# 1. A pool that trusts GitHub, and a provider that accepts only this repository and branch.
gcloud iam workload-identity-pools create github --project $P --location global --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc <REPO> --project $P --location global \
  --workload-identity-pool github --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id=='$RID' && assertion.ref=='refs/heads/$B'"

# 2. A deploy identity with only what a Hosting deploy needs; run.viewer is on the one Cloud Run service.
gcloud iam service-accounts create github-hosting-deploy --project $P --display-name "GitHub website deploy"
SA=github-hosting-deploy@$P.iam.gserviceaccount.com
for r in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding $P --member serviceAccount:$SA --role $r --condition=None
done
gcloud run services add-iam-policy-binding <SERVICE> --project $P --region <REGION> --member serviceAccount:$SA --role roles/run.viewer

# 3. Let only this repository act as that identity.
gcloud iam service-accounts add-iam-policy-binding $SA --project $P --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$RID"
```

The branch rule lives in the provider's condition. A push from any other branch can't sign in, even if a workflow tries. The deploy identity's roles:

| Role | Where | Why |
| --- | --- | --- |
| `roles/firebasehosting.admin` | project | create and release Hosting versions |
| `roles/serviceusage.serviceUsageConsumer` | project | call Firebase APIs on the project's quota |
| `roles/run.viewer` | the Cloud Run service only | **Required** when `firebase.json` rewrites to Cloud Run: Hosting checks each rewrite target, and without it the deploy fails with 403 `run.services.get`. Verified on a dev trial push, 8 December 2026. Skip it only when there are no such rewrites. |
| `roles/iam.workloadIdentityUser` | the deploy identity | lets only this repository act as it |

## Phase D: GitHub environment and variables

1. Create the environment and limit it to the deploying branch, with no approval step:
   ```sh
   R=<OWNER>/<REPO>
   gh api -X PUT repos/$R/environments/<ENV> --input - <<<'{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
   gh api -X POST repos/$R/environments/<ENV>/deployment-branch-policies -f name=<BRANCH> -f type=branch
   ```
2. Set the build values as environment **variables**, not secrets. They are public, because they end up in the browser bundle anyway. Read them from the local env file without printing them:
   ```sh
   grep -E '^VITE_[A-Z_]+=' <ENV_FILE> | while IFS='=' read -r k v; do
     v="${v%\"}"; v="${v#\"}"; printf %s "$v" | gh variable set "$k" --env <ENV> --repo $R >/dev/null
   done
   gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --env <ENV> --repo $R \
     --body projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github/providers/<REPO>
   gh variable set GCP_DEPLOY_SERVICE_ACCOUNT --env <ENV> --repo $R --body github-hosting-deploy@<PROJECT_ID>.iam.gserviceaccount.com
   gh variable set FIREBASE_PROJECT_ID --env <ENV> --repo $R --body <PROJECT_ID>
   gh variable list --env <ENV> --repo $R --json name --jq '.[].name'    # names only
   ```
3. A typical list for a Vite and Firebase app: `VITE_APP_ENV`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_SIGN_IN_METHOD` and any app-specific public keys, plus `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT` and `FIREBASE_PROJECT_ID`. Using the same names in both environments lets one workflow shape serve both.
