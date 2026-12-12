# SPRINT-012: the dev setup for Drive access, one change at a time

This is the ordered list of cloud changes that 05's design ([page 24](../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md), [page 29](../05-high-level-design-and-architecture/29-sprint-012-proposed-adrs.md)) needs on lifebuckets-dev. The design uses the full `drive` scope, Google's web-server flow with `access_type=offline`, a callback at `/api/drive/callback`, a KMS-encrypted refresh token, and a deployment limited to authorized personal users. It replaces the dev part of [page 23](23-sprint-012-oauth-consent-and-client.md).
**Status.** ASFG-11, 12 December 2026. Each step needs Pablo's own yes, one at a time. Production is not touched.
**Done.** Step 1 was done on 12 December, with Pablo's yes in 00's chat, by 00 in his Chrome. 00 acknowledged Google's "Verification required" notice with Continue and submitted nothing. 11 confirmed it read-only the same day:
- non-sensitive: `userinfo.email`, `openid`, `drive.file`;
- sensitive: none;
- restricted: `drive`, "Approval required";
- still In production, 0 of 100 users.
Both pages now show "Your app requires verification", which is expected and was not submitted. Steps 2 to 6 still wait.
**Read-only baseline, 12 December.**
- **Consent screen:** External, **In production** (so the Testing conflict is settled), 0 of 100 users.
- **Data access:** only `drive.file`.
- **Clients:** "Web client (auto created by Google Service)" (5 Dec) and "LifeBuckets Drive proof" (11 Dec).
- **APIs:** Drive, Sheets, Picker, Firestore and Secret Manager are on; **Cloud KMS is off**.
- **Database:** `lifebuckets-links` exists, and the runtime identity `lifebuckets-chat` has `datastore.user` on it.
- **Service:** max instances 1, and no OAuth settings yet.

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
| 2 | **Clients → Create client → Web application**, named "LifeBuckets dev server". Redirect URI `https://lifebuckets-dev.web.app/api/drive/callback`. JavaScript origin `https://lifebuckets-dev.web.app` (the Picker runs there). Add a localhost URI only if 09 asks for one. | Console only: Pablo | The client ID is not secret; it goes in step 6. **UNVERIFIED:** whether the console shows the secret again later. Have step 3 open in the next tab and copy it across, never into a chat. Keep the proof client until 06 ends. Undo: delete the client. |
| 3 | **Secret `lifebuckets-oauth-client-secret`**, in `northamerica-northeast1`, then grant the runtime identity `secretAccessor` on that secret only. | Agent (gcloud) creates the empty secret and the binding. **Pablo adds the value** | Pablo enters the value himself, in one of two ways. In the console: Secret Manager → the secret → **New version** → paste. Or in his own Terminal app, not a Claude terminal tab, running `gcloud secrets versions add lifebuckets-oauth-client-secret --data-file=- --project lifebuckets-dev`, then paste and press Ctrl-D. Agents only list versions and never run `versions access`. Undo: disable the version. |
| 4 | Enable `cloudkms.googleapis.com`. Create key ring `lifebuckets` and key `refresh-tokens` (symmetric encryption, software, 90-day rotation) in `northamerica-northeast1`. Grant the runtime identity `roles/cloudkms.cryptoKeyEncrypterDecrypter` on **that key only**. | Agent (gcloud) | Key rings cannot be deleted. A key version can only be scheduled for destruction, and losing the key loses every stored token (users reconnect). Small monthly cost per key version. Undo: remove the binding, disable the key. |
| 5 | **The allowlist of Google accounts.** 11's view: an env var `LIFEBUCKETS_ALLOWED_EMAILS` on the service, checked against the verified email at Register and at the callback. It keeps addresses out of Git and docs, and push-to-deploy keeps it (`--image` only). A change makes a new revision. The alternative is a Firestore document in `lifebuckets-links`, changed without a revision. | 05/08 choose; agent sets it with gcloud | Pablo dictates the addresses in his own console or terminal, or the agent sets them from his words with masked reporting. The allowlist also guards the 100-user cap: only listed accounts reach consent. |
| 6a | Picker browser key: `gcloud services api-keys create`, restricted to `picker.googleapis.com` and the referrer `https://lifebuckets-dev.web.app/*`. The app ID is the project number. | Agent (gcloud); key and ID set as GitHub `dev` variables (`gh variable set`) | A browser key is not secret, but keep it restricted. **UNVERIFIED** that the Picker accepts a server-minted token (05 page 26). |
| 6b | One `gcloud run services update lifebuckets-chat` with `--update-env-vars` (client ID, redirect URI, KMS key name, allowlist) and `--update-secrets` (client secret). | Agent (gcloud), **after** 09's code reads them | Use `--update-*`, never `--set-*`, which would wipe today's variables. 09 must add the same names to `scripts/chatkit/deploy.py`, whose `--set-env-vars` would otherwise drop them. Undo: route traffic back to the previous revision. |
| 6c | `firebase.json`: one `/api/**` rewrite to the service. Optional: a Firestore TTL policy on the callback-state collection (`gcloud firestore fields ttls update`). | Code (09), shipped by push. TTL by agent | No console step. Max instances stays 1 (05 page 27). |

**Checks after step 6.**
- Health returns 200.
- An anonymous call to `/api/drive/callback` without valid state is refused.
- The consent screen lists `drive`.
- After Pablo's first connect, the logs hold no token value.
- The secret has one enabled version.
- The KMS key's IAM lists only the runtime identity.
