# Dev releases by push

This page records every LifeBuckets Dev release made by a push to `dev` since push-to-deploy started on 9 December 2026 ([page 20](20-push-to-deploy-runbook.md)). A push deploys both the backend (Cloud Build to Cloud Run) and the website (GitHub Actions to Firebase Hosting). Production (`lifebuckets-bd43d`) is not involved.

**Checked by.** ASFG-11, read-only, on 10 December 2026 after 00 reported the 99c9a36 release, and on 12 December for ab386a8. 11 changed nothing in the cloud.
**Sources.** `gcloud builds list`, `gcloud run revisions list`, the Hosting API's live-channel releases, `gh run list` for `deploy-dev-hosting.yml`, and anonymous requests to the live site.

## Releases (times are UTC)

| Commit | What it is | Backend build → revision | Website run → Hosting release |
| --- | --- | --- | --- |
| `77b0877` | Sprint 008 trial push | `b075b892` → `00004-cht` | `48212554084` → `6f841b57510a9937`, 9 Dec 02:26 (after the `run.viewer` fix) |
| `70a2551` | Sprint 008 docs merged | `0a145247` → `00005-s4w` | `48214788082` → `710606a37a9abb40`, 9 Dec 02:39 |
| `2cf4df1` | Sprint 008 closed | `e8d53db4` → `00006-c4m` | `48214858679` → `e6a48f63e469b521`, 9 Dec 02:40 |
| `45b4882` | Sprint 009 T4: browser journeys | `6115ba6e` → `00007-htq` | `48282333151` → `72b9b1ef4179bf8c`, 9 Dec 10:33 |
| `d62254a` | Merge of PR #30 | `fc6474d3` → `00008-2th` | `48409566692` → `9d6c82d53ee3a35a`, 9 Dec 21:29 |
| `99c9a36` | Sprint 010 GUI v2.1, after 10's R2 | `008b4520` → `00009-w2j` | `48645683644` → `8f13c6f4f7914fe3`, 10 Dec 20:57 |
| `ab386a8` | SPRINT-012 tip: register, connect Drive, close into a copy | `6f60cb62` → `00010-fwf` | `49010709817` → `b5450791220d4a56`, 12 Dec 18:34 |

All of these builds and runs succeeded. Each Hosting release message reads `dev <commit>`.

## 99c9a36: the release 10's R2 asks for

- **Request:** Pablo asked 00 on 10 December: "please deploy to dec when posable". 00 fast-forwarded `dev` from `d62254a` to `99c9a36` (nine commits) at about 20:50 UTC.
- **Backend:** build `008b4520` ran from 20:56:36 to 20:58:37. Image tag `lifebuckets-chat:99c9a36…`. Revision `lifebuckets-chat-00009-w2j` serves 100% in northamerica-northeast1.
- **Website:** run `48645683644` succeeded. Live release `8f13c6f4f7914fe3` at 20:57:43.
- **Checks (11):**
  - `/` returns 200, and `/api/chatkit/health` returns 200 through the site.
  - Anonymous `POST` to `/api/tracker/changes`, `/api/chatkit/ask` and `/api/chatkit` returns 401.
  - The site's lazily loaded JS chunks include the v2.1 screen text: "Awareness" (6), "Planned ahead" (2) and "not yet saved" (1).
- **Not checked:** a signed-in walkthrough of v2.1. That's Pablo's hosted acceptance.

## ab386a8: SPRINT-012 on dev

- **Request:** Pablo asked on 12 December, with the dev path pre-approved. 00 fast-forwarded `dev` from `99c9a36` to `ab386a8`.
- **Backend:** build `6f60cb62` started at 18:33:52 and succeeded. Revision `lifebuckets-chat-00010-fwf` serves 100%, with image tag `ab386a89b085…`.
- **Website:** run `49010709817` succeeded. Live version `b5450791220d4a56` was released at 18:34:44. `firebase.json` now has the one `/api/**` rewrite.
- **Checks (11):**
  - `/` and `/api/chatkit/health` return 200.
  - Anonymous `GET` to `/api/registration` and `/api/tracker` returns 401, and `GET /api/drive/connect` returns 405.
  - The JS has "Register" (7), "Connect Google Drive" (7), "Disconnect Google" (3) and "Close account" (2).
  - The new revision has no ERROR log lines.
- **Not yet working:** Drive connect. The service has none of the four `LIFEBUCKETS_OAUTH_*` and `LIFEBUCKETS_KMS_KEY` settings. They wait for Pablo's client (page 26, step 2) and the secret's value. The env list is unchanged from 99c9a36.

## Rollback

To go back one release, send Cloud Run traffic to the previous revision (`00009-w2j`) and roll Hosting back to `8f13c6f4f7914fe3`, as described in [page 20, part 7](20-push-to-deploy/07-rollback-and-lessons.md). Revert the commit on `dev` too, or the next push redeploys it. A rollback leaves the migrated `members` and `allowlist` documents in place. **UNVERIFIED:** no dev rollback has been run yet.

## Before push-to-deploy

- Revisions `00002-xnt` and `00003-xt7` (8 December) came from the trigger setup and its build-context fix.
- Hosting release `a4c888cf97188495` was the hand-run first release ([page 19](19-sprint-007-dev-release-1.md)).
