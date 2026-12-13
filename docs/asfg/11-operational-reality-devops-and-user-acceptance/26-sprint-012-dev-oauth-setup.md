# SPRINT-012: the dev setup for Drive access, one change at a time

This is the ordered list of cloud changes that 05's design ([page 24](../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md), [page 29](../05-high-level-design-and-architecture/29-sprint-012-proposed-adrs.md)) needs on lifebuckets-dev. The design uses the full `drive` scope, Google's web-server flow with `access_type=offline`, a callback at `/api/drive/callback`, a KMS-encrypted refresh token, and a deployment limited to authorized personal users. It replaces the dev part of [page 23](23-sprint-012-oauth-consent-and-client.md).
**Status.** ASFG-11, 12 December 2026. Each step needs Pablo's own yes, one at a time. Production is not touched.
**Done.** Step 1 was done on 12 December, with Pablo's yes in 00's chat, by 00 in his Chrome. 00 acknowledged Google's "Verification required" notice with Continue and submitted nothing. 11 confirmed it read-only the same day:
- non-sensitive `userinfo.email`, `openid`, `drive.file`; no sensitive scope; restricted `drive` ("Approval required"); still In production, 0 of 100 users.
Both pages now show "Your app requires verification", which is expected and was not submitted. Steps 3 and 4 were done on 12 December, each with Pablo's yes, by 00 with page 27's commands. 11 confirmed them read-only:
- the secret exists in `northamerica-northeast1`, user-managed, with **0 versions**, and only `lifebuckets-chat` holds `secretAccessor`;
- KMS is enabled. Key `refresh-tokens` is ENCRYPT_DECRYPT, software, rotating every 90 days from 12 March 2027, with an ENABLED primary, and only `lifebuckets-chat` holds `cryptoKeyEncrypterDecrypter`.
Pablo then approved the whole dev path at once ("Yes, do all of it", 00's chat, 12 December). 00 did the following, and 11 confirmed it read-only the same day:
- `docs.googleapis.com` is enabled;
- step 5: `members-from-links.py --apply` ran after a dry run and migrated Pablo's uid into an allowlist entry and one `linked_no_folder` member. Its approval file lived only in a scratch folder and is deleted;
- step 5: the test account's allowlist entry was added through Firestore REST, so there were 2 allowlist documents, with lower-case ids. Later on 12 December, with Pablo's approval in chat, 00 added two more (Firestore REST `createDocument`, fields `addedAt` and `by`) for a family member's two Google accounts. The allowlist now holds **4 documents**: Pablo's main account, the test account and those two. Addresses are never recorded, since the repo is public;
- 09's `deploy.py` now creates the KMS key and the secret idempotently and takes `--oauth-client-id`.
Steps 2 and 6b were done on 12 December, so **every step is now done**. 11 confirmed them read-only:
- **Step 2:** Pablo created the client "LifeBuckets dev server" and stored its secret himself as version 1, enabled at 22:05 UTC. 00's check against Google's authorize endpoint reached sign-in, with no `invalid_client` or `redirect_uri_mismatch`.
- **Step 6b:** revision `lifebuckets-chat-00011-qqw` (image `ab386a8`) serves 100%, with all four settings (the secret pinned to version 1). Health returns 200, and an anonymous `POST /api/drive/connect` returns 401 `signed_out`. Rollback is `00010-fwf`. Push-to-deploy only replaces the image, so the settings survive pushes.
- **First real connect, 13 December (UTC), revision `00011-qqw`.** A family tester on a newly allowlisted account connected Drive, and Pablo confirmed "it worked". The logs (read by 11) show:
  - three connect-and-callback rounds, each `connected` (00:09, with its callback at 00:13, then 00:22 and 00:23), each followed by `folders ok`;
  - then `drive.list` ok, two `drive.create` ok, `setup ok` at 00:23:20, `tracker read` and `cycle` ok, and three `changes` ok (google 200);
  - no ERROR lines.
- **Follow-up: rotate the secret after the dev test.** It appeared in a screenshot in 00's chat. Add a new secret on the client, store it as version 2, point the service at `:2`, then disable the old secret and version 1. Its value is never recorded. The exact commands and console clicks are on [page 27](27-sprint-012-dev-setup-commands.md).
**Read-only baseline, 12 December.**
- **Consent screen:** External, **In production** (so the Testing conflict is settled), 0 of 100 users. **Data access:** only `drive.file`.
- **Clients:** "Web client (auto created by Google Service)" (5 Dec) and "LifeBuckets Drive proof" (11 Dec). **APIs:** Drive, Sheets, Picker, Firestore and Secret Manager are on; **Cloud KMS is off**.
- **Database:** `lifebuckets-links` exists, and the runtime identity `lifebuckets-chat` has `datastore.user` on it. **Service:** max instances 1, and no OAuth settings yet.

```mermaid
flowchart LR
    s1["1 drive scope<br/>(console)"] --> s2["2 OAuth client<br/>(console)"] --> s3["3 secret: Pablo<br/>types the value"] --> s4["4 KMS key<br/>(gcloud)"] --> s5["5 allowlist"] --> s6["6 Picker key, service<br/>settings (gcloud)"]
    classDef pablo fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s1,s2,s3 pablo
```

*Figure: Yellow steps are console-only or need Pablo's hands. The rest an agent can run with gcloud after his yes.*

| # | Change | Who / tool | Notes and undo |
| --- | --- | --- | --- |
| 1 | **Data access → Add or remove scopes:** add `.../auth/drive`, plus `openid` and `.../auth/userinfo.email` for the account match. Keep `drive.file` until 06's proof ends. Save. | Console only: Pablo | `drive` is **restricted**. Every user sees Google's "unverified app" screen and must click through. Grants count against a lifetime cap of **100 users** for the project, which cannot be reset. Undo: remove the scope (users already counted stay counted). |
| 2 | **Clients → Create client → Web application**, named "LifeBuckets dev server". Redirect URI `https://lifebuckets-dev.web.app/api/drive/callback`. JavaScript origin `https://lifebuckets-dev.web.app` (the Picker runs there). Add a localhost URI only if 09 asks for one. | Console only: Pablo | The client ID is not secret; it becomes `LIFEBUCKETS_OAUTH_CLIENT_ID` in step 6b. The redirect URI must equal `LIFEBUCKETS_OAUTH_REDIRECT_URI` exactly. **UNVERIFIED:** whether the console shows the secret again later. Have step 3 open in the next tab and copy it across, never into a chat. Keep the proof client until 06 ends. Undo: delete the client. |
| 3 | **Secret `lifebuckets-oauth-client-secret`**, in `northamerica-northeast1`, then grant the runtime identity `secretAccessor` on that secret only. The service reads it as `LIFEBUCKETS_OAUTH_CLIENT_SECRET`. | Agent (gcloud) creates the empty secret and the binding. **Pablo adds the value** | Pablo enters the value himself, in one of two ways. In the console: Secret Manager → the secret → **New version** → paste. Or in his own Terminal app, not a Claude terminal tab, running `gcloud secrets versions add lifebuckets-oauth-client-secret --data-file=- --project lifebuckets-dev`, then paste and press Ctrl-D. Agents only list versions and never run `versions access`. Undo: disable the version. |
| 4 | Enable `cloudkms.googleapis.com`. Create key ring `lifebuckets` and key `refresh-tokens` (symmetric encryption, software, 90-day rotation) in `northamerica-northeast1`. Grant the runtime identity `roles/cloudkms.cryptoKeyEncrypterDecrypter` on **that key only**. Its full resource name becomes `LIFEBUCKETS_KMS_KEY`. | Agent (gcloud) | Key rings cannot be deleted. A key version can only be scheduled for destruction, and losing the key loses every stored token (users reconnect). Small monthly cost per key version. Undo: remove the binding, disable the key. |
| 5 | **The allowlist**, decided by Pablo on 12 December: one `allowlist/{email}` document per invited Google account in `lifebuckets-links` (05 page 25). 11 maintains it, no route writes it, and it needs no env var. Write Pablo's main account first. | Agent, through Firestore's REST API (gcloud has no document command) | The email stays out of every file: commands use `<OWNER_EMAIL>`, lower-cased, and reports mask it. Browser access is already refused by `firestore.links.rules`. Undo: delete the document. |
| 6a | Picker browser key: `gcloud services api-keys create`, restricted to `picker.googleapis.com` and the referrer `https://lifebuckets-dev.web.app/*`. The app ID is the project number. | Agent (gcloud); key and ID set as GitHub `dev` variables (`gh variable set`) | A browser key is not secret, but keep it restricted. **UNVERIFIED** that the Picker accepts a server-minted token (05 page 26). |
| 6b | One `gcloud run services update lifebuckets-chat` with `--update-env-vars` for `LIFEBUCKETS_OAUTH_CLIENT_ID`, `LIFEBUCKETS_OAUTH_REDIRECT_URI` and `LIFEBUCKETS_KMS_KEY`, and `--update-secrets` for `LIFEBUCKETS_OAUTH_CLIENT_SECRET`. `CHATKIT_FIREBASE_PROJECT` is already set. | Agent (gcloud), **after** 09's code reads them | Use `--update-*`, never `--set-*`, which would wipe today's variables. 09 adds the same names to `scripts/chatkit/deploy.py` and `check-production.mjs` in T7, whose `--set-env-vars` would otherwise drop them. Undo: route traffic back to the previous revision. |
| 6c | `firebase.json`: one `/api/**` rewrite to the service. Optional: a Firestore TTL policy on the callback-state collection (`gcloud firestore fields ttls update`). | Code (09), shipped by push. TTL by agent | No console step. Max instances stays 1 (05 page 27). |

**Checks after step 6.**
- Health returns 200.
- An anonymous call to `/api/drive/callback` without valid state is refused.
- The consent screen lists `drive`.
- After Pablo's first connect, the logs hold no token value.
- The secret has one enabled version.
- The KMS key's IAM lists only the runtime identity.
