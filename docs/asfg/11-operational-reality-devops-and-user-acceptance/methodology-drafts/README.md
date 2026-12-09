# Stage 11 operations guides (drafts for the ASFG methodology)

These guides apply to any project, not just LifeBuckets. They are meant to live in the ASFG methodology at `asfg/11-operational-reality-devops-and-user-acceptance/docs/`, so every project's Operations role can follow them.

| Guide | Covers |
| --- | --- |
| [Cloud environments](01-cloud-environments.md) | Separate dev and production projects on Google Cloud and Firebase: principles, questions for the human, setup checklist, read-only preflight, lessons, rollback |
| [Push-to-deploy](02-push-to-deploy.md) | A push to `dev` or `main` deploys that environment: Cloud Build trigger, keyless GitHub sign-in, GitHub environments and variables, workflow shape, trial push, production, rollback, lessons |
| [Browser acceptance testing](03-browser-acceptance-testing.md) | Claude in Chrome setup and rules, so an agent can run hosted checks in the owner's signed-in browser |

Read them in that order: environments, then push-to-deploy, then browser testing.

## Why they are here and not in `asfg/` yet

Pablo asked on 8 December 2026 for these to go into the ASFG stage 11 folder. The write check blocks ASFG-11 from writing there:

```
WRITE BLOCKED: protected methodology/control target asfg/11-operational-reality-devops-and-user-acceptance/docs/...
```

Methodology files belong to **ASFG Admin**, under an explicit, bounded maintenance task. So 11 Operations drafted them here as a pending handoff.

**To install them** (ASFG Admin, with Pablo's request):

1. Copy the three guides to `asfg/11-operational-reality-devops-and-user-acceptance/docs/` in the **standalone ASFG source**. If they're edited only in this project's `asfg/` copy, the next ASFG update may overwrite them.
2. Add a "Guides" table to `asfg/11-operational-reality-devops-and-user-acceptance/README.md`.
3. Update the "Worked example" lines so they point at the consuming project's records only as an example.
4. Then remove this drafts folder, or replace it with a pointer.

The LifeBuckets-specific records stay in this folder: pages 18–21.
