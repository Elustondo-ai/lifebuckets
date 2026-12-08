# Push-to-deploy for dev and production: the shortcut plan

Pablo's goal, 6 December 2026: a push to `dev` deploys LifeBuckets Dev and a push to `main` deploys production, using what Google Cloud and GitHub already offer, with as little new code as possible. This page replaces 11's earlier design for a custom release step.

**Decision.** Pablo, 6 December 2026: the push is the approval. There is no approval click. Work he doesn't want deployed goes on other branches.
**Baseline.** `dev` at `3fbd549`. `Elustondo-ai/lifebuckets` is public on GitHub. Read-only checks on 6 December found no Cloud Build GitHub connection or trigger in either project.
**Status.** ASFG-11 proposes this plan; nobody has reviewed it, and nothing in it has run.
**Effort.** A few hours per project, mostly console setup. The only new file is one GitHub workflow per project, which Firebase generates.

```mermaid
flowchart LR
    push["Push to dev or main"] --> cb["Cloud Build trigger<br/>(Cloud Run continuous deployment)"] --> run["New backend revision"]
    push --> gh["GitHub workflow<br/>(Firebase Hosting action)"] --> site["New website release"]
```

*Figure: One push starts two built-in deploys. `dev` goes to lifebuckets-dev and `main` to lifebuckets-bd43d.*

## Backend: Cloud Run continuous deployment

- **Setup:** in the console, open the Cloud Run service `lifebuckets-chat` and choose "Set up continuous deployment". Connect the repository, which needs Pablo's GitHub authorization in his browser.
- **Branch and build:** `^dev$` in lifebuckets-dev, `^main$` in lifebuckets-bd43d. Build type Dockerfile, `server/Dockerfile`. The result is a Cloud Build trigger, so there's no new file in the repository.
- **Build context:** **code shows** `deploy.py` builds with `docker build -f server/Dockerfile .` from the repository root. The trigger must use the root as its context too. Check the generated build config.
- **Configuration kept (inferred):** a deploy from the trigger changes only the image. The owner UID, the OpenAI secret, the runtime identity and the limits stay as the last hand-run `backend` set them. Confirm on the first trial revision.
- **Prerequisite:** the service must already exist, so the first release in a project stays hand-run.

## Website: Firebase Hosting GitHub action

- **Setup:** `firebase init hosting:github` from the repository. Pablo signs in to GitHub. It creates a deploy service account, stores its key as a GitHub secret, and writes `.github/workflows/firebase-hosting-merge.yml`. Decline the pull-request preview workflow.
- **Edit the generated workflow:**
  - trigger on push to `dev` (dev project) or `main` (production);
  - use Node 24;
  - before building, write `.env.hosted-dev` or `.env.hosted` from GitHub repository variables;
  - build with `npm ci && npm run build:dev` (or `build:production`);
  - set `channelId: live` and the target's `projectId`.
- **Build check:** **code shows** `scripts/check-production.mjs` refuses to build without the Firebase web values, the sign-in method and a registered ChatKit domain key (`domain_pk_…`) for the target's site.
- **Trade-off:** Firebase's standard setup stores a Google key in GitHub secrets. A keyless setup can replace it later.

## Before the first test on dev

1. **Pablo:** add the dev OpenAI key to `lifebuckets-chat-openai` in lifebuckets-dev.
2. **Pablo:** register `lifebuckets-dev.web.app` with OpenAI and get its ChatKit domain key. The dev build needs it.
3. **11, with Pablo's go-ahead:** the second `provision`, then `backend` and `hosting` by hand, with `.env.hosted-dev` from the dev web app's public Firebase values. This is the first dev release.
4. **Pablo:** authorize GitHub for Cloud Build and run `firebase init hosting:github`. Both need his GitHub sign-in.
5. **Trial:** push a small change to `dev`. 11 checks the new Cloud Run revision, the new Hosting release, the health check and the anonymous 401s.
6. **Production:** the same setup on lifebuckets-bd43d with `^main$` and `build:production`, after the dev trial works.

## Team rules

- **Criteria:** Pablo's decision replaces per-step approval (S006-AC14, S007-AC02) for code pushes. The trigger's build identity and the Hosting deploy account are new Google identities next to the runtime identity (S006-AC11). 07 and 00 restate these.
- **Workflow file:** `check-write` refuses ASFG-11 edits to `.github/workflows/`. The file comes from Pablo's own `firebase init hosting:github` run, or 00 assigns the edit to 09.

## Rollback

Send Cloud Run traffic back to the previous revision and roll Hosting back to the previous release, in the console or with one command each. Reverting the commit in Git also redeploys the old code.

## Risks

- **No human gate:** every push to `main` reaches production within minutes. Write access to the repository is production access.
- **Public logs:** the GitHub workflow's logs are public. Never echo variables in it.
- **Stored key:** the Hosting deploy key in GitHub secrets can publish the website. Rotate it if it leaks.
- **Cloud Build's default build identity in the new dev project (UNVERIFIED):** the hand-run `backend` in step 3 shows whether it can build.
