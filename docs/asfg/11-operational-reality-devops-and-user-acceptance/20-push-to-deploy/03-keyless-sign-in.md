# 3. Keyless sign-in for the website deploy

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 3 of 8. The agent runs these commands after the human's go-ahead. No browser and no stored key are needed.

**Why not `firebase init hosting:github`.** It needs the human's GitHub sign-in in a browser on the setup machine, and it stores a long-lived Google key as a GitHub secret. Workload Identity Federation instead swaps GitHub's short-lived OIDC token for Google access, and only for this repository and branch.

```sh
P=<PROJECT_ID>; N=<PROJECT_NUMBER>; RID=<REPO_ID>; B=<BRANCH>; PROVIDER=<REPO>
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project $P

# 1. A pool that trusts GitHub, and a provider that accepts only this repository and branch.
gcloud iam workload-identity-pools create github --project $P --location global --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc $PROVIDER --project $P --location global \
  --workload-identity-pool github --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id=='$RID' && assertion.ref=='refs/heads/$B'"

# 2. A deploy identity with only what a Hosting deploy needs.
gcloud iam service-accounts create github-hosting-deploy --project $P --display-name "GitHub website deploy"
SA=github-hosting-deploy@$P.iam.gserviceaccount.com
for r in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding $P --member serviceAccount:$SA --role $r --condition=None
done
# Required when firebase.json rewrites paths to Cloud Run: read access to that one service.
gcloud run services add-iam-policy-binding <SERVICE> --project $P --region <REGION> \
  --member serviceAccount:$SA --role roles/run.viewer

# 3. Let only this repository act as that identity.
gcloud iam service-accounts add-iam-policy-binding $SA --project $P --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$RID"
```

## The roles and why each is needed

| Role | Where | Why |
| --- | --- | --- |
| `roles/firebasehosting.admin` | project | create and release Hosting versions |
| `roles/serviceusage.serviceUsageConsumer` | project | call Firebase APIs on the project's quota |
| `roles/run.viewer` | the Cloud Run service only | Hosting checks every rewrite target. Without this role the deploy fails with 403 `run.services.get`. **Verified** on the dev trial push, 8 December 2026. |
| `roles/iam.workloadIdentityUser` | the deploy SA | lets the GitHub repository's identities act as the SA |

## Notes

- The branch rule lives in the provider's condition. A workflow running from any other branch can't sign in.
- `add-iam-policy-binding` can fail with "concurrent policy changes" while Google's own system account is editing the same policy. Rerun it; it's harmless.
- The LifeBuckets provider ID is `lifebuckets`.

Next: [4. GitHub environment and workflow](04-github-environment-and-workflow.md).
