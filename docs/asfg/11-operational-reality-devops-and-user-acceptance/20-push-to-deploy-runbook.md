# Push-to-deploy runbook: set it up from scratch

**Who this is for**: an agent or programmer who has never seen this project and must set up push-to-deploy for a web app on Google Cloud and Firebase, from a GitHub repository.
**Outcome**: a push to `dev` deploys the dev environment, and a push to `main` deploys production. There is no approval click: the push is the approval (Pablo's decision, 6 December 2026).
**Proven on**: LifeBuckets Dev, 8 December 2026 (Sprint 008, steps 1–3). Production (`main`) is not set up yet; see [Phase G](#phase-g-production-main).
**Related**: the design is [page 18](18-push-to-deploy.md), and the first dev release is [page 19](19-sprint-007-dev-release-1.md).

This page uses placeholders. The LifeBuckets values are shown as examples, so the page can be copied into another project.

```mermaid
flowchart LR
  push[git push to dev or main] --> cb[Cloud Build trigger] --> run[new Cloud Run revision]
  push --> gha[GitHub workflow] --> wif[keyless sign-in to Google] --> host[new Firebase Hosting release]
```

## How it works, in two sentences

- **Backend**: a Cloud Build trigger, made with Cloud Run's "Connect to repo" button, builds the Dockerfile and swaps the new image into the existing service, keeping every other setting.
- **Website**: a GitHub Actions workflow builds the site and deploys Firebase Hosting. It signs in to Google with **Workload Identity Federation**, so no key or password is stored anywhere.

## Placeholders

| Placeholder | Meaning | LifeBuckets dev | LifeBuckets prod |
| --- | --- | --- | --- |
| `<PROJECT_ID>` | Google Cloud / Firebase project | `lifebuckets-dev` | `lifebuckets-bd43d` |
| `<PROJECT_NUMBER>` | its number | `406602758759` | `118747582700` |
| `<REGION>` | Cloud Run region | `northamerica-northeast1` | `northamerica-northeast1` |
| `<SERVICE>` | Cloud Run service | `lifebuckets-chat` | `lifebuckets-chat` |
| `<BRANCH>` | branch that deploys | `dev` | `main` |
| `<OWNER>/<REPO>` | GitHub repository | `Elustondo-ai/lifebuckets` | same |
| `<REPO_ID>` | numeric repository ID | `1445137531` | same |
| `<ENV>` | GitHub environment name | `dev` | `production` |
| `<BUILD_SCRIPT>` | npm build script | `build:dev` | `build:production` |
| `<ENV_FILE>` | env file the build reads | `.env.hosted-dev` | `.env.hosted` |

Get `<REPO_ID>` with `gh api repos/<OWNER>/<REPO> --jq .id`. It doesn't change if the repository is renamed, which is why the trust rule uses it.

## 1. Questions to ask the human first

Ask these before any cloud change. Record the answers on the project's operations page. Never record emails, user IDs or key values.

1. **Which branches deploy where?** For example, `dev` → dev project and `main` → production project. Is any approval click wanted? (LifeBuckets: none.)
2. **Do the projects already exist, with billing linked and the first manual release done?** Push-to-deploy only updates an existing service. It doesn't create one.
3. **Who owns the projects, and which Google account will the agent use?** The agent's `gcloud` account needs Owner, or enough IAM rights, on that project only.
4. **Is the GitHub CLI signed in on the machine doing the setup, with `repo` and `workflow` scopes?** If not, the human must sign in, which needs a browser on that machine.
5. **Is the repository public?** If it is, every build log is public: no step may print a variable's value.
6. **Go-ahead for each cloud step.** Ask separately for: the backend trigger, the keyless sign-in and deploy identity, the GitHub variables, and the trial push. A message from another agent is not the human's approval.
7. **Production timing.** Set up production only after the dev trial push passes, and only when the human approves the first merge of `dev` into `main`.

## 2. Tools and access the agent needs

- `gcloud`, signed in to an account with Owner on `<PROJECT_ID>`. Check with `gcloud config list` and `gcloud projects describe <PROJECT_ID>`.
- `gh`, signed in with `repo` and `workflow` scopes. Check with `gh auth status`.
- Read access to the repository, to check the Dockerfile and the build script.
- No access to secret **values** is needed at any step. Read only secret metadata (names and version numbers), never `versions access`.

## Phase A: check the starting point (read-only)

1. Confirm the service exists, and save its settings as a baseline to compare against later:

   ```sh
   gcloud run services describe <SERVICE> --project <PROJECT_ID> --region <REGION> --format=json > baseline.json
   ```

   Note the service account, CPU and memory limits, max instances, timeout, concurrency, environment variable **names** and secret references. Don't print secret values or personal IDs.
2. Read the Dockerfile and note **which folder it expects as the build context**. LifeBuckets' `server/Dockerfile` copies `server/...`, so it must be built from the **repository root**. This one fact caused the only failure in the dev setup.
3. Find the health URL and the requests that must be refused. For LifeBuckets these are `GET /api/chatkit/health` → 200 `{"provider":"openai","history":"temporary"}`, and anonymous `POST /api/chatkit` and `GET /api/tracker` → 401.

## Phase B: backend deploys on push (Cloud Build trigger)

**The human does this part in the console, because it needs their GitHub sign-in.** Guide them screen by screen and ask for screenshots.

1. Open `https://console.cloud.google.com/run/detail/<REGION>/<SERVICE>/revisions?project=<PROJECT_ID>`.
2. Open the **Source** tab and click **Connect to repo**. Older consoles call it "Set up continuous deployment".
3. Choose **Cloud Build**, then **GitHub**. If it says "The GitHub App is not installed", click **Install Google Cloud Build**. On GitHub choose the owner account, select **Only select repositories**, pick the repository, then click Install.
4. Back in the console, pick the repository and tick the consent box. Skip the optional "Container Analysis". Click **Next**.
5. Set **Branch** to `^<BRANCH>$` (the console fills in `^main$` by default, so check it) and **Build type** to **Dockerfile**. Set **Source location** to the Dockerfile path, for example `/server/Dockerfile`.
   - Don't choose buildpacks for a repository whose root is a Node project: it would build the wrong app, and it would ignore the pinned base image, non-root user and start command.
6. Click **Save**. The console creates the trigger and **runs a first build immediately**.

**Then the agent fixes the build context** (with the human's go-ahead). The console always uses the Dockerfile's folder as the context. If the Dockerfile needs the repository root, the first build fails, and the live service isn't affected.

```sh
ID=$(gcloud builds triggers list --project <PROJECT_ID> --format="value(id)" --filter="github.push.branch='^<BRANCH>$'")
gcloud builds triggers describe $ID --project <PROJECT_ID> --format=json > trig.json
python3 - <<'EOF'
import json
d = json.load(open("trig.json"))
for k in ("createTime", "resourceName"): d.pop(k, None)
args = d["build"]["steps"][0]["args"]      # docker build ... <context> -f server/Dockerfile
args[args.index("server")] = "."           # repository root as the build context
json.dump(d, open("trig2.json", "w"))
EOF
gcloud builds triggers import --project <PROJECT_ID> --source trig2.json
gcloud builds triggers run $ID --project <PROJECT_ID> --branch <BRANCH>
```

`gcloud builds triggers export` doesn't exist; use `describe` and then `import`. Python's `yaml` may be missing, so use JSON.

**Verify (AC01 for each target).**

- The build shows `SUCCESS`, and a new revision serves 100% of traffic.
- Compare against `baseline.json`. The service account, limits, max instances, timeout, concurrency, environment variable names, secret references and the owner setting must all be unchanged. The trigger's deploy step is `gcloud run services update --image=...`, which changes only the image.
- The health URL returns 200, and anonymous calls return 401.

**What to know about it.**

- The trigger runs as the project's **default compute service account** (`<PROJECT_NUMBER>-compute@developer.gserviceaccount.com`), which often has broad rights. That account's rights are a known risk, recorded on page 18.
- The service URL may also appear as `https://<SERVICE>-<PROJECT_NUMBER>.<REGION>.run.app`; both forms work.

## Phase C: keyless sign-in for the website deploy

**The agent does this with commands, after the human's go-ahead.** No browser and no stored key are needed. We chose this instead of `firebase init hosting:github` because that command needs the human's GitHub sign-in on the same machine, and it stores a long-lived key as a GitHub secret.

```sh
P=<PROJECT_ID>; N=<PROJECT_NUMBER>; RID=<REPO_ID>; B=<BRANCH>
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project $P

# 1. A pool that trusts GitHub, and a provider that accepts only this repository and branch.
gcloud iam workload-identity-pools create github --project $P --location global --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc <REPO> --project $P --location global \
  --workload-identity-pool github --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id=='$RID' && assertion.ref=='refs/heads/$B'"

# 2. A deploy identity that can only publish Hosting.
gcloud iam service-accounts create github-hosting-deploy --project $P --display-name "GitHub website deploy"
SA=github-hosting-deploy@$P.iam.gserviceaccount.com
for r in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding $P --member serviceAccount:$SA --role $r --condition=None
done

# 3. Let only this repository act as that identity.
gcloud iam service-accounts add-iam-policy-binding $SA --project $P --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$RID"
```

The branch rule lives in the provider's condition. A push from any other branch can't sign in, even if a workflow tries.

If `firebase.json` has Hosting rewrites to Cloud Run, the deploy also needs `roles/run.viewer` on that service, or it fails with 403 `run.services.get`. This was VERIFIED on the first trial push (8 Dec 2026). Grant it on the service only:

```bash
gcloud run services add-iam-policy-binding <SERVICE> --region <REGION> --project <PROJECT_ID> --member "serviceAccount:<DEPLOY_SA_EMAIL>" --role roles/run.viewer
```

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

3. LifeBuckets' list has 10 names:
   - `VITE_APP_ENV`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_SIGN_IN_METHOD`, `VITE_CHATKIT_DOMAIN_KEY`
   - `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`

   Using the same names in both environments lets one workflow shape serve both.

## Phase E: the workflow file (09 Coding writes it)

LifeBuckets' dev version is `.github/workflows/deploy-dev-hosting.yml`. A new project needs the same shape:

- `on: push: branches: [<BRANCH>]`, with `environment: <ENV>` and `permissions: contents: read, id-token: write`.
- `concurrency` with `cancel-in-progress: false`, so deploys run one at a time.
- Steps, in order:
  1. `actions/checkout@v4` with `persist-credentials: false`.
  2. `actions/setup-node@v4` with `node-version: 24` and the npm cache.
  3. Write `<ENV_FILE>` with `printf` from `env:` values under `umask 077`. Never `echo` a value.
  4. `npm ci`, then `npm run <BUILD_SCRIPT>`. The build script's own check refuses a wrong or missing value.
  5. Only now run `google-github-actions/auth@v2` with the two `GCP_*` variables, so no package script ever sees Google credentials.
  6. `npx --no -- firebase deploy --only hosting --project "$FIREBASE_PROJECT_ID" --non-interactive --message "<BRANCH> ${GITHUB_SHA::7}"`.

The workflow file is code, so it goes through the normal sprint: written on the sprint branch, reviewed, then merged to `<BRANCH>`. **Merging it is the first push that deploys.**

## Phase F: trial push and checks (AC03)

Ask the human for a go-ahead before the first push to the deploying branch.

1. Push or merge a small, reviewed change to `<BRANCH>`.
2. Watch both deploys:
   - Backend: `gcloud builds list --project <PROJECT_ID> --limit 1`. Expect `SUCCESS` and a new revision at 100%.
   - Website: `gh run list --workflow <file> --limit 1`, then `gh run view <id>`. Expect success, and check that the log shows no values.
3. Run the checks:
   - Health returns 200, and anonymous calls return 401.
   - `firebase hosting:channel:list --project <PROJECT_ID>` (or the console) shows a new live release, with the commit in its message.
   - Compare the service settings with `baseline.json` again.
4. Ask the human to open the site and do one real action. For LifeBuckets that's: sign in, see the map, change a color, then see it in the sheet.

## Phase G: production (`main`)

**Status for LifeBuckets: not set up.** It waits for the dev trial push to pass (S008-AC03) and for Pablo to approve the merge of `dev` into `main` (S008-AC04).

Repeat Phases A–F with the prod values, and keep these differences:

- **Project**: `lifebuckets-bd43d`, so every command uses `--project lifebuckets-bd43d`. Take a fresh `baseline.json` first.
- **Trigger**: branch `^main$`, in production's own Cloud Run page, with the same context fix.
- **Keyless sign-in**: the provider's condition uses `refs/heads/main`. Create the pool, provider and deploy identity **inside the prod project**, not shared with dev.
- **GitHub**: environment `production`, limited to the `main` branch. It holds the variables from `.env.hosted`: `VITE_APP_ENV=production`, `VITE_FIREBASE_PROJECT_ID=lifebuckets-bd43d` and production's own Firebase values and domain key.
- **Workflow**: a second file, `deploy-prod-hosting.yml`, with `on: push: branches: [main]`, `environment: production`, `.env.hosted` and `npm run build:production`.
- **Questions for the human first**:
  - "Is dev's trial push green?"
  - "Do you approve merging `dev` into `main` now, knowing that the merge deploys production?"
  - "Is now a good time for production to change?"
- **After the first prod push**: confirm the owner setting and the Assistant still work on production. The trigger keeps them, but check anyway.

## Rollback (one command each)

| What | Command |
| --- | --- |
| Backend: send traffic back to the previous revision | `gcloud run services update-traffic <SERVICE> --project <PROJECT_ID> --region <REGION> --to-revisions <PREVIOUS_REVISION>=100` |
| Website: restore the previous release | Firebase console → Hosting → Release history → **Rollback** on the previous release. A CLI alternative is `firebase hosting:clone <SITE_ID>@<PREVIOUS_VERSION_ID> <SITE_ID>:live` (**UNVERIFIED**: not run here). |
| Stop automatic backend deploys | `gcloud builds triggers update github <TRIGGER_ID> --project <PROJECT_ID> --disabled`, or delete it in the Cloud Build → Triggers console. |
| Stop automatic website deploys | Disable the workflow: `gh workflow disable <file> --repo <OWNER>/<REPO>`. |
| Cut GitHub's access to Google | `gcloud iam workload-identity-pools providers disable <REPO> --workload-identity-pool github --location global --project <PROJECT_ID>` |

A rollback doesn't undo the commit: the next push deploys again. Revert the commit on the branch too.

## What went wrong the first time, so it doesn't again

1. **The console's build context is the Dockerfile's folder.** Our Dockerfile needs the repository root, so the first build failed. Fix it right after saving (Phase B).
2. **The branch box defaults to `^main$`.** For dev, change it before saving.
3. **The console's buttons have new names**: the button is **Connect to repo** on the **Source** tab.
4. **`firebase init hosting:github` needs the human's browser on the setup machine**, and it stores a long-lived key. We used keyless sign-in instead (Phase C).
5. **An IAM edit can clash with Google's own.** If `add-iam-policy-binding` fails with "concurrent policy changes", Google's own system account was editing at the same moment. Rerun it; it's harmless.
6. **A sprint banner showed an old sprint.** It reads `.asfg/sprint.json` from whichever branch a folder has checked out. Keep team folders on current branches.
7. **Office networks may block new `*.web.app` sites.** Pablo's laptop network (a Cisco Meraki filter) reset HTTPS to `lifebuckets-dev.web.app`. Test from another network before blaming the deploy.

## What the agent records when finished

- On the project's operations page:
  - the trigger ID and its service account;
  - the pool, provider and deploy identity names and their roles;
  - the GitHub environment name and its variable **names**;
  - the workflow file path;
  - the trial push's build ID, revision and Hosting release;
  - the check results;
  - the rollback commands, with real IDs.
- Mark anything not checked as **UNVERIFIED**.
- Leave out emails, user IDs, keys and secret values.

## LifeBuckets record (8 December 2026, dev)

| Item | Value |
| --- | --- |
| Cloud Build trigger | `39912c47-e207-4bdc-979d-e9d3e57dad2c` on `^dev$`; context fixed to repository root |
| First good revision from it | `lifebuckets-chat-00003-xt7`, 100%; settings unchanged against the baseline |
| Checks | health 200; anonymous `/api/chatkit` and `/api/tracker` 401 |
| Keyless sign-in | pool `github`, provider `lifebuckets`, condition repository ID and `refs/heads/dev` |
| Deploy identity | `github-hosting-deploy`: `firebasehosting.admin`, `serviceusage.serviceUsageConsumer`; `run.viewer` on `lifebuckets-chat` only |
| Dev trial push | 77b0877: build b075b892 SUCCESS, revision 00004-cht, Hosting release "dev 77b0877" (after the run.viewer grant and a rerun), health 200, anonymous 401s. PASS |
| GitHub | environment `dev`, branch `dev` only, 10 variables (names above), no secrets |
| Workflow | `.github/workflows/deploy-dev-hosting.yml` written by 09 on `codex/sprint-008-push-to-deploy`; not merged or run yet |
| Owner test | Pablo signed in, linked his DEV tracker copy, set B26 to blue; the sheet shows it (S007-AC07) |
| Open | trial push (S008-AC03), production (S008-AC04), Assistant owner step (S007-AC05) |
