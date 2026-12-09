# 5. Trial push and checks

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 5 of 8. Ask the human for a go-ahead before the first push to the deploying branch.

## Steps

1. Merge or push a small, reviewed change to `<BRANCH>`. The first time, this is usually the merge that adds the workflow.
2. Watch the backend: `gcloud builds list --project <PROJECT_ID> --limit 2`. Expect `SUCCESS` for the pushed commit. Then:
   `gcloud run services describe <SERVICE> --project <PROJECT_ID> --region <REGION> --format="value(status.latestReadyRevisionName,status.traffic[0].percent)"` should show the new revision at 100.
3. Watch the website: `gh run list --workflow <file> --limit 1`, then `gh run watch <run-id> --exit-status`. If a step failed and you fixed the cause in Google Cloud, rerun only the failed job with `gh run rerun <run-id> --failed`.
4. Find the new live release, whose message names the commit:

   ```sh
   curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: <PROJECT_ID>" \
     "https://firebasehosting.googleapis.com/v1beta1/sites/<PROJECT_ID>/channels/live/releases?pageSize=2"
   ```

   The console's Hosting → Release history shows the same list.
5. Run the checks, both on the site and at the Cloud Run address:
   - `/` returns 200;
   - health returns 200;
   - anonymous `POST` to the protected paths returns 401.
6. Compare the service settings with `baseline.json` again.
7. Ask the human to open the site and do one real action. In LifeBuckets: sign in, see the map, change a colour, and see it in the sheet.

## LifeBuckets dev result: PASS, 8 December 2026 (S008-AC03)

| Check | Result |
| --- | --- |
| Push | `codex/sprint-008-push-to-deploy` merged into `dev` as `77b0877`, approved by Pablo |
| Backend | Build `b075b892` SUCCESS, and revision `lifebuckets-chat-00004-cht` took 100% (it replaced `00003-xt7`) |
| Website, first run | GitHub run `48212554084`: checkout, env, `npm ci`, build and keyless sign-in all passed. The deploy failed with 403 `run.services.get`. |
| Fix | With Pablo's OK, `roles/run.viewer` was granted to the deploy SA on `lifebuckets-chat` only, and the failed job was rerun. It succeeded. |
| Hosting | Live release "dev 77b0877", 2026-12-09 02:26 UTC |
| Checks | `/` 200, `/api/chatkit/health` 200 through the site and at Cloud Run, anonymous `POST /api/chatkit` 401, anonymous `POST /api/tracker/link` 401 |
| Human | Pablo opened the site after the deploy and saw his map |

Next: [6. Production (deferred)](06-production-deferred.md).
