"""The OAuth manager against the simulated Google: the web-server code flow, its state, and what it stores."""
import logging
from urllib.parse import parse_qs, urlparse

import pytest
from server.gwi import CONNECT_SCOPES, DRIVE_SCOPE, GwiError
from server.gwi.credentials import record_id
from server.gwi.oauth import STATES, OAuthManager, state_key
from server.gwi.simulated import SimulatedComponent

EMAIL = "member@example.test"


class Clock:
    def __init__(self):
        self.now = 1_000_000.0

    def __call__(self):
        return self.now


@pytest.fixture
def world():
    clock = Clock()
    component = SimulatedComponent(clock=clock)
    component.clock_ = clock
    return component


def query(url):
    return {k: v[0] for k, v in parse_qs(urlparse(url).query).items()}


async def test_start_builds_googles_web_server_url_and_keeps_only_a_hash_of_the_state(world):
    url = await world.oauth.start("u1", "reg-1", EMAIL)
    params = query(url)
    assert url.startswith("https://accounts.google.com/o/oauth2/v2/auth?")
    assert params["access_type"] == "offline" and params["include_granted_scopes"] == "true"
    assert params["response_type"] == "code" and params["prompt"] == "consent" and params["login_hint"] == EMAIL
    assert params["scope"].split() == list(CONNECT_SCOPES) and DRIVE_SCOPE in params["scope"]
    assert params["redirect_uri"] == "http://127.0.0.1:8001/api/drive/callback"
    stored = world.docs.data[STATES]
    assert list(stored) == [state_key(params["state"])] and params["state"] not in str(stored)
    assert stored[state_key(params["state"])]["expires"] == world.clock_.now + 600


async def test_the_callback_stores_the_grant_encrypted_and_the_state_is_single_use(world):
    url = await world.oauth.start("u1", "reg-1", EMAIL)
    state = query(url)["state"]
    record = await world.oauth.callback(world.google.issue_code(EMAIL), state)
    assert (record["uid"], record["regId"]) == ("u1", "reg-1")
    grant = world.docs.data["credentials"][record_id("u1")]
    refresh = next(iter(world.google.refresh_tokens))
    assert refresh not in str(grant) and "u1" not in record_id("u1")
    assert set(grant["scopes"]) == set(CONNECT_SCOPES) and grant["kind"] == "google"
    with pytest.raises(GwiError) as again:
        await world.oauth.callback(world.google.issue_code(EMAIL), state)
    assert again.value.code == "state_invalid"


async def test_a_state_survives_a_restart_but_not_ten_minutes(world):
    state = query(await world.oauth.start("u1", "reg-1", EMAIL))["state"]
    restarted = OAuthManager(world.docs, world.google, world.credentials, "sim-client",
                             "http://127.0.0.1:8001/api/drive/callback", clock=world.clock_)
    assert (await restarted.callback(world.google.issue_code(EMAIL), state))["uid"] == "u1"
    late = query(await world.oauth.start("u1", "reg-1", EMAIL))["state"]
    world.clock_.now += 601
    with pytest.raises(GwiError) as expired:
        await world.oauth.callback(world.google.issue_code(EMAIL), late)
    assert expired.value.code == "state_invalid"


@pytest.mark.parametrize("email,scopes,verified,code", [
    ("someone-else@example.test", CONNECT_SCOPES, True, "account_mismatch"),
    (EMAIL, CONNECT_SCOPES, False, "account_mismatch"),
    (EMAIL, ("openid", "email"), True, "scope_missing"),
])
async def test_another_account_or_a_grant_without_drive_stores_nothing(world, email, scopes, verified, code):
    state = query(await world.oauth.start("u1", "reg-1", EMAIL))["state"]
    with pytest.raises(GwiError) as refused:
        await world.oauth.callback(world.google.issue_code(email, scopes, verified=verified), state)
    assert refused.value.code == code and "credentials" not in world.docs.data


async def test_a_later_consent_without_a_refresh_token_keeps_the_stored_one(world):
    await world.connect("u1", "reg-1", EMAIL)
    first = world.docs.data["credentials"][record_id("u1")]["ciphertext"]
    url = await world.oauth.start("u1", "reg-1", EMAIL)
    assert "prompt" not in query(url)
    await world.oauth.callback(world.google.issue_code(EMAIL, refresh=False), query(url)["state"])
    assert world.docs.data["credentials"][record_id("u1")]["ciphertext"] == first
    assert await world.credentials.access_token("u1")


async def test_no_stored_token_and_none_returned_asks_for_consent_again(world):
    state = query(await world.oauth.start("u1", "reg-1", EMAIL))["state"]
    with pytest.raises(GwiError) as refused:
        await world.oauth.callback(world.google.issue_code(EMAIL, refresh=False), state)
    assert refused.value.code == "consent_needed" and "credentials" not in world.docs.data
    assert query(await world.oauth.start("u1", "reg-1", EMAIL))["prompt"] == "consent"


@pytest.mark.parametrize("state", ["", "short", "x" * 200, None])
async def test_a_malformed_or_unknown_state_is_refused(world, state):
    with pytest.raises(GwiError) as refused:
        await world.oauth.callback("sim-code", state)
    assert refused.value.code == "state_invalid"


async def test_no_token_or_code_reaches_a_log(world, caplog):
    caplog.set_level(logging.DEBUG)
    await world.connect("u1", "reg-1", EMAIL)
    await world.credentials.access_token("u1")
    for secret in [*world.google.refresh_tokens, *world.google.access_tokens, EMAIL]:
        assert secret not in caplog.text


def test_the_manager_needs_a_client_and_an_https_or_local_redirect():
    from server.gwi.simulated import MemoryDocs
    for client, redirect in [("", "https://x.test/cb"), ("c", ""), ("c", "http://evil.test/cb")]:
        with pytest.raises(ValueError):
            OAuthManager(MemoryDocs(), None, None, client, redirect)
