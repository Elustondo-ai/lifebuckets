# 6. Production (`main`): deferred, not run

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 6 of 8.

**Status: deferred by Pablo's decision.** On 8 December 2026 he said "DEV is enough for now". Nothing on this page has been run, and production (`lifebuckets-bd43d`) is unchanged. It is still released by hand, as described on pages 03 and 16.

**Before starting**, ask the human:
- Do you want production push-to-deploy now?
- Is dev's latest push green?
- Do you approve merging `dev` into `main`, knowing that the merge deploys production?
- Is now a good time for production to change?

## The same steps, with these differences (all UNVERIFIED: not run)

| Page | Production difference |
| --- | --- |
| [1. Before you start](01-before-you-start.md) | Use `--project lifebuckets-bd43d` everywhere. Take a fresh prod `baseline.json`. |
| [2. Backend trigger](02-backend-trigger.md) | Use production's own Cloud Run page, branch `^main$`, and the same build-context fix. |
| [3. Keyless sign-in](03-keyless-sign-in.md) | Create the pool, provider and deploy SA **inside the prod project**, not shared with dev. The condition uses `refs/heads/main`. Grant the same three roles, including `run.viewer` on prod's `lifebuckets-chat`. |
| [4. GitHub environment and workflow](04-github-environment-and-workflow.md) | Environment `production`, limited to `main`, with the same 10 variable names filled from `.env.hosted`. A second workflow, `deploy-prod-hosting.yml`, runs on push to `main` with `environment: production` and `npm run build:production`. 09 writes it. |
| [5. Trial push and checks](05-trial-push-and-checks.md) | The first `dev` → `main` merge is the trial. Also confirm that the owner setting and the Assistant still work on production. |

## Risks to weigh before enabling it

- **No human gate.** Every push to `main` reaches production within minutes. Write access to the repository becomes production access.
- **Release state.** The hand-run release script keeps a local release-state file for its own rollback. A trigger deploy doesn't update it, so after the first triggered release that file is stale. Roll back with [page 7](07-rollback-and-lessons.md) instead.
