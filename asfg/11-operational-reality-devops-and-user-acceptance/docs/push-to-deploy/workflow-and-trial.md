# Push-to-deploy, phases E–F: the workflow file and the trial push

Part of [push-to-deploy](README.md), which draws the flow and defines the placeholders.

## Phase E: the workflow file (written by 09 Coding)

```mermaid
flowchart LR
  co[checkout] --> node[set up Node] --> env[write env file] --> build[npm ci and build] --> auth[Google sign-in] --> deploy[firebase deploy]
```

*Google credentials arrive only after the build, so no package script ever sees them.*

The workflow needs this shape:

- `on: push: branches: [<BRANCH>]`, with `environment: <ENV>` and `permissions: contents: read, id-token: write`.
- `concurrency` with `cancel-in-progress: false`, so deploys run one at a time.
- Steps, in order:
  1. `actions/checkout@v4` with `persist-credentials: false`.
  2. `actions/setup-node@v4` with `node-version: <NODE_MAJOR>` and the npm cache.
  3. Write `<ENV_FILE>` with `printf` from `env:` values under `umask 077`. Never `echo` a value.
  4. `npm ci`, then `npm run <BUILD_SCRIPT>`. The build script's own check refuses a wrong or missing value.
  5. Only now run `google-github-actions/auth@v2` with the two `GCP_*` variables.
  6. `npx --no -- firebase deploy --only hosting --project "$FIREBASE_PROJECT_ID" --non-interactive --message "<BRANCH> ${GITHUB_SHA::7}"`.

The workflow file is code, so it goes through the normal sprint: written on the sprint branch, reviewed, then merged to `<BRANCH>`. **Merging it is the first push that deploys.**

## Phase F: trial push and checks

Ask the human for a go-ahead before the first push to the deploying branch.

1. Push or merge a small, reviewed change to `<BRANCH>`.
2. Watch both deploys:
   - Backend: `gcloud builds list --project <PROJECT_ID> --limit 1`. Expect `SUCCESS` and a new revision at 100%.
   - Website: `gh run list --workflow <file> --limit 1`, then `gh run view <RUN_ID>`. Expect success, and check that the log shows no values.
   - If the website run failed and the cause was fixed in Google Cloud, rerun only the failed job: `gh run rerun <RUN_ID> --failed`.
3. Run the checks:
   - Health returns 200, and anonymous calls return 401.
   - A new live release names the commit in its message. `firebase hosting:channel:list` shows channels, not releases, so list them through the Hosting API (or the console's Release history):
     ```sh
     curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: <PROJECT_ID>" \
       "https://firebasehosting.googleapis.com/v1beta1/sites/<SITE_ID>/channels/live/releases?pageSize=2"
     ```
   - Compare the service settings with `baseline.json` again.
4. Ask the human to open the site and do one real action. Prefer an action that proves the whole path, from browser to backend to stored data. [Browser acceptance testing](../browser-acceptance-testing/README.md) lets an agent help with that.

Next: [production, rollback and lessons](production-and-rollback.md).
