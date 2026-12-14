"""The integration account's short-lived token through IAM impersonation (05's page 43; Pablo's Q1)."""
import pytest
from server.gwi import GoogleError
from server.gwi.integration import ACCOUNT_SCOPE, IntegrationAccount, valid_account

ACCOUNT = "lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com"


class Http:
    def __init__(self, answers):
        self.answers, self.calls = list(answers), []

    async def request(self, method, url, **kwargs):
        self.calls.append((method, url, kwargs))
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer


class Clock:
    def __init__(self):
        self.now = 1_700_000_000.0

    def __call__(self):
        return self.now


async def test_a_token_is_minted_by_impersonation_as_the_runtime_identity_and_cached():
    clock = Clock()
    http = Http([{"accessToken": "tok-1", "expireTime": "2023-11-14T23:13:20Z"}])
    account = IntegrationAccount(http, ACCOUNT, clock=clock)
    assert await account.access_token() == "tok-1"
    assert await account.access_token() == "tok-1"
    method, url, kwargs = http.calls[0]
    assert len(http.calls) == 1 and method == "POST" and kwargs["runtime"] is True
    assert url == ("https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/"
                   + ACCOUNT + ":generateAccessToken")
    assert kwargs["json"] == {"scope": [ACCOUNT_SCOPE], "lifetime": "3600s"}
    assert account.minted == 1


async def test_a_new_token_is_minted_shortly_before_the_old_one_expires():
    clock = Clock()
    http = Http([{"accessToken": "tok-1"}, {"accessToken": "tok-2"}])
    account = IntegrationAccount(http, ACCOUNT, clock=clock)
    assert await account.access_token() == "tok-1"
    clock.now += 3600 - 60
    assert await account.access_token() == "tok-2" and account.minted == 2


async def test_an_answer_without_a_token_and_a_refusal_both_fail_and_cache_nothing():
    account = IntegrationAccount(Http([{}, GoogleError(403, "PERMISSION_DENIED")]), ACCOUNT, clock=Clock())
    with pytest.raises(GoogleError):
        await account.access_token()
    with pytest.raises(GoogleError) as refused:
        await account.access_token()
    assert refused.value.status == 403 and account.minted == 0


def test_only_a_service_account_address_is_accepted():
    assert valid_account(ACCOUNT)
    for bad in ("someone@example.test", "", None, "x@y.iam.gserviceaccount.com/../z", "a b@x.iam.gserviceaccount.com"):
        assert not valid_account(bad)
    with pytest.raises(ValueError):
        IntegrationAccount(Http([]), "someone@example.test")
