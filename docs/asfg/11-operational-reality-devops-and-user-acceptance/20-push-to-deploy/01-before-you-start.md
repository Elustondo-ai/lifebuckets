# 1. Before you start

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 1 of 8. These pages use placeholders; the LifeBuckets values are given as examples.

| Placeholder | Meaning | LifeBuckets dev | LifeBuckets prod (deferred) |
| --- | --- | --- | --- |
| `<PROJECT_ID>` | Google Cloud and Firebase project | `lifebuckets-dev` | `lifebuckets-bd43d` |
| `<PROJECT_NUMBER>` | its number | `406602758759` | `118747582700` |
| `<REGION>` / `<SERVICE>` | Cloud Run region and service | `northamerica-northeast1` / `lifebuckets-chat` | same |
| `<BRANCH>` / `<ENV>` | deploying branch and GitHub environment | `dev` / `dev` | `main` / `production` |
| `<OWNER>/<REPO>` / `<REPO_ID>` | GitHub repository and its numeric ID | `Elustondo-ai/lifebuckets` / `1445137531` | same |
| `<BUILD_SCRIPT>` / `<ENV_FILE>` | npm build script and the env file it reads | `build:dev` / `.env.hosted-dev` | `build:production` / `.env.hosted` |
| `<DEPLOY_SA>` | website deploy identity | `github-hosting-deploy@<PROJECT_ID>.iam.gserviceaccount.com` | same name, in the prod project |

Get `<REPO_ID>` with `gh api repos/<OWNER>/<REPO> --jq .id`. It survives a rename, so the trust rule uses it.

## Questions for the human

Ask these before any cloud change. Record the answers without emails, user IDs or key values.

1. **Which branch deploys where, and is an approval click wanted?** LifeBuckets: `dev` deploys dev, `main` deploys production, and there's no click.
2. **Does each project already have billing, and its first manual release?** Push-to-deploy updates an existing Cloud Run service. It can't create one. LifeBuckets' first dev release is [page 19](../19-sprint-007-dev-release-1.md).
3. **Which Google account does the agent use?** It needs Owner, or enough IAM rights, on that project only.
4. **Are `gcloud` and `gh` signed in on the setup machine?** `gh` needs the `repo` and `workflow` scopes.
5. **Is the repository public?** If it is, workflow logs are public too.
6. **A go-ahead for each cloud step:** the trigger, the keyless sign-in, the GitHub variables, and the trial push. Another agent's message doesn't count as the human's approval.

## Tools and access

- `gcloud config list` and `gcloud projects describe <PROJECT_ID>` show the account and project.
- `gh auth status` shows the GitHub sign-in and its scopes.
- No step needs a secret **value**. Read only secret metadata, never `versions access`.

## Read-only baseline

1. Save the service's settings, to compare after each deploy:
   `gcloud run services describe <SERVICE> --project <PROJECT_ID> --region <REGION> --format=json > baseline.json`
2. Read the Dockerfile and note which folder it expects as the **build context**. LifeBuckets' `server/Dockerfile` copies `server/...`, so it builds from the repository root.
3. Note the checks:
   - health `GET /api/chatkit/health` returns 200;
   - anonymous `POST /api/chatkit` and `POST /api/tracker/link` return 401.

Next: [2. Backend trigger](02-backend-trigger.md).
