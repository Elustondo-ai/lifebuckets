# SPRINT-012: OAuth consent screen and client for `drive.file`

This page answers 11's first question on 07's [page 42](../07-planning/42-sprint-012-owner-questions.md): what the consent screen and OAuth client need, on dev and then production, for Pablo's D2 (user OAuth with `drive.file`, files in the user's own My Drive). Accounts and D3 are on [page 24](24-sprint-012-test-accounts-and-first-close.md).
**Status.** ASFG-11, 11 December 2026. **Partly superseded on 12 December** by Pablo's full `drive` scope and server code flow: [page 26](26-sprint-012-dev-oauth-setup.md) holds the current dev setup list. Proposed; nothing has been changed in any console. Every change below needs Pablo's explicit yes. The design of tokens and consent belongs to 05, shared with Team 002.
**Sources.** A read-only look at lifebuckets-dev on 11 December, and Google's documentation as read that day. Google facts are **per Google docs** and were not tested here.

## Today (dev, read-only)

- **Sign-in.** Firebase Auth's Google provider is enabled. The authorized domains are `localhost`, `lifebuckets-dev.firebaseapp.com` and `lifebuckets-dev.web.app`. It asks only for basic profile scopes.
- **Tracker access.** The server reads and writes Sheets as its own runtime service account, which each user's tracker is shared with. No user token is used.
- **APIs.** Drive and Sheets are enabled. The Picker API was **not** enabled on 11 December; it was on by 12 December.
- **Console access.** The consent screen can't be read or set from `gcloud`, because Google is shutting down the IAP OAuth admin API. So it is console-only: Pablo does it in Google Auth Platform, with 11 guiding.

## What each project needs (dev first, then production)

| Item | Need | Note |
| --- | --- | --- |
| Audience | User type **External** | Consumer Gmail accounts must be able to sign in |
| Data access | `openid`, `email`, `profile` and `drive.file` only | Per Google docs, `drive.file` is **non-sensitive**, so verification isn't mandatory. Don't add `drive` or `spreadsheets`. Whether the Sheets API accepts a `drive.file` token for created and picked files is for 06's proof to show. |
| Publishing status | Dev: **Testing** during the proof, with the test users listed (page 24). Then **In production**. Prod: **In production**. | Per Google docs, in Testing a refresh token expires after **7 days**. A close-day copy that relies on a stored refresh token would break weekly on dev. |
| Branding | App name, support email, developer contact, privacy policy URL | Per Google docs, showing the name and logo needs brand verification, which needs a homepage on a **domain you own**. `*.web.app` can't be verified by its user, so a production custom domain is a decision for Pablo. Without it, the consent screen shows no LifeBuckets branding (inferred). |
| OAuth client | A Web application client: either a dedicated one, or Firebase's auto-created one (05 decides) | JavaScript origins: the site's `web.app` and `firebaseapp.com`, plus `localhost` on dev only. A redirect URI is needed only if 05 picks a server-side code exchange. Any client secret goes to Secret Manager, readable only by the runtime account. |
| Picker | Enable the Picker API. Use a browser API key restricted to the site's referrers and to the Picker API. Set the app ID to the project number. | **UNVERIFIED**: Google's overview doesn't state the app ID. 06's proof must show that a picked existing tracker becomes accessible under `drive.file`. |

## Watch-outs for the shared design

- **Team 002's scopes.** Calendar and Tasks scopes are sensitive in Google's classification (**UNVERIFIED** here). If one consent screen carries them alongside `drive.file`, production needs full app verification, which takes weeks. Keep `drive.file` working on its own, or ask for scopes incrementally.
- **Production steps.** Production push-to-deploy is deferred, so production needs the same console steps plus a hand-run release (pages 03 and 16).
- **The runtime account's sharing.** It stays until the folder path is proven for every linked user (page 24).
