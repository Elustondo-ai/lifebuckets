# Integration account token

[Source: integration.py](integration.py) gets the dedicated integration account's short-lived access token by impersonation (05's pages 41 and 43; Pablo's Q1, 13 December 2026). The account, `lifebuckets-drive` on dev, has no key and no project role; only the Cloud Run runtime identity holds Token Creator on it.

| Interface | Contract |
| --- | --- |
| `IntegrationAccount(http, account, clock)` | Needs a full `…iam.gserviceaccount.com` address. |
| `access_token()` | Asks IAM Credentials `generateAccessToken` as the runtime identity (`HttpClient(runtime=True)`) for a one-hour token with the account's own Drive scope, and keeps it in memory until two minutes before it expires. A refusal or an answer without a token raises `GoogleError` and caches nothing. |
| `forget()` | Drops the cached token. |
| `minted` | How many tokens this instance minted, for the proof's evidence; never the token. |

The account's scope isn't a member's consent: its Drive holds only what members share with it, and [folders.py](folders.md) checks every reach. No new dependency: `google-auth` already provides the runtime session. Tests: [test_gwi_integration.md](../tests/test_gwi_integration.md).
