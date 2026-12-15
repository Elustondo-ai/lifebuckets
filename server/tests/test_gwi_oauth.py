"""The OAuth manager against the simulated Google: the web-server code flow, its state, and what it stores."""
import copy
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
    assert revoked(world) == [True]   # 06's page 24, finding 8: nothing refused stays granted at Google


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


# ---- SPRINT-013's constrained grant (05's page 43): drive.file only, full drive refused, identity by subject ID -------

def proof_manager(world, recorded=None, seen=None):
    from server.gwi import DRIVE_FILE_SCOPE
    from server.gwi.credentials import CredentialManager

    async def lookup(uid):
        return (recorded or {}).get(uid)
    world.proof_credentials = CredentialManager(world.docs, world.google, world.google, "demo-lifebuckets",
                                                clock=world.clock_, collection="proof_credentials",
                                                kind="google-proof", default_scope=DRIVE_FILE_SCOPE)
    return OAuthManager(world.docs, world.google, world.proof_credentials, "sim-proof-client",
                        "https://lifebuckets-dev.web.app/proof-callback.html", clock=world.clock_,
                        required_scope=DRIVE_FILE_SCOPE, refused_scopes=(DRIVE_SCOPE,), include_granted_scopes=False,
                        by_subject=True, recorded=lookup,
                        observe=(lambda uid, purpose, facts: seen.append((uid, purpose, facts))) if seen is not None else None)


def subject(email=EMAIL):
    from server.gwi.simulated import subject_for
    return subject_for(email)


async def proof_start(manager, uid="u1", google="default", scopes=None):
    from server.gwi import PROOF_SCOPES
    google = subject() if google == "default" else google
    return query(await manager.start(uid, "reg-" + uid, None, scopes=scopes or PROOF_SCOPES, purpose="proof",
                                     google=google))["state"]


def revoked(world):
    return [grant["revoked"] for grant in world.google.refresh_tokens.values()]


async def test_the_constrained_start_asks_only_openid_and_drive_file_with_no_email_and_no_merged_grants(world):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    params = query(await manager.start("u1", "reg-1", None, scopes=PROOF_SCOPES, purpose="proof", google=subject()))
    assert params["scope"].split() == ["openid", "https://www.googleapis.com/auth/drive.file"]
    assert "include_granted_scopes" not in params and "login_hint" not in params
    assert params["redirect_uri"] == "https://lifebuckets-dev.web.app/proof-callback.html"
    stored = world.docs.data[STATES][state_key(params["state"])]
    assert stored["google"] == subject() and "email" not in stored   # the state keeps the subject, never an email


@pytest.mark.parametrize("google", [None, "", ["x"], 7])
async def test_without_a_single_google_identity_the_start_refuses_before_writing_any_state(world, google):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    with pytest.raises(GwiError) as refused:
        await manager.start("u1", "reg-1", None, scopes=PROOF_SCOPES, purpose="proof", google=google)
    assert refused.value.code == "account_mismatch" and not world.docs.data.get(STATES)


async def test_the_constrained_callback_ties_the_grant_to_the_start_tokens_google_subject(world):
    from server.gwi import PROOF_SCOPES
    seen = []
    manager = proof_manager(world, recorded={"u1": subject()}, seen=seen)
    record = await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    assert record["uid"] == "u1"
    assert record_id("u1", "google-proof") in world.docs.data["proof_credentials"]
    assert "credentials" not in world.docs.data   # never mixed with the full-drive grant
    assert seen == [("u1", "proof", {"claimSub": True, "claimRecorded": True})]


@pytest.mark.parametrize("recorded,expected", [({}, None), ({"u1": subject("t2@example.test")}, False)])
async def test_the_recorded_subject_only_reports_and_never_decides(world, recorded, expected):
    from server.gwi import PROOF_SCOPES
    seen = []
    manager = proof_manager(world, recorded=recorded, seen=seen)
    await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    assert record_id("u1", "google-proof") in world.docs.data["proof_credentials"]
    assert seen[0][2] == {"claimSub": True, "claimRecorded": expected}


async def test_another_google_account_gets_account_mismatch_and_nothing_is_stored_or_revoked(world):
    # 05's page 43: that account may be another member's, and a revoke would end its whole grant (G3); this reverses
    # 06's finding 8 for a mismatch only.
    from server.gwi import PROOF_SCOPES
    seen = []
    manager = proof_manager(world, recorded={"u1": subject()}, seen=seen)
    with pytest.raises(GwiError) as refused:
        await manager.callback(world.google.issue_code("t2@example.test", PROOF_SCOPES), await proof_start(manager))
    assert refused.value.code == "account_mismatch" and revoked(world) == [False]
    assert "proof_credentials" not in world.docs.data
    assert seen == [("u1", "proof", {"claimSub": False, "claimRecorded": True})]


async def test_the_account_is_checked_before_the_scopes(world):
    from server.gwi import DRIVE_FILE_SCOPE
    manager = proof_manager(world)
    code = world.google.issue_code("t2@example.test", ("openid", DRIVE_FILE_SCOPE, DRIVE_SCOPE))
    with pytest.raises(GwiError) as refused:
        await manager.callback(code, await proof_start(manager))
    assert refused.value.code == "account_mismatch" and revoked(world) == [False]


async def test_an_answer_that_still_holds_full_drive_is_refused_and_not_revoked(world):
    from server.gwi import DRIVE_FILE_SCOPE
    manager = proof_manager(world)   # page 48: the member confirms before anything is revoked
    code = world.google.issue_code(EMAIL, ("openid", DRIVE_FILE_SCOPE, DRIVE_SCOPE))
    with pytest.raises(GwiError) as refused:
        await manager.callback(code, await proof_start(manager))
    assert refused.value.code == "scope_refused" and revoked(world) == [False]
    assert "proof_credentials" not in world.docs.data


async def test_an_answer_without_drive_file_is_scope_missing_and_not_revoked(world):
    manager = proof_manager(world)   # decided from the scopes Google returned; it holds sign-in scopes only
    with pytest.raises(GwiError) as refused:
        await manager.callback(world.google.issue_code(EMAIL, ("openid",)), await proof_start(manager, scopes=("openid",)))
    assert refused.value.code == "scope_missing" and revoked(world) == [False]
    assert "proof_credentials" not in world.docs.data


async def test_the_constrained_start_always_asks_consent_even_with_a_stored_grant(world):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)   # finding 9: a stored record can be dead at Google
    await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    params = query(await manager.start("u1", "reg-u1", None, scopes=PROOF_SCOPES, purpose="proof", google=subject()))
    assert params["prompt"] == "consent" and params["access_type"] == "offline"


async def test_a_new_refresh_token_replaces_the_stored_one_and_the_old_is_never_revoked(world):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    first = world.docs.data["proof_credentials"][record_id("u1", "google-proof")]["ciphertext"]
    await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    assert world.docs.data["proof_credentials"][record_id("u1", "google-proof")]["ciphertext"] != first
    assert revoked(world) == [False, False]
    assert await world.proof_credentials.access_token("u1")


@pytest.mark.parametrize("stored", [False, True])
async def test_an_answer_without_a_refresh_token_stores_and_revokes_nothing(world, stored):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    if stored:
        await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    before = copy.deepcopy(world.docs.data.get("proof_credentials"))
    with pytest.raises(GwiError) as refused:
        await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES, refresh=False), await proof_start(manager))
    assert refused.value.code == "consent_needed" and not any(revoked(world))
    assert world.docs.data.get("proof_credentials") == before   # a stored grant stays as it was


@pytest.mark.parametrize("stored", [False, True])
async def test_a_drive_file_grant_lifebuckets_wont_keep_is_revoked_only_when_none_is_stored(world, stored, monkeypatch):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    if stored:
        await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))

    async def store_down(*args):
        raise RuntimeError("store_unavailable")
    monkeypatch.setattr(world.proof_credentials, "save", store_down)
    with pytest.raises(RuntimeError):
        await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    assert revoked(world) == ([False, False] if stored else [True])   # a revoke would end the stored grant too


async def test_a_refused_invitation_revokes_a_drive_file_grant_when_none_is_stored(world):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)

    async def nobody(email):
        assert email is None   # by subject, no email is ever asked about
        return False
    state = await proof_start(manager)
    with pytest.raises(GwiError) as refused:
        await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), state, allow=nobody)
    assert refused.value.code == "not_invited" and revoked(world) == [True]
    assert "proof_credentials" not in world.docs.data


async def test_a_refusal_never_revokes_the_members_own_stored_grant(world):
    from server.gwi import PROOF_SCOPES
    manager = proof_manager(world)
    await manager.callback(world.google.issue_code(EMAIL, PROOF_SCOPES), await proof_start(manager))
    with pytest.raises(GwiError) as refused:
        await manager.callback(world.google.issue_code(EMAIL, ("openid",)), await proof_start(manager, scopes=("openid",)))
    assert refused.value.code == "scope_missing" and revoked(world) == [False, False]
    assert await world.proof_credentials.access_token("u1")


async def test_a_new_start_replaces_the_members_earlier_state_and_no_other(world):
    manager = proof_manager(world)
    first, other = await proof_start(manager), await proof_start(manager, uid="u2", google=subject("t2@example.test"))
    second = await proof_start(manager)
    assert set(world.docs.data[STATES]) == {state_key(second), state_key(other)}
    with pytest.raises(GwiError) as refused:
        await manager.take_state(first)
    assert refused.value.code == "state_invalid"


async def test_the_members_next_request_deletes_their_expired_states_of_both_formats(world):
    from server.gwi.oauth import sweep_states
    manager = proof_manager(world)
    await proof_start(manager)
    old = query(await world.oauth.start("u2", "reg-2", EMAIL))["state"]   # SPRINT-012's format, with the email
    world.docs.data[STATES]["legacy"] = {"uid": "u1", "regId": "reg-1", "email": EMAIL, "expires": 5}
    world.clock_.now += 601
    fresh = await proof_start(manager, uid="u3", google=subject("t3@example.test"))
    await sweep_states(world.docs, "u1", world.clock_.now)
    assert set(world.docs.data[STATES]) == {state_key(old), state_key(fresh)}   # u2 keeps theirs until they return
    await sweep_states(world.docs, "u2", world.clock_.now)
    assert set(world.docs.data[STATES]) == {state_key(fresh)}
