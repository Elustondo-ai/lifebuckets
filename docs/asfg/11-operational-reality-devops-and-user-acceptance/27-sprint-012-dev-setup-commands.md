# SPRINT-012: exact dev setup commands and console steps

These are the exact commands and clicks for [page 26](26-sprint-012-dev-oauth-setup.md)'s DS2 to DS6 on lifebuckets-dev. The setting names come from 09's T1 as 00 relayed them on 12 December; at `57d8012` the code does not read them yet (wiring is T7).
**Status.** ASFG-11, 12 December 2026. **DS3 and DS4 were run on 12 December** with Pablo's yes, and 11 confirmed them read-only (page 26). DS5 was done on 12 December by 09's migration script and one REST write, so the allowlist holds 2 documents (page 26). DS2, the secret value and DS6b are not run yet. 09's `deploy.py --oauth-client-id` may replace DS6b's command. Each block needs Pablo's own yes, one at a time. `<OWNER_EMAIL>` and `<CLIENT_ID>` are placeholders; never write their values into a file.

```mermaid
flowchart LR
    c2["DS2 client<br/>(Pablo, console)"] --> c3["DS3 secret container<br/>(agent)"] --> v["Secret value<br/>(Pablo only)"] --> c4["DS4 KMS<br/>(agent)"] --> c5["DS5 allowlist<br/>(agent)"] --> c6["DS6b service settings<br/>(agent, after T7)"]
```

## DS2, Pablo in the console
1. Open console.cloud.google.com → project **LifeBuckets Dev** → **Google Auth Platform → Clients → + Create client**.
2. Set **Application type** to Web application and **Name** to `LifeBuckets dev server`.
3. Under **Authorized JavaScript origins**, click Add URI and enter `https://lifebuckets-dev.web.app`.
4. Under **Authorized redirect URIs**, click Add URI and enter `https://lifebuckets-dev.web.app/api/drive/callback`. Then click **Create**.
5. The dialog shows the client ID and secret. Give the client ID to 00 (it is not secret). Keep the dialog open, or download the JSON to your own disk, and add the secret value as below. Never paste it into a chat.

## DS3, agent
```bash
gcloud secrets create lifebuckets-oauth-client-secret --project lifebuckets-dev --replication-policy=user-managed --locations=northamerica-northeast1
gcloud secrets add-iam-policy-binding lifebuckets-oauth-client-secret --project lifebuckets-dev --member="serviceAccount:lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com" --role=roles/secretmanager.secretAccessor
```
**The secret value, Pablo only.** In the console: **Security → Secret Manager → lifebuckets-oauth-client-secret → + New version**. Paste the secret into **Secret value**, leave "Disable all past versions" unticked, and click **Add new version**. Then delete any downloaded JSON. An agent then checks with `gcloud secrets versions list lifebuckets-oauth-client-secret --project lifebuckets-dev`, which shows metadata only, and never runs `versions access`.

## DS4, agent
```bash
gcloud services enable cloudkms.googleapis.com --project lifebuckets-dev
gcloud kms keyrings create lifebuckets --location northamerica-northeast1 --project lifebuckets-dev
gcloud kms keys create refresh-tokens --keyring lifebuckets --location northamerica-northeast1 --project lifebuckets-dev --purpose=encryption --protection-level=software --rotation-period=90d --next-rotation-time=2027-03-12T00:00:00Z
gcloud kms keys add-iam-policy-binding refresh-tokens --keyring lifebuckets --location northamerica-northeast1 --project lifebuckets-dev --member="serviceAccount:lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com" --role=roles/cloudkms.cryptoKeyEncrypterDecrypter
```
`LIFEBUCKETS_KMS_KEY` is `projects/lifebuckets-dev/locations/northamerica-northeast1/keyRings/lifebuckets/cryptoKeys/refresh-tokens`.

## DS5, agent
```bash
E=$(printf %s '<OWNER_EMAIL>' | tr '[:upper:]' '[:lower:]'); curl -sS -X PATCH -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "Content-Type: application/json" "https://firestore.googleapis.com/v1/projects/lifebuckets-dev/databases/lifebuckets-links/documents/allowlist/${E/@/%40}?currentDocument.exists=false" -d '{"fields":{"addedOn":{"timestampValue":"2026-12-12T00:00:00Z"},"addedBy":{"stringValue":"ASFG-11"}}}' | grep -o '"name": "[^@]*'
```
It fails if the document already exists. The output is cut before the `@`. **Assumed:** the code checks only that the document exists; 08 or 09 confirm the field names.

## DS6b, agent, only after T7 is deployed
```bash
gcloud run services update lifebuckets-chat --region northamerica-northeast1 --project lifebuckets-dev --update-env-vars="LIFEBUCKETS_OAUTH_CLIENT_ID=<CLIENT_ID>,LIFEBUCKETS_OAUTH_REDIRECT_URI=https://lifebuckets-dev.web.app/api/drive/callback,LIFEBUCKETS_KMS_KEY=projects/lifebuckets-dev/locations/northamerica-northeast1/keyRings/lifebuckets/cryptoKeys/refresh-tokens" --update-secrets="LIFEBUCKETS_OAUTH_CLIENT_SECRET=lifebuckets-oauth-client-secret:1"
```
