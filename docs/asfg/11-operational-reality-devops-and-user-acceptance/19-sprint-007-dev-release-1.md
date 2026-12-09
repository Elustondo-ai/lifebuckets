# Sprint 007 dev release 1

This page records the first release of LifeBuckets Dev at https://lifebuckets-dev.web.app, run by ASFG-11 on 6 and 8 December 2026. Pablo approved each cloud step in 11's chat.

**Status.** Live, with the Assistant closed until Pablo's first sign-in and one `backend` rerun (S007-AC05). Production was not touched.
**Evidence.** The release script's output, read-only checks afterwards, and the [screenshot](evidence/2026-12-08-dev-release-1.png) of the sign-in page.

![LifeBuckets Dev sign-in page at lifebuckets-dev.web.app, 8 December 2026](evidence/2026-12-08-dev-release-1.png)

*Figure: The live dev site, captured from Pablo's office desktop.*

## What ran

| Step | When | Result |
| --- | --- | --- |
| `preflight --target dev` | 6 Dec | PASS: the project is verified, the owner hasn't signed in yet, billing is enabled. Billing (Firebase Payment) and the Google provider were also confirmed directly. |
| `provision`, first run | 6 Dec | Stopped by design for the OpenAI key. It turned on 7 APIs and created the image repository, the runtime account and an empty secret. |
| Pablo | 8 Dec | Added secret version 1 and registered the dev site's ChatKit domain key. 11 filled `.env.hosted-dev` from the "LifeBuckets Dev" web app's public values. `check-production --target dev` passed on Node 24.23.0. |
| `provision`, second run | 8 Dec | Failed once with an IAM "concurrent policy changes" conflict. Audit logs show Google's system account changing the policy at the same moment, after the database was created. The rerun passed. |
| `backend` | 8 Dec | PASS: the backend is ready and anonymous chat and tracker requests are refused. |
| `hosting` | 8 Dec | PASS: published. |

All steps ran from `/Users/pabloelustondo/git-projects/lifebuckets-dev` on `dev` at `3fbd54963372ca0c815d7aecd3ddc27f70d3fb72`, with a clean tree, `--execute`, and gcloud and the Firebase CLI signed in as the same owner account.

## Release identities

- **Cloud Run:** `lifebuckets-chat-00001-2sl` serves 100% of traffic in northamerica-northeast1. It runs as `lifebuckets-chat` with OpenAI secret version 1. The owner is still the pending placeholder.
- **Hosting:** release version `a4c888cf97188495`, 8 December 2026 19:07 UTC.
- **Grants:** the runtime account has `roles/datastore.user` with the condition `lifebuckets-links-only`, read access to the OpenAI secret, and no user-managed keys.
- **Checks:** at the site and the Cloud Run address, health returns 200 `{"provider":"openai","history":"temporary"}`, and anonymous chat and tracker requests both return 401.
- **Release state:** `.env.chatkit-release.dev.json` (0600, ignored by Git). It holds no previous traffic and no previous Hosting release, because this was the first release.

## Rollback

There is no earlier dev release to go back to. To take dev offline, disable Hosting for `lifebuckets-dev` and delete or scale down the `lifebuckets-chat` service in that project. Production isn't affected either way.

## Open

- **S007-AC05:** Pablo signs in once on dev with his main account, then `backend` is rerun to open the Assistant to that account.
- **S007-AC07 and AC08:** Pablo's hosted checks on dev (sign-in with the test account, tracker, map, color change, and the screen fixes). Not started.
- **Network finding:** a Cisco Meraki web filter on the network Pablo's MacBook Air uses blocks `lifebuckets-dev.web.app` (category `bs_037`). It resets HTTPS and redirects HTTP to its block page. Production isn't blocked. The office desktop reaches dev normally.
- **Push-to-deploy:** this hand-run release was dev's first. Since 8 December 2026, pushes to `dev` deploy automatically; see [page 20](20-push-to-deploy-runbook.md).
