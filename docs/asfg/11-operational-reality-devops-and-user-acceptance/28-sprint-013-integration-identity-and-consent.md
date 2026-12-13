# SPRINT-013: the integration identity and the move to `drive.file` on dev

This page answers 07's [page 44](../07-planning/44-sprint-013-planning-brief.md) for 11. It covers the hybrid model's service account (assignment §4.2, §9.5) and the dev consent-screen change. Test accounts are on [page 29](29-sprint-013-test-accounts-and-folders.md), the migration on [page 30](30-sprint-013-migration-and-rollback.md), and F5 on [page 31](31-sprint-013-oauth-codes-in-logs.md). The baseline is pages [26](26-sprint-012-dev-oauth-setup.md) and [27](27-sprint-012-dev-setup-commands.md).
**Status.** ASFG-11, 13 December 2026. Planning only: nothing changed in Google Cloud. Each change below needs Pablo's own yes, in the approved sprint. Production is out of scope.
**Read-only facts, 13 December.**
- `lifebuckets-dev` has **no organization** above it, so the org policy that blocks key creation can't be set.
- The runtime identity `lifebuckets-chat` has no user-managed keys. It is also today's sharing address (`LIFEBUCKETS_TRACKER_SHARE_WITH`).
- `iamcredentials`, Drive, Sheets and Docs APIs are enabled.
- The default compute account, used by the build trigger, holds project **Editor**.

```mermaid
flowchart LR
    u["User's folder<br/>(shared as Editor)"] --- sa["lifebuckets-drive<br/>no keys, no project roles"]
    run["Cloud Run runtime<br/>lifebuckets-chat"] -->|"Token Creator on<br/>that account only"| sa
    run -->|"user's drive.file grant<br/>(KMS-encrypted)"| own["Files the user owns"]
```

*Figure: Drive reach through sharing goes only via an explicit impersonation call. Nothing in the service holds it by default.*

## Which identity: a dedicated one (recommended to 05)

- **The runtime identity** would add every user's folder to an account that already holds Firestore, KMS and the client secret, and any code in the service would reach those folders by default.
- **A dedicated `lifebuckets-drive`** reaches Drive only when the integration adapter asks for a short-lived token. It can be **disabled alone** as a kill switch without stopping the app. Its address, which users copy, never changes with deploys.
- **Separate per environment:** `lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com` now. A prod twin in `lifebuckets-bd43d` comes later, so a dev share never reaches prod.

## The dev setup, after Pablo's yes

| # | Change | Tool | Undo |
| --- | --- | --- | --- |
| I1 | `gcloud iam service-accounts create lifebuckets-drive --project lifebuckets-dev --display-name="LifeBuckets Drive (dev)" --description="Folder collaborator; no keys; impersonation only"` | Agent | Disable, then delete |
| I2 | `gcloud iam service-accounts add-iam-policy-binding lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com --project lifebuckets-dev --member=serviceAccount:lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com --role=roles/iam.serviceAccountTokenCreator` | Agent | Remove the binding |
| I3 | For 06's experiments run from a laptop: the same role for Pablo's user, removed when the experiments end. **UNVERIFIED** whether Owner already allows impersonation. | Agent | Remove the binding |
| I4 | Give the service the account's address as an env var (09 names it), with `--update-env-vars`, never `--set-env-vars` | Agent, after 09's code | Previous revision |
| I5 | A recurring check: `gcloud iam service-accounts keys list --iam-account <SA> --managed-by=user` must print nothing | Agent, read-only | n/a |

**Done, 13 December (Pablo's Q1: a dedicated account per environment, no keys, short-lived credentials).** 00 ran I1 and I2 with Pablo's approval. 11 verified read-only:
- the display name is "LifeBuckets Drive integration (dev)", and the account is enabled;
- it has **0 user-managed keys** and **0 project roles**, and its only binding is Token Creator for `lifebuckets-chat`.
**I3 is not needed** (06, 13 December): the deployed endpoint gets the account's tokens through `lifebuckets-chat`'s Token Creator. I4 is not done: the service has no such variable yet.

**Audit and quota (05; each needs Pablo's yes).**
- **Data Access audit logs: ON since 13 December** (Pablo's yes in 11's chat, after 00 relayed the sprint approval). 11 added only `iam.googleapis.com` with `DATA_READ` to the project's audit configuration. A read-back showed all 21 IAM bindings unchanged. **To check in phase 1:** whether the account's token requests appear, under `iam.googleapis.com` or `iamcredentials.googleapis.com`. Undo: remove the `auditConfigs` entry.
- **Quota, read from Service Usage's live values on 13 December** (effective equals default, with no overrides). Sheets allows 60 reads and 60 writes a minute per user per project, and 300 each per project. Drive allows 12,000 queries a minute both per user and per project, and 325,000 query-cost units a minute per user, 1,000,000 per project. The integration account counts as **one user** for both APIs, across every tenant. Tracker reads and writes now use each member's own `drive.file` token (05 page 41), so the account only discovers and checks. Its Drive share is far below these limits for a few users.
- **Raising a quota** is a request Google reviews. It needs a paid billing account (dev has billing enabled), isn't guaranteed, and is **never** done by adding projects or accounts. It belongs before more users are invited, not in SPRINT-013.

The integration account gets **no project role**: its only reach is what users share. Whether a service-account token with a Drive scope has its own policy duties is 05's question (§10).

## The consent screen: `drive.file` only, removed last

1. **During the sprint, keep `drive` listed, on dev only.** Q4 is decided A: removed at M5. Until then `drive` is **never requested**, the server refuses any grant that includes it, and a rollback offers no full-drive re-consent (page 30). Production never lists `drive`, and dev drops it before any brand-verification submission (05 and google-verification). The sprint's code asks only for `openid` and `drive.file`, with no email scope (05 page 43).
   - The stored grant already holds `userinfo.profile`, which isn't on the list, so a request isn't limited to the list.
   - The server must refuse to store a grant whose scopes include `drive`.
2. **After the migration is accepted, with Pablo's yes:** in the console, Data access → remove `.../auth/drive` → Save. This is console only.
3. **Evidence, twice:** a disposable account consents to a `drive.file`-only request (a) while `drive` is still listed and (b) after it is removed. Each time Pablo screenshots Google's real consent page with no address visible. **UNVERIFIED:** whether the "requires verification" banner and the 100-user cap disappear. Google's Audience page says the cap applies to unapproved sensitive or restricted scopes.
4. **Delete the "LifeBuckets Drive proof" client** once 06 no longer needs it, with Pablo's yes.
5. **For 08's onboarding (GUI 34–36).** The "Check it yourself" link opens `https://myaccount.google.com/linkedapps`, which Google calls the **linked apps page** ([Google Account Help 13533235](https://support.google.com/accounts/answer/13533235), read 13 December). Users see and remove LifeBuckets' access there. The folder's own Share dialog shows the integration account. The unverified-app row stays as 08 draws it until screenshots (a) and (b) above show the live screen.
