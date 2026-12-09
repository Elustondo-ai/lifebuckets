# 7. Rollback and lessons

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 7 of 8. None of these rollback commands has been run in LifeBuckets yet, so each is marked UNVERIFIED until a real rollback uses it.

| What | How |
| --- | --- |
| Backend: send traffic back to the previous revision | `gcloud run services update-traffic <SERVICE> --project <PROJECT_ID> --region <REGION> --to-revisions <PREVIOUS_REVISION>=100` (UNVERIFIED) |
| Website: restore the previous release | Firebase console → Hosting → Release history → **Rollback** on the previous release. The CLI alternative is `firebase hosting:clone <SITE_ID>@<PREVIOUS_VERSION_ID> <SITE_ID>:live` (UNVERIFIED). firebase-tools 15 has no `hosting:rollback`. |
| Stop automatic backend deploys | Disable or delete the trigger in Cloud Build → Triggers, or run `gcloud builds triggers update github <TRIGGER_ID> --project <PROJECT_ID> --disabled` (UNVERIFIED) |
| Stop automatic website deploys | `gh workflow disable <file> --repo <OWNER>/<REPO>` (UNVERIFIED) |
| Cut GitHub's access to Google | `gcloud iam workload-identity-pools providers disable <PROVIDER> --workload-identity-pool github --location global --project <PROJECT_ID>` (UNVERIFIED) |

A rollback doesn't undo the commit, so the next push deploys it again. Revert the commit on the branch as well. Note that after a traffic rollback, the next trigger deploy sends 100% to the new revision.

## What went wrong the first time

1. **Build context.** The console builds from the Dockerfile's folder. LifeBuckets needs the repository root, so the first build failed. Fix it right after saving ([page 2](02-backend-trigger.md)).
2. **Branch default.** The console's branch box defaults to `^main$`. For dev, change it before saving.
3. **Renamed buttons.** The button is now **Connect to repo**, on the service's **Source** tab.
4. **`firebase init hosting:github`.** It needs the human's browser on the setup machine and stores a long-lived key. Keyless sign-in avoids both ([page 3](03-keyless-sign-in.md)).
5. **Missing `run.viewer`.** The first website deploy failed with 403 `run.services.get`, because Hosting checks its Cloud Run rewrite targets. The role is now part of page 3.
6. **IAM clash.** "Concurrent policy changes" means Google's system account was editing at the same moment. Rerun the command.
7. **Network filters.** A corporate web filter on Pablo's laptop network reset HTTPS to the new `*.web.app` site. Test from another network before blaming the deploy.
8. **Wrong health path.** LifeBuckets' health check is `/api/chatkit/health`, not `/api/health`, which returns 404.

Next: [8. LifeBuckets record](08-lifebuckets-record.md).
