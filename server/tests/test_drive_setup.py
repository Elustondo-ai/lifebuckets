"""Connecting a Drive root folder (S012-AC03, AC04, AC19): the allowlist, the consent and callback, the folder browser,
setup with choose-tracker, the switch, snapshot uploads, Disconnect and Reconnect, and D3's folder step."""
import copy
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.drive_setup import DriveSetup, fingerprint, read_xlsx, starter, starter_bytes
from server.gwi import FOLDER_MIME, SHEET_MIME
from server.gwi.credentials import CREDENTIALS, record_id
from server.gwi.simulated import MemoryDocs, SimulatedComponent
from server.membership import MEMBERS, REG_HEADER, Membership, migrate
from server.tracker import CYCLE_LABELS, HEADER_ROW, MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, simulated_id

EMAIL = "owner@example.test"


class Verifier:
    async def claims(self, token):
        if token not in ("owner", "other"):
            raise AuthenticationError()
        return {"uid": token, "email": token + "@example.test", "email_verified": True, "provider": "google.com",
                "auth_time": 1}

    async def verify(self, token):
        return token


def local_tracker():
    """The browser's local tracker: the starter with an open day and two colored squares."""
    tracker = {"daily": copy.deepcopy(starter()["daily"]), "lifebuckets": [[label] for label in CYCLE_LABELS]}
    tracker["lifebuckets"][0] = ["Open day", "2026-12-12"]
    tracker["lifebuckets"][1] = ["Phase", "plan"]
    tracker["lifebuckets"][2] = ["Revision", 3]
    for row in tracker["daily"][1:3]:
        row += [None] * (6 - len(row))
        row[5] = -1
    return tracker


@pytest.fixture
async def env():
    sheets_world = SimulatedTracker()
    docs = MemoryDocs()
    gwi = SimulatedComponent(sheets_world, docs=docs)
    store = MemoryLinkStore()
    tracker = Tracker(sheets_world, store, sheets_world.share_with)
    membership = Membership(docs)
    setup = DriveSetup(membership, gwi, store)
    tracker.attach(membership, gwi)
    app = create_app(Verifier(), tracker=tracker, membership=membership, credentials=gwi.credentials, setup=setup,
                     limiter=RateLimiter())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        state = {}

        async def call(method, path, body=None, token="owner", **params):
            headers = {"Authorization": "Bearer " + token}
            if state.get(token):
                headers[REG_HEADER] = state[token]
            return await client.request(method, path, headers=headers, json=body, params=params or None)

        async def register(token="owner"):
            state[token] = (await call("POST", "/api/register", {"requestKey": "key-" + token + "-0123456789"}, token)).json()["regId"]
            return state[token]

        async def invite(email=EMAIL):
            await docs.put("allowlist", email, {"addedAt": 1})

        async def consent(purpose="connect", token="owner", account=None, scopes=None, deny=False):
            answer = await call("POST", "/api/drive/connect", {"purpose": purpose}, token)
            assert answer.status_code == 200, answer.json()
            query = {k: v[0] for k, v in parse_qs(urlparse(answer.json()["url"]).query).items()}
            params = {"state": query["state"]}
            if deny:
                params["error"] = "access_denied"
            else:
                params["code"] = gwi.google.issue_code(account or query["login_hint"], scopes or query["scope"].split())
            back = await client.get("/api/drive/callback", params=params)
            assert back.status_code == 302
            return back.headers["location"]
        client.__dict__.update(call=call, register=register, invite=invite, consent=consent, docs=docs, gwi=gwi,
                               google=gwi.google, store=store, sheets_world=sheets_world, state=state)
        yield client


def files_named(env, name):
    return [f for f in env.google.files.values() if f["name"] == name]


async def test_connect_is_open_only_to_allowlisted_accounts_and_creates_nothing_otherwise(env):
    await env.register()
    refused = await env.call("POST", "/api/drive/connect", {"purpose": "connect"})
    assert refused.status_code == 403 and refused.json()["code"] == "not_invited"
    assert "oauth_states" not in env.docs.data
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    setup = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})
    assert setup.status_code == 403 and setup.json()["code"] == "not_invited"
    assert env.docs.data[MEMBERS]["owner"]["state"] == "local" and files_named(env, "History") == []


async def test_the_callback_stores_the_grant_and_refuses_another_account_or_a_denial(env):
    await env.register()
    await env.invite()
    assert await env.consent(deny=True) == "/?drive=denied"
    assert await env.consent(account="other@example.test") == "/?drive=account_mismatch"
    assert await env.consent(scopes=["openid", "email"]) == "/?drive=scope_missing"
    assert CREDENTIALS not in env.docs.data
    assert await env.consent() == "/?drive=connected"
    assert record_id("owner") in env.docs.data[CREDENTIALS]


async def test_an_account_removed_from_the_allowlist_before_the_callback_stores_nothing(env):
    await env.register()
    await env.invite()
    answer = await env.call("POST", "/api/drive/connect", {"purpose": "connect"})
    state = parse_qs(urlparse(answer.json()["url"]).query)["state"][0]
    await env.docs.delete("allowlist", EMAIL)
    back = await env.get("/api/drive/callback", params={"state": state, "code": env.google.issue_code(EMAIL)})
    assert back.headers["location"] == "/?drive=not_invited" and CREDENTIALS not in env.docs.data


async def test_the_folder_browser_lists_my_drive_folders_by_name(env):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    env.google.add_folder(EMAIL, "Archive")
    env.google.add_folder(EMAIL, "Inside", root)
    top = (await env.call("GET", "/api/drive/folders")).json()
    assert [f["name"] for f in top["folders"]] == ["Archive", "LifeBuckets"] and top["parent"] == "root"
    inside = (await env.call("GET", "/api/drive/folders", parent=root)).json()
    assert [f["name"] for f in inside["folders"]] == ["Inside"]


async def test_setup_creates_history_and_the_tracker_from_the_starter_verifies_then_switches(env):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    local = local_tracker()
    answer = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local})
    assert answer.status_code == 200, answer.json()
    body = answer.json()
    assert body["state"] == "linked" and body["created"] is True and body["trackerOutside"] is False
    tracker, history = env.google.files[body["trackerId"]], env.google.files[body["historyId"]]
    assert tracker["parents"] == [root] and tracker["owner"] == EMAIL and tracker["mimeType"] == SHEET_MIME
    assert history["parents"] == [root] and history["mimeType"] == FOLDER_MIME
    reg = env.state["owner"]
    assert tracker["appProperties"] == {"lifebuckets": reg, "role": "tracker"} and history["appProperties"]["role"] == "history"
    tabs = env.sheets_world.files[body["trackerId"]]["tabs"]
    assert set(tabs) == set(read_xlsx(starter_bytes())) and tabs["LifeBuckets"][0] == ["Open day", "2026-12-12"]
    assert fingerprint(tabs["Daily"], tabs["LifeBuckets"]) == fingerprint(local["daily"], local["lifebuckets"])
    assert env.sheets_world.files[body["trackerId"]]["metadata"]["lifebuckets.schema"] == "2"
    member = env.docs.data[MEMBERS]["owner"]
    assert (member["state"], member["rootId"], member["trackerId"], member["historyId"]) == \
        ("linked", root, body["trackerId"], body["historyId"])
    again = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local})
    assert again.status_code == 409 and len(files_named(env, "LifeBuckets")) == 2   # the root folder and one Sheet


async def test_an_interrupted_setup_finds_its_own_files_and_makes_no_second_tracker(env, monkeypatch):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    membership = env.gwi  # keep a reference to the component; the membership is patched below
    calls = {"n": 0}
    original = Membership.update

    async def flaky(self, uid, reg_id, **fields):
        calls["n"] += 1
        if calls["n"] == 1:
            raise RuntimeError("the switch did not finish")
        return await original(self, uid, reg_id, **fields)
    monkeypatch.setattr(Membership, "update", flaky)
    first = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})
    assert first.status_code == 503 and env.docs.data[MEMBERS]["owner"]["state"] == "local"
    second = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})
    assert second.status_code == 200 and second.json()["created"] is False
    sheets = [f for f in env.google.files.values() if f["mimeType"] == SHEET_MIME and f["parents"] == [root]]
    assert len(sheets) == 1 and len(files_named(env, "History")) == 1


async def test_found_trackers_are_offered_and_local_work_never_written_into_one(env):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    found = env.google.add_sheet(EMAIL, "My old tracker", root, tabs={"Daily": [list(HEADER_ROW), ["A", "Life"]]})
    env.google.add_sheet(EMAIL, "Budget", root, tabs={"Sheet1": [["Month", "Spent"]]})
    existing_history = env.google.add_folder(EMAIL, "History", root)
    before = copy.deepcopy(env.sheets_world.files[found]["tabs"])
    asked = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})
    assert asked.status_code == 409 and asked.json()["code"] == "choose_tracker"
    assert asked.json()["trackers"] == [{"id": found, "name": "My old tracker"}]
    chosen = await env.call("POST", "/api/drive/setup", {"folderId": root, "choice": found, "tracker": local_tracker()})
    assert chosen.status_code == 200 and chosen.json()["trackerId"] == found and chosen.json()["created"] is False
    assert env.sheets_world.files[found]["tabs"] == before and chosen.json()["historyId"] == existing_history
    assert env.google.files[existing_history]["appProperties"]["role"] == "history"
    assert len([f for f in env.google.files.values() if f["mimeType"] == SHEET_MIME and f["parents"] == [root]]) == 2


async def test_a_failed_verification_keeps_local_mode(env, monkeypatch):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")

    async def never(self, sheets, sheet_id, local):
        return False
    monkeypatch.setattr(DriveSetup, "_verify", never)
    answer = await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})
    assert answer.status_code == 502 and answer.json()["code"] == "verify_failed"
    assert env.docs.data[MEMBERS]["owner"]["state"] == "local"


@pytest.mark.parametrize("kind", ["shared_drive", "doc", "theirs", "root_alias"])
async def test_the_root_must_be_a_folder_in_the_members_own_my_drive(env, kind):
    await env.register()
    await env.invite()
    await env.consent()
    folder = {"shared_drive": lambda: env.google.add_shared_drive_folder(EMAIL, "Team"),
              "doc": lambda: env.google.add_doc(EMAIL, "Notes"),
              "theirs": lambda: env.google.add_folder("other@example.test", "Theirs"),
              "root_alias": lambda: "root"}[kind]()
    answer = await env.call("POST", "/api/drive/setup", {"folderId": folder, "tracker": local_tracker()})
    assert answer.status_code == 400 and answer.json()["code"] == "folder_invalid"


async def linked(env):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    body = (await env.call("POST", "/api/drive/setup", {"folderId": root, "tracker": local_tracker()})).json()
    return root, body


def snapshot(n):
    return {"snapshotId": f"snap-{n:04d}-abcdef", "day": f"2026-12-0{n}", "closedAt": f"2026-12-0{n}T21:00:00Z",
            "tracker": local_tracker()}


async def test_five_snapshots_interrupted_after_two_give_exactly_five_files(env):
    _, body = await linked(env)
    for n in (1, 2):
        assert (await env.call("POST", "/api/drive/snapshots", snapshot(n))).json()["created"] is True
    env.google.fail.add("create_refused")
    failed = await env.call("POST", "/api/drive/snapshots", snapshot(3))
    assert failed.status_code == 502
    env.google.fail.clear()
    for n in (1, 2, 3, 4, 5):
        answer = await env.call("POST", "/api/drive/snapshots", snapshot(n))
        assert answer.status_code == 200 and answer.json()["status"] == "done"
        assert answer.json()["created"] is (n >= 3)
    uploaded = [f for f in env.google.files.values() if f["appProperties"].get("role") == "snapshot"]
    assert sorted(f["appProperties"]["snapshot"] for f in uploaded) == [snapshot(n)["snapshotId"] for n in range(1, 6)]
    assert all(f["parents"] == [body["historyId"]] for f in uploaded)
    assert uploaded[0]["name"] == "2026-12-01 — LifeBuckets — 2026-12-01T21-00-00Z"


async def test_snapshots_go_at_most_ten_a_minute(env):
    await linked(env)
    for n in range(10):
        record = {**snapshot(1), "snapshotId": f"snap-rate-{n:04d}"}
        assert (await env.call("POST", "/api/drive/snapshots", record)).status_code == 200
    limited = await env.call("POST", "/api/drive/snapshots", {**snapshot(1), "snapshotId": "snap-rate-0010"})
    assert limited.status_code == 429 and limited.json()["code"] == "rate_limited"


async def test_disconnect_revokes_and_keeps_the_member_and_reconnect_resumes(env):
    root, body = await linked(env)
    writes = [c for c in env.google.calls if c["op"] in ("drive.create", "drive.copy", "drive.update")]
    env.google.fail.add("revoke_refused")
    refused = await env.call("POST", "/api/drive/disconnect", {})
    assert refused.status_code == 502 and refused.json()["code"] == "revoke_failed"
    assert record_id("owner") in env.docs.data[CREDENTIALS]
    env.google.fail.clear()
    done = await env.call("POST", "/api/drive/disconnect", {})
    assert done.status_code == 200 and done.json() == {"disconnected": True, "state": "linked"}
    member = env.docs.data[MEMBERS]["owner"]
    assert member["state"] == "linked" and member["disconnected"] is True and member["trackerId"] == body["trackerId"]
    assert record_id("owner") not in env.docs.data[CREDENTIALS]
    assert [c for c in env.google.calls if c["op"] in ("drive.create", "drive.copy", "drive.update")] == writes
    folders = await env.call("GET", "/api/drive/folders")
    assert folders.status_code == 403 and folders.json() == {**folders.json(), "code": "grant_ended", "reason": "disconnected"}
    assert await env.consent("reconnect", account="other@example.test") == "/?drive=account_mismatch"
    assert await env.consent("reconnect") == "/?drive=connected"
    member = env.docs.data[MEMBERS]["owner"]
    assert member["disconnected"] is False and (member["rootId"], member["trackerId"]) == (root, body["trackerId"])


async def test_a_linked_member_without_a_folder_keeps_the_tracker_where_it_is(env):
    await migrate(env.docs, {"owner": {"sheetId": simulated_id("owner")}}, {"owner": EMAIL}, now=1)
    await env.store.link("owner", simulated_id("owner"), EMAIL, "2026-12-12T00:00:00Z")
    env.state["owner"] = env.docs.data[MEMBERS]["owner"]["regId"]
    assert await env.consent("folder") == "/?drive=connected"
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    before = copy.deepcopy(env.sheets_world.files[simulated_id("owner")]["tabs"])
    answer = await env.call("POST", "/api/drive/setup", {"folderId": root})
    assert answer.status_code == 200, answer.json()
    assert answer.json()["trackerId"] == simulated_id("owner") and answer.json()["trackerOutside"] is True
    assert answer.json()["created"] is False
    assert env.google._meta(simulated_id("owner"))["parents"] == [f"root:{EMAIL}"]   # never moved or copied
    assert env.sheets_world.files[simulated_id("owner")]["tabs"] == before
    assert [f for f in env.google.files.values() if f["mimeType"] == SHEET_MIME and f["parents"] == [root]] == []


async def test_the_starter_route_seeds_a_members_local_store(env):
    assert (await env.call("GET", "/api/registration/starter")).status_code == 403
    await env.register()
    answer = await env.call("GET", "/api/registration/starter")
    assert answer.status_code == 200
    assert answer.json()["daily"][0][:6] == HEADER_ROW[:6] and answer.json()["lifebuckets"][0][0] == "Open day"


@pytest.mark.parametrize("tracker", [None, {"daily": []}, {"daily": [[1]], "lifebuckets": [[{"x": 1}]]},
                                     {"daily": [["x" * 1001]], "lifebuckets": [["Open day"]]}])
async def test_setup_refuses_a_malformed_local_tracker(env, tracker):
    await env.register()
    await env.invite()
    await env.consent()
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    body = {"folderId": root} if tracker is None else {"folderId": root, "tracker": tracker}
    answer = await env.call("POST", "/api/drive/setup", body)
    assert answer.status_code == 400 and env.docs.data[MEMBERS]["owner"]["state"] == "local"
