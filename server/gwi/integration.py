"""The integration account's short-lived token (05's pages 41 and 43; Pablo's Q1, 13 December 2026).

LifeBuckets reaches the folders members share as one dedicated service account, `lifebuckets-drive` on dev, which has
no key and no project role. The Cloud Run runtime identity holds Token Creator on that account only, and asks the IAM
Credentials API for an access token by impersonation. The token lives in memory until shortly before it expires; it is
never stored, logged or returned. The account's reach is only what members share with it, and LifeBuckets' own root
checks (`server/gwi/folders.py`) stand between every route and that reach.
"""
import time
from datetime import datetime
from urllib.parse import quote

# The account's own scope. It isn't a member's consent: the account's Drive holds only what members shared with it.
ACCOUNT_SCOPE = "https://www.googleapis.com/auth/drive"
IAM_URL = "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/{account}:generateAccessToken"
LIFETIME_SECONDS = 3600
MARGIN_SECONDS = 120


def valid_account(account):
    return isinstance(account, str) and account.endswith(".iam.gserviceaccount.com") and "@" in account \
        and len(account) <= 200 and all(c.isalnum() or c in "@.-" for c in account)


def expiry(value, fallback):
    """The token's expiry as epoch seconds, from IAM's RFC 3339 `expireTime`, or `fallback` if it is missing."""
    if not isinstance(value, str):
        return fallback
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return fallback


class IntegrationAccount:
    """Tokens for the integration account, minted through the runtime identity's own credentials."""

    def __init__(self, http, account, clock=time.time):
        if not valid_account(account):
            raise ValueError("Declare the integration account's full address")
        self.http, self.account, self.clock = http, account, clock
        self._token, self._expires = None, 0.0
        self.minted = 0   # how many tokens this instance has minted, for the proof's evidence; never the token

    async def access_token(self):
        if self._token and self._expires - MARGIN_SECONDS > self.clock():
            return self._token
        body = await self.http.request("POST", IAM_URL.format(account=quote(self.account, safe="@.")), runtime=True,
                                       json={"scope": [ACCOUNT_SCOPE], "lifetime": f"{LIFETIME_SECONDS}s"})
        token = body.get("accessToken")
        if not isinstance(token, str) or not token:
            from server.gwi import GoogleError
            raise GoogleError(None, "no_token")
        self._token, self._expires = token, expiry(body.get("expireTime"), self.clock() + LIFETIME_SECONDS)
        self.minted += 1
        return token

    def forget(self):
        self._token, self._expires = None, 0.0
