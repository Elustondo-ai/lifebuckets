# SPRINT-013: manual setup for Pablo before start

Pablo asked on 13 December (07 [page 46](../07-planning/46-sprint-013-pablos-decisions.md)): "Identify anything you need me to configure manually in Google Cloud so that we can resolve those dependencies before starting." This is that list, for "SPRINT-013 — Constrained Google Drive Integration" on lifebuckets-dev only.
**Status.** ASFG-11, 13 December 2026. Nothing has been done. **Pablo only** means console or account work no agent may do. **11 with Pablo's yes** means gcloud after Pablo's explicit yes in chat. Production is untouched. The baseline is pages [26](26-sprint-012-dev-oauth-setup.md) to [31](31-sprint-013-oauth-codes-in-logs.md).

```mermaid
flowchart LR
    pre["Before start:<br/>S1 to S9"] --> p1["Phase 1:<br/>experiments"] --> p36["Phases 3 to 6:<br/>build and deploy (S10)"] --> p7["Phase 7 and close:<br/>S11 to S13"]
    classDef pablo fill:#fef3c7,stroke:#b45309,color:#1f2937
    class pre pablo
```

*Figure: Most items come before phase 1. A few wait for the code, or for the migration's end.*

## Before start

| # | What and exact values | Who | Needed by |
| --- | --- | --- | --- |
| S1 | **Done 13 December** (Pablo's yes): empty secret `lifebuckets-hybrid-proof-client-secret` in `northamerica-northeast1` (user-managed), with `secretAccessor` for `lifebuckets-chat` only (page 27's DS3 commands, with this name) | 11 with Pablo's yes | S2 |
| S2 | **New OAuth client:** Google Auth Platform → Clients → Create client. Type: Web application. Name: `LifeBuckets hybrid proof`. No JavaScript origin. One redirect URI: **`https://lifebuckets-dev.web.app/proof-callback.html`**, 09's static page, which POSTs the code to `/api/proof/callback` (settled by 06 and 09, 13 December). A client has no scope setting: the code requests `openid` and `drive.file` only (05 page 43), from the consent screen's list. Paste the secret into S1 as a new version (Secret Manager → New version). Give 00 the client ID, which is not secret | Pablo only | Phase 1 |
| S3 | **Product client redirect (ADR-15):** in "LifeBuckets dev server", add redirect URI `https://lifebuckets-dev.web.app/drive-callback.html` (08 page 37, T5's static page). Keep `/api/drive/callback` until the migration ends | Pablo only | Phase 6 deploy (added early, it is harmless) |
| S4 | **Rotate the dev client secret (Q11):** "LifeBuckets dev server" → Add secret, then paste it into `lifebuckets-oauth-client-secret` as version 2. 11 then points the service at `:2` with `--update-secrets` and checks health and connect. Pablo disables the old secret on the client, and 11 disables version 1 | Pablo, then 11 with Pablo's yes | Before phase 1 |
| S5 | **Disable the proof client's exposed secret (Q11):** "LifeBuckets Drive proof" → its 11 December secret → Disable. The console shows it was last used on 13 December, so confirm no proof run still needs it | Pablo only | Before phase 1 |
| S6 | **T2:** a new consumer Google account, used only here. Then add its allowlist entry with Firestore REST `createDocument` (page 27), with no address written down | Account: Pablo only. Entry: 11 with Pablo's yes | Phase 1 |
| S7 | **T1's folders and files**, made by hand per page 29's table: `LB013-root` (Existing Doc, Existing Sheet, Independent file); `Nested/` (Nested Doc, plus Later file after sharing); `Nested/Deep/` (Deep Sheet); `LB013-private` (Private Doc, Private Sheet); the shortcut to Private Doc; `LB013-viewer` (Viewer share); the `To drag` set. In T2: `LB013-T2-root` and `Shared to T1`. Sharing, exactly (06 page 18): `LB013-root` to the SA and T2 as Editor; `LB013-viewer` to the SA as Viewer; `LB013-T2-root` to the SA as Editor; `Shared to T1` to T1 and the SA as Editor; everything else to nobody. The SA is `lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com`. General access stays Restricted, and "Notify people" is unticked. Moved Doc, `LB013-app-root` and Made sub are made during the run | Pablo only | Phase 1 |
| S8 | **Done 13 December by 11** (Pablo's yes; page 28). **Data Access audit logs** for token requests (06's F7: off by default, needed before the session): IAM & Admin → Audit Logs → "Identity and Access Management (IAM) API" → Data Read → Save. 11's way, setting the whole project IAM policy with gcloud, is riskier, so 11 recommends the console | Pablo (recommended), or 11 with Pablo's yes | Phase 1 |
| S9 | **Log exclusion (F5, ADR-15):** `gcloud logging sinks update _Default --project lifebuckets-dev --add-exclusion='name=oauth-callback-codes,filter=log_id("run.googleapis.com/requests") AND resource.labels.service_name="lifebuckets-chat" AND (httpRequest.requestUrl:"/api/drive/callback" OR httpRequest.requestUrl:"/api/proof/callback")'` | 11 with Pablo's yes | Phase 1, because the proof callback carries codes |

## Later in the sprint

| # | What | Who | When |
| --- | --- | --- | --- |
| S10 | Service settings for 09's code: the integration address, the flow setting and the proof secret, set with `--update-env-vars` and `--update-secrets` (never `--set-`) | 11 with Pablo's yes | Phase 6 |
| S11 | **P1 and P2** (08 page 36): two consumer accounts, then their allowlist entries | Accounts: Pablo only. Entries: 11 with Pablo's yes | Before phase 7 |
| S12 | **Consent screen (Q4 decided A):** screenshot (a) of an `openid` plus `drive.file` consent while `drive` is listed. It should show only the per-file Drive permission and no request for the email address or all of Drive. Then Data access → remove `.../auth/drive` → Save, and take screenshot (b). This is AC07 and migration step M5 (page 30) | Pablo only | After M4 and the revoke (M2, Pablo's yes per account) |
| S13 | **Clean-up (Q11):** delete the "LifeBuckets Drive proof" client (console). Delete the old Picker key with `gcloud services api-keys delete a776c85f-806a-4911-96d4-1bb75e5fe1e9 --project lifebuckets-dev`: Picker is out of SPRINT-013 (Pablo, 13 December), so C2 never runs. Disable the hybrid proof secret. Remove the legacy runtime shares (M5b) and do page 29's cleanup | Client and shares: Pablo only. Key and secret: 11 with Pablo's yes | After the gate, and at close |

**Not needed:**
- creating the integration account (done 13 December, page 28), or a new project, a custom domain, or any production change;
- a Testing-mode test-user list, since dev's consent screen is In production;
- enabling the IAM Credentials API, which is already enabled (read 13 December);
- any Picker setup: Pablo's non-negotiables rule out the Picker and Google tokens in the browser.
With the static callback page, the code never reaches Cloud Run's request log; S9 stays as a backstop.
