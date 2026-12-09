# 4. GitHub environment and workflow

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 4 of 8.

## Environment, locked to the branch, with no approval step

```sh
R=<OWNER>/<REPO>
gh api -X PUT repos/$R/environments/<ENV> --input - <<<'{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
gh api -X POST repos/$R/environments/<ENV>/deployment-branch-policies -f name=<BRANCH> -f type=branch
```

## Variables (names only; never print values)

The build values go in as environment **variables**, not secrets. They're public anyway, since the browser bundle carries them. Read them from the local env file without printing them:

```sh
grep -E '^VITE_[A-Z_]+=' <ENV_FILE> | while IFS='=' read -r k v; do
  v="${v%\"}"; v="${v#\"}"; printf %s "$v" | gh variable set "$k" --env <ENV> --repo $R >/dev/null
done
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --env <ENV> --repo $R \
  --body projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github/providers/<REPO>
gh variable set GCP_DEPLOY_SERVICE_ACCOUNT --env <ENV> --repo $R --body <DEPLOY_SA>
gh variable set FIREBASE_PROJECT_ID --env <ENV> --repo $R --body <PROJECT_ID>
gh variable list --env <ENV> --repo $R --json name --jq '.[].name'
```

LifeBuckets uses 10 names:
- the build values: `VITE_APP_ENV`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_SIGN_IN_METHOD` and `VITE_CHATKIT_DOMAIN_KEY`;
- the deploy values: `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT` and `FIREBASE_PROJECT_ID`.

There are no GitHub secrets. Using the same names in every environment lets one workflow shape serve them all.

## Workflow shape (09 Coding writes the file)

LifeBuckets' file is `.github/workflows/deploy-dev-hosting.yml`. A new project needs the same shape:

- `on: push: branches: [<BRANCH>]`, with `environment: <ENV>` and `permissions: contents: read, id-token: write`.
- `concurrency` with `cancel-in-progress: false`, so deploys run one at a time.
- The steps, in order:
  1. `actions/checkout@v4` with `persist-credentials: false`.
  2. `actions/setup-node@v4` with the project's Node major (LifeBuckets: 24) and the npm cache.
  3. Write `<ENV_FILE>` with `printf` from `env:` values, under `umask 077`. Never `echo` a value.
  4. `npm ci`, then `npm run <BUILD_SCRIPT>`. LifeBuckets' `check-production.mjs` refuses a missing or wrong value, and names the key but never the value.
  5. Only now run `google-github-actions/auth@v2` with the two `GCP_*` variables, so that no package script ever sees Google credentials.
  6. `npx --no -- firebase deploy --only hosting --project "$FIREBASE_PROJECT_ID" --non-interactive --message "<BRANCH> ${GITHUB_SHA::7}"`. `--no` makes it use the lockfile's `firebase-tools`.

**Logs.** GitHub shows each step's `env:` and `with:` values in the step's log header, and it masks only secrets. That's acceptable for these public build values. To hide them, store them as environment secrets and change `vars.` to `secrets.`.

The workflow file is code, so it goes through the normal sprint review. **Merging it into `<BRANCH>` is the first push that deploys.**

Next: [5. Trial push and checks](05-trial-push-and-checks.md).
