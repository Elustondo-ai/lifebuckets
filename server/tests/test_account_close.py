"""Close account (S012-AC13): a recent sign-in, a one-use challenge, revoke first, then one transaction deletes the
membership and every record it keys; a refusal, a wrong text, an expired or replayed challenge change nothing."""
import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.gwi.credentials import CREDENTIALS, record_id
from server.gwi.simulated import MemoryDocs, SimulatedComponent
from server.membership import AUDIT, CHALLENGES, CLOSE_RECORDS, MEMBERS, REG_HEADER, Membership, digest, migrate
from server.tracker import MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, simulated_id


class Clock:
    def __init__(self):
        self.now = 2_000_000.0

    def __call__(self):
        return self.now


class Verifier:
    def __init__(self, clock):
        self.clock, self.signed_in = clock, {}

    async def claims(self, token):
        if token not in ("owner", "other"):
            raise AuthenticationError()
        return {"uid": token, "email": token + "@example.test", "email_verified": True, "provider": "google.com",
                "auth_time": self.signed_in.get(token, self.clock() - 10)}

    async def verify(self, token):
        return token


@pytest.fixture
async def env():
    clock = Clock()
    google = SimulatedTracker()
    store = MemoryLinkStore()
    component = SimulatedComponent(google, clock=clock)
    docs = component.docs
    membership = Membership(docs, clock=clock)
    verifier = Verifier(clock)
    tracker = Tracker(google, store, google.share_with)
    app = create_app(verifier, tracker=tracker, membership=membership, credentials=component.credentials,
                     limiter=RateLimiter())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def call(method, path, token="owner", body=None, reg=None):
            headers = {"Authorization": "Bearer " + token}
            if reg:
                headers[REG_HEADER] = reg
            return await client.request(method, path, headers=headers, json=body)

        async def register(token="owner"):
            return (await call("POST", "/api/register", token, {"requestKey": "key-" + token + "-0123456789"})).json()["regId"]

        async def start(reg, token="owner"):
            return await call("POST", "/api/account/close/start", token, {}, reg)

        async def confirm(reg, challenge, text="CLOSE", token="owner"):
            return await call("POST", "/api/account/close/confirm", token, {"challenge": challenge, "text": text}, reg)
        client.__dict__.update(call=call, register=register, start=start, confirm=confirm, docs=docs, clock=clock,
                               verifier=verifier, component=component, google=google, store=store)
        yield client


async def test_start_needs_a_sign_in_from_the_last_five_minutes_and_stores_only_a_hash(env):
    reg = await env.register()
    env.verifier.signed_in["owner"] = env.clock.now - 301
    late = await env.start(reg)
    assert late.status_code == 403 and late.json()["code"] == "recent_sign_in_needed"
    env.verifier.signed_in["owner"] = env.clock.now - 30
    answer = await env.start(reg)
    challenge = answer.json()["challenge"]
    assert answer.status_code == 200 and answer.json()["expiresIn"] == 300
    assert list(env.docs.data[CHALLENGES]) == [digest(challenge)] and challenge not in str(env.docs.data)


async def test_a_local_member_closes_with_no_grant_and_signing_in_again_shows_register(env):
    reg = await env.register()
    challenge = (await env.start(reg)).json()["challenge"]
    closed = await env.confirm(reg, challenge)
    assert closed.status_code == 200
    assert closed.json() == {"closed": True, "revoked": False, "hadGrant": False, "sharedTracker": False, "state": "local"}
    assert "owner" not in env.docs.data[MEMBERS]
    assert (await env.call("GET", "/api/registration")).json()["state"] == "none"
    old = await env.call("GET", "/api/tracker", reg=reg)
    assert old.status_code == 403 and old.json()["code"] == "not_registered"
    again = await env.register()
    assert again != reg
    stale = await env.call("GET", "/api/tracker", reg=reg)
    assert stale.status_code == 409 and stale.json()["code"] == "membership_changed"


async def test_a_member_with_a_grant_is_revoked_first_then_every_record_goes(env):
    reg = await env.register()
    await env.component.connect("owner", reg, "owner@example.test")
    await env.docs.put(CLOSE_RECORDS, "close-1", {"regId": reg, "state": "done"})
    await env.docs.put(CLOSE_RECORDS, "close-other", {"regId": "someone-else", "state": "done"})
    await env.docs.add(AUDIT, {"regId": reg, "kind": "drive.get"})
    other_reg = await env.register("other")
    await env.docs.add(AUDIT, {"regId": other_reg, "kind": "drive.get"})
    challenge = (await env.start(reg)).json()["challenge"]
    closed = await env.confirm(reg, challenge)
    assert closed.json()["revoked"] is True and closed.json()["hadGrant"] is True
    assert all(grant["revoked"] for grant in env.component.google.refresh_tokens.values())
    assert record_id("owner") not in env.docs.data[CREDENTIALS]
    assert list(env.docs.data[CLOSE_RECORDS]) == ["close-other"]
    assert [e["regId"] for e in env.docs.data[AUDIT].values()] == [other_reg]
    assert "other" in env.docs.data[MEMBERS]
    revoke_index = next(i for i, c in enumerate(env.component.google.calls) if c["op"] == "oauth.revoke")
    assert revoke_index >= 0


async def test_a_refused_revoke_deletes_nothing_and_the_same_challenge_works_again(env):
    reg = await env.register()
    await env.component.connect("owner", reg, "owner@example.test")
    challenge = (await env.start(reg)).json()["challenge"]
    env.component.google.fail.add("revoke_refused")
    refused = await env.confirm(reg, challenge)
    assert refused.status_code == 502 and refused.json()["code"] == "revoke_failed"
    assert "owner" in env.docs.data[MEMBERS] and record_id("owner") in env.docs.data[CREDENTIALS]
    env.component.google.fail.clear()
    assert (await env.confirm(reg, challenge)).status_code == 200


@pytest.mark.parametrize("case", ["unknown", "wrong_text", "expired", "replayed", "other_identity"])
async def test_a_bad_confirmation_changes_nothing(env, case):
    reg = await env.register()
    challenge = (await env.start(reg)).json()["challenge"]
    expected = {"unknown": (400, "challenge_invalid"), "wrong_text": (400, "confirmation_invalid"),
                "expired": (410, "challenge_expired"), "replayed": (410, "challenge_expired"),
                "other_identity": (403, "not_registered")}[case]
    if case == "unknown":
        answer = await env.confirm(reg, "x" * 40)
    elif case == "wrong_text":
        answer = await env.confirm(reg, challenge, "close")
    elif case == "expired":
        env.clock.now += 301
        answer = await env.confirm(reg, challenge)
    elif case == "replayed":
        await env.docs.put(CHALLENGES, digest(challenge), {**env.docs.data[CHALLENGES][digest(challenge)], "used": True})
        answer = await env.confirm(reg, challenge)
    else:
        answer = await env.confirm(reg, challenge, token="other")
    assert (answer.status_code, answer.json()["code"]) == expected
    assert "owner" in env.docs.data[MEMBERS]
    if case == "wrong_text":
        assert (await env.confirm(reg, challenge)).status_code == 200


async def test_a_linked_member_keeps_the_tracker_and_its_share_and_is_told_so(env):
    await migrate(env.docs, {"owner": {"sheetId": simulated_id("owner")}}, {"owner": "owner@example.test"}, now=1)
    await env.store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-12T00:00:00Z")
    reg = env.docs.data[MEMBERS]["owner"]["regId"]
    tabs_before = str(env.google.files[simulated_id("owner")])
    challenge = (await env.start(reg)).json()["challenge"]
    closed = (await env.confirm(reg, challenge)).json()
    assert closed["sharedTracker"] is True and closed["state"] == "linked_no_folder"
    assert str(env.google.files[simulated_id("owner")]) == tabs_before and env.google.writes == []
    assert await env.store.get("owner") is None


async def test_without_a_membership_neither_step_runs(env):
    assert (await env.start("anything")).json()["code"] == "not_registered"
    assert (await env.confirm("anything", "x" * 40)).json()["code"] == "not_registered"


async def test_close_account_deletes_the_members_pending_consent_states_and_no_one_elses(env):
    from server.gwi.oauth import STATES
    reg = await env.register()
    later = env.clock.now + 300   # still valid: only Close account removes these
    await env.docs.put(STATES, "owner-subject", {"uid": "owner", "google": "g-owner", "expires": later})
    await env.docs.put(STATES, "owner-email", {"uid": "owner", "email": "owner@example.test", "expires": later})
    await env.docs.put(STATES, "other", {"uid": "other", "google": "g-other", "expires": later})
    challenge = (await env.start(reg)).json()["challenge"]
    assert (await env.confirm(reg, challenge)).status_code == 200
    assert list(env.docs.data[STATES]) == ["other"]   # 05's page 31: a pending state holds a Google subject


async def test_an_expired_consent_state_goes_at_the_members_next_account_request(env):
    from server.gwi.oauth import STATES
    await env.docs.put(STATES, "expired", {"uid": "owner", "email": "owner@example.test", "expires": env.clock.now - 1})
    await env.docs.put(STATES, "valid", {"uid": "owner", "google": "g-owner", "expires": env.clock.now + 300})
    await env.docs.put(STATES, "other", {"uid": "other", "google": "g-other", "expires": env.clock.now - 1})
    assert (await env.call("GET", "/api/registration")).status_code == 200
    assert set(env.docs.data[STATES]) == {"valid", "other"}   # the other member's goes at their own next request
