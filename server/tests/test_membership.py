"""Membership and Register (S012-AC01): a sign-in alone writes nothing, Register is idempotent, every route checks the
regId, anyone may register locally, only the allowlist opens Drive, and 11's one-time migration."""
import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.gwi.simulated import MemoryDocs, SimulatedComponent
from server.membership import ALLOWLIST, FORMER, MEMBERS, REG_HEADER, Membership, migrate
from server.tracker import MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, simulated_id

KEY = "request-key-0123456789"


class Verifier:
    accounts = {"owner": ("owner", "owner@example.test"), "other": ("other", "other@example.test"),
                "fresh": ("fresh", "Fresh@Example.Test")}

    async def claims(self, token):
        if token not in self.accounts:
            raise AuthenticationError()
        uid, email = self.accounts[token]
        return {"uid": uid, "email": email, "email_verified": True, "provider": "google.com", "auth_time": 1}

    async def verify(self, token):
        return (await self.claims(token))["uid"]


def make_app(docs, google=None):
    google = google or SimulatedTracker()
    store = MemoryLinkStore()
    tracker = Tracker(google, store, google.share_with)
    component = SimulatedComponent(google)
    return create_app(Verifier(), tracker=tracker, membership=Membership(docs), credentials=component.credentials,
                      limiter=RateLimiter()), store, google


@pytest.fixture
async def env():
    docs = MemoryDocs()
    app, store, google = make_app(docs)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def call(method, path, token="owner", body=None, reg=None):
            headers = {"Authorization": "Bearer " + token}
            if reg:
                headers[REG_HEADER] = reg
            return await client.request(method, path, headers=headers, json=body)
        client.call, client.docs, client.store, client.google = call, docs, store, google
        yield client


async def test_a_sign_in_alone_writes_nothing(env):
    answer = await env.call("GET", "/api/registration")
    assert answer.status_code == 200
    assert answer.json() == {"state": "none", "regId": None, "driveAllowed": False, "formerLink": False, "local": None}
    assert MEMBERS not in env.docs.data


async def test_register_makes_one_local_membership_and_the_same_key_again_returns_it(env):
    first = await env.call("POST", "/api/register", body={"requestKey": KEY})
    again = await env.call("POST", "/api/register", body={"requestKey": KEY})
    assert first.status_code == again.status_code == 200
    assert first.json()["state"] == "local" and first.json()["regId"] == again.json()["regId"]
    other_key = await env.call("POST", "/api/register", body={"requestKey": "another-key-0123456789"})
    assert other_key.status_code == 409 and other_key.json()["code"] == "already_registered"
    assert other_key.json()["state"] == "local" and other_key.json()["regId"] == first.json()["regId"]
    assert len(env.docs.data[MEMBERS]) == 1 and KEY not in str(env.docs.data)


@pytest.mark.parametrize("key", ["short", "x" * 129, 5, None])
async def test_a_bad_request_key_registers_nothing(env, key):
    answer = await env.call("POST", "/api/register", body={"requestKey": key})
    assert answer.status_code == 400 and MEMBERS not in env.docs.data


async def test_anyone_may_register_and_only_the_allowlist_opens_drive(env):
    assert (await env.call("POST", "/api/register", "fresh", {"requestKey": KEY})).json()["driveAllowed"] is False
    await env.docs.put(ALLOWLIST, "fresh@example.test", {"addedAt": 1})
    assert (await env.call("GET", "/api/registration", "fresh")).json()["driveAllowed"] is True


async def test_a_restart_and_a_second_instance_find_the_membership(env):
    reg = (await env.call("POST", "/api/register", body={"requestKey": KEY})).json()["regId"]
    second, _, _ = make_app(env.docs)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=second), base_url="http://test") as client:
        answer = await client.get("/api/registration", headers={"Authorization": "Bearer owner"})
    assert answer.json()["state"] == "local" and answer.json()["regId"] == reg


async def test_every_tracker_route_needs_the_membership_and_its_own_reg_id(env):
    for path, body in [("/api/tracker", None), ("/api/tracker/cycle", {"event": "open", "shown": {}})]:
        method = "GET" if body is None else "POST"
        answer = await env.call(method, path, body=body)
        assert answer.status_code == 403 and answer.json()["code"] == "not_registered"
    reg = (await env.call("POST", "/api/register", body={"requestKey": KEY})).json()["regId"]
    stale = await env.call("GET", "/api/tracker", reg="an-old-registration")
    assert stale.status_code == 409 and stale.json()["code"] == "membership_changed"
    missing = await env.call("GET", "/api/tracker")
    assert missing.status_code == 409 and missing.json()["code"] == "membership_changed"
    local = await env.call("GET", "/api/tracker", reg=reg)
    assert local.status_code == 409 and local.json()["code"] == "not_linked"
    assert env.google.calls == []


async def test_a_linked_member_without_a_folder_keeps_working_through_the_link(env):
    await migrate(env.docs, {"owner": {"sheetId": simulated_id("owner")}}, {"owner": "owner@example.test"}, now=1)
    await env.store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-12T00:00:00Z")
    registration = (await env.call("GET", "/api/registration")).json()
    assert registration["state"] == "linked_no_folder" and registration["driveAllowed"] is True
    answer = await env.call("GET", "/api/tracker", reg=registration["regId"])
    assert answer.status_code == 200 and answer.json()["rows"]


async def test_two_accounts_each_see_only_their_own_registration(env):
    mine = (await env.call("POST", "/api/register", body={"requestKey": KEY})).json()["regId"]
    assert (await env.call("GET", "/api/registration", "other")).json()["state"] == "none"
    theirs = (await env.call("POST", "/api/register", "other", {"requestKey": KEY})).json()["regId"]
    assert mine != theirs
    crossed = await env.call("GET", "/api/tracker", "other", reg=mine)
    assert crossed.status_code == 409 and crossed.json()["code"] == "membership_changed"


async def test_the_former_link_marker_shows_until_registering(env):
    await env.docs.put(FORMER, "owner", {"at": 1})
    assert (await env.call("GET", "/api/registration")).json()["formerLink"] is True
    await env.call("POST", "/api/register", body={"requestKey": KEY})
    assert FORMER not in env.docs.data or "owner" not in env.docs.data[FORMER]
    assert (await env.call("GET", "/api/registration")).json()["formerLink"] is False


async def test_local_facts_are_content_free_and_keep_the_first_start(env):
    reg = (await env.call("POST", "/api/register", body={"requestKey": KEY})).json()["regId"]
    first = await env.call("POST", "/api/registration/local", body={"started": "2026-12-10"}, reg=reg)
    assert first.json()["started"] == "2026-12-10"
    later = await env.call("POST", "/api/registration/local", reg=reg,
                           body={"started": "2026-12-11", "snapshotDay": "2026-12-11", "snapshots": 2})
    assert later.json() == {"started": "2026-12-10", "snapshotDay": "2026-12-11", "snapshots": 2}
    # GET /api/registration reads them back, so a browser that lost its local copy can tell (05's page 25).
    assert (await env.call("GET", "/api/registration", reg=reg)).json()["local"] == later.json()
    refused = await env.call("POST", "/api/registration/local", body={"note": "anything"}, reg=reg)
    assert refused.status_code == 400


async def test_the_ask_route_refuses_local_mode_and_strangers(env):
    question = {"question": "Hi", "screen": "plan", "step": None, "itemIds": []}
    stranger = await env.call("POST", "/api/chatkit/ask", body=question)
    assert stranger.status_code == 403 and stranger.json()["code"] == "not_registered"
    reg = (await env.call("POST", "/api/register", body={"requestKey": KEY})).json()["regId"]
    local = await env.call("POST", "/api/chatkit/ask", body=question, reg=reg)
    assert local.status_code == 403 and local.json()["code"] == "local_mode"


async def test_the_migration_takes_only_approved_links_and_writes_no_email_in_its_report():
    docs = MemoryDocs()
    links = {"a": {"sheetId": "sheet-a"}, "b": {"sheetId": "sheet-b"}, "c": {"sheetId": "sheet-c"}}
    await docs.put(MEMBERS, "c", {"regId": "r", "state": "local"})
    done = await migrate(docs, links, {"a": "A@Example.Test", "c": "c@example.test"}, now=5)
    assert done == {"a": "migrated", "b": "skipped", "c": "already_member"}
    assert docs.data[MEMBERS]["a"]["state"] == "linked_no_folder" and docs.data[ALLOWLIST] == {"a@example.test": {"addedAt": 5, "by": "migration"}}
    assert "example.test" not in str(done)
    docs.data["links"] = {"b": {"sheetId": "sheet-b"}}
    docs.data["sheets"] = {"sheet-b": {"uid": "b"}}
    retired = await migrate(docs, {"b": {"sheetId": "sheet-b"}}, {}, now=6, retire_others=True)
    assert retired == {"b": "retired"} and docs.data[FORMER]["b"] == {"at": 6}
    assert docs.data["links"] == {} and docs.data["sheets"] == {}
