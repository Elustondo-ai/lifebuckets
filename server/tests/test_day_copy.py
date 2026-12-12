"""Close day into a verified copy (S012-AC05, AC06): copy, verify, recheck, then one reset; never two verified copies,
a failed copy kept and marked, the close record's lease, recovery after a restart, and the folder step."""
import copy
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.day_copy import CLOSE_RECORDS, record_key
from server.drive_setup import DriveSetup, starter
from server.gwi.simulated import MemoryDocs, SimulatedComponent
from server.membership import MEMBERS, REG_HEADER, Membership, migrate
from server.provider import SimulatedProvider as Provider
from server.tracker import CYCLE_LABELS, MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, simulated_id

EMAIL = "owner@example.test"
NOW = "2026-12-12T21:40:00Z"


class Verifier:
    async def claims(self, token):
        if token != "owner":
            raise AuthenticationError()
        return {"uid": "owner", "email": EMAIL, "email_verified": True, "provider": "google.com", "auth_time": 1}

    async def verify(self, token):
        return token


class AskProvider(Provider):
    def __init__(self):
        super().__init__()
        self.asked = []

    async def answer(self, question, screen):
        self.asked.append(screen)
        return "Read only."


def local_tracker(day="2026-12-12", phase="close", revision=4):
    tracker = {"daily": copy.deepcopy(starter()["daily"]), "lifebuckets": [[label] for label in CYCLE_LABELS]}
    tracker["lifebuckets"][:3] = [["Open day", day], ["Phase", phase], ["Revision", revision]]
    for row in tracker["daily"][1:]:   # nothing left to resolve, so Close day may go ahead
        if len(row) > 5:
            row[5] = None
    return tracker


@pytest.fixture
async def env():
    sheets_world = SimulatedTracker()
    docs = MemoryDocs()
    gwi = SimulatedComponent(sheets_world, docs=docs)
    store = MemoryLinkStore()
    tracker = Tracker(sheets_world, store, sheets_world.share_with, now=lambda: NOW)
    from datetime import date
    tracker.today = lambda: date(2026, 12, 12)
    membership = Membership(docs)
    setup = DriveSetup(membership, gwi, store)
    tracker.attach(membership, gwi)
    provider = AskProvider()
    app = create_app(Verifier(), provider, tracker=tracker, membership=membership, credentials=gwi.credentials,
                     setup=setup, limiter=RateLimiter(), allowed_owner="owner")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        reg = {}

        async def call(method, path, body=None):
            headers = {"Authorization": "Bearer owner", REG_HEADER: reg.get("id", "")}
            return await client.request(method, path, headers=headers, json=body)

        async def consent(purpose="connect"):
            answer = await call("POST", "/api/drive/connect", {"purpose": purpose})
            query = {k: v[0] for k, v in parse_qs(urlparse(answer.json()["url"]).query).items()}
            await client.get("/api/drive/callback", params={"state": query["state"],
                                                             "code": gwi.google.issue_code(EMAIL, query["scope"].split())})

        async def linked(local=None):
            reg["id"] = (await call("POST", "/api/register", {"requestKey": "key-owner-0123456789"})).json()["regId"]
            await docs.put("allowlist", EMAIL, {"addedAt": 1})
            await consent()
            root = gwi.google.add_folder(EMAIL, "LifeBuckets")
            body = (await call("POST", "/api/drive/setup", {"folderId": root, "tracker": local or local_tracker()})).json()
            return body

        async def close(state):
            return await call("POST", "/api/tracker/cycle", {"event": "close", "shown": state})
        client.__dict__.update(provider=provider, call=call, consent=consent, linked=linked, close=close, docs=docs, gwi=gwi,
                               google=gwi.google, sheets_world=sheets_world, reg=reg, store=store)
        yield client


def tabs(env, file_id):
    return env.sheets_world.files[file_id]["tabs"]


def history_files(env, history):
    return [f for f in env.google.files.values() if f["parents"] == [history]]


def shown(day="2026-12-12", phase="close", revision=4):
    return {"openDay": day, "phase": phase, "revision": revision}


def set_day(env, sheet, colors):
    for row in tabs(env, sheet)["Daily"][1:]:
        if row and row[0] in colors:
            row += [None] * (6 - len(row))
            row[5] = colors[row[0]]


async def test_close_copies_verifies_rechecks_then_resets_once_and_appends_no_history_row(env):
    body = await env.linked()
    sheet, history = body["trackerId"], body["historyId"]
    first_item = tabs(env, sheet)["Daily"][1][0]
    set_day(env, sheet, {first_item: 2})
    before = copy.deepcopy(tabs(env, sheet))
    writes_before = len(env.sheets_world.writes)
    answer = await env.close(shown())
    assert answer.status_code == 200, answer.json()
    saved = answer.json()["copy"]
    assert saved["name"] == "2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z"
    copy_meta = env.google.files[saved["id"]]
    assert copy_meta["parents"] == [history] and copy_meta["appProperties"]["role"] == "copy"
    assert tabs(env, saved["id"]) == before                       # the copy holds the day as it was
    after = tabs(env, sheet)
    assert all(len(r) < 6 or r[5] is None for r in after["Daily"][1:])   # the Day squares are blank
    assert after["LifeBuckets"][0][1:] in ([], [None]) and after["LifeBuckets"][5] == ["Last closed day", "2026-12-12"]
    assert after.get("History") == before.get("History")          # the History tab is never written
    batches = [w for w in env.sheets_world.writes[writes_before:] if w["op"] == "batchUpdate"]
    assert len(batches) == 1 and "appendCells" not in batches[0]["requests"]
    ops = [c["op"] for c in env.google.calls]
    assert ops.index("drive.copy") < len(ops) and ops.count("drive.copy") == 1
    record = env.docs.data[CLOSE_RECORDS][record_key(env.reg["id"], sheet, "2026-12-12")]
    assert record["state"] == "done" and record["failed"] == [] and record["result"] == saved


async def test_a_refused_copy_keeps_the_day_open_and_a_retry_makes_one_verified_copy(env):
    body = await env.linked()
    sheet, history = body["trackerId"], body["historyId"]
    before = copy.deepcopy(tabs(env, sheet))
    env.google.fail.add("copy_refused")
    refused = await env.close(shown())
    assert refused.status_code == 502 and refused.json()["code"] == "copy_failed"
    assert tabs(env, sheet) == before and history_files(env, history) == []
    env.google.fail.clear()
    assert (await env.close(shown())).status_code == 200
    assert len(history_files(env, history)) == 1


async def test_a_copy_that_fails_its_check_is_kept_marked_and_never_adopted(env):
    body = await env.linked()
    sheet, history = body["trackerId"], body["historyId"]
    before = copy.deepcopy(tabs(env, sheet))
    env.google.fail.add("copy_differs")
    failed = await env.close(shown())
    assert failed.status_code == 502 and failed.json()["code"] == "copy_failed"
    kept, = history_files(env, history)
    assert kept["name"].startswith("(not verified) 2026-12-12 — LifeBuckets — ")
    assert kept["appProperties"]["verified"] == "false"
    assert failed.json()["kept"] == [{"id": kept["id"], "name": kept["name"]}]   # GUI page 29 names it
    assert tabs(env, sheet) == before
    env.google.fail.clear()
    done = await env.close(shown())
    assert done.status_code == 200 and done.json()["copy"]["id"] != kept["id"]
    names = sorted(f["name"] for f in history_files(env, history))
    assert len(names) == 2 and sum(not n.startswith("(not verified)") for n in names) == 1
    record = env.docs.data[CLOSE_RECORDS][record_key(env.reg["id"], sheet, "2026-12-12")]
    assert record["failed"] == [kept["id"]]


async def test_an_edit_during_the_copy_starts_once_more_and_a_second_answers_changed_during_close(env, monkeypatch):
    body = await env.linked()
    sheet, history = body["trackerId"], body["historyId"]
    original = env.google.copy
    edits = {"left": 1}

    async def copy_then_edit(token, file_id, name, parent_id, props):
        made = await original(token, file_id, name, parent_id, props)
        if edits["left"]:
            edits["left"] -= 1
            row = tabs(env, sheet)["Daily"][1]
            row += [None] * (10 - len(row))
            row[9] = f"hand edit {edits['left']}"
        return made
    monkeypatch.setattr(env.google, "copy", copy_then_edit)
    done = await env.close(shown())
    assert done.status_code == 200
    assert sum(f["name"].startswith("(not verified)") for f in history_files(env, history)) == 1
    # A second close, of the next day, meets an edit twice.
    tabs(env, sheet)["LifeBuckets"][:3] = [["Open day", "2026-12-13"], ["Phase", "close"], ["Revision", 9]]
    state = shown("2026-12-13", "close", 9)
    edits["left"] = 2
    refused = await env.close(state)
    assert refused.status_code == 409 and refused.json()["code"] == "changed_during_close"
    assert tabs(env, sheet)["LifeBuckets"][0][1] == "2026-12-13"   # nothing was reset


async def test_a_failed_reset_resumes_from_the_verified_copy_without_a_second_one(env):
    body = await env.linked()
    sheet, history = body["trackerId"], body["historyId"]
    env.sheets_world.fail = "batch_rejected"
    failed = await env.close(shown())
    assert failed.status_code == 502 and failed.json()["code"] == "close_incomplete"
    assert len(history_files(env, history)) == 1 and tabs(env, sheet)["LifeBuckets"][0][1] == "2026-12-12"
    record = env.docs.data[CLOSE_RECORDS][record_key(env.reg["id"], sheet, "2026-12-12")]
    assert record["state"] == "verified" and record["lease"] == 0
    env.sheets_world.fail = None
    done = await env.close(shown())
    assert done.status_code == 200 and done.json()["copy"]["id"] == record["copyId"]
    assert len(history_files(env, history)) == 1


async def test_a_live_lease_answers_close_in_progress(env):
    body = await env.linked()
    key = record_key(env.reg["id"], body["trackerId"], "2026-12-12")
    await env.docs.put(CLOSE_RECORDS, key, {"regId": env.reg["id"], "state": "started", "failed": [],
                                            "lease": 10 ** 12})
    answer = await env.close(shown())
    assert answer.status_code == 409 and answer.json()["code"] == "close_in_progress"
    assert history_files(env, body["historyId"]) == []


async def test_a_member_linked_before_folders_is_asked_for_a_folder_and_nothing_changes(env):
    await migrate(env.docs, {"owner": {"sheetId": simulated_id("owner")}}, {"owner": EMAIL}, now=1)
    await env.store.link("owner", simulated_id("owner"), EMAIL, "2026-12-12T00:00:00Z")
    env.reg["id"] = env.docs.data[MEMBERS]["owner"]["regId"]
    env.sheets_world.files[simulated_id("owner")]["tabs"]["LifeBuckets"] = local_tracker()["lifebuckets"]
    for row in env.sheets_world.files[simulated_id("owner")]["tabs"]["Daily"][1:]:
        if len(row) > 5:
            row[5] = None
    before = copy.deepcopy(env.sheets_world.files[simulated_id("owner")]["tabs"])
    answer = await env.close(shown())
    assert answer.status_code == 409 and answer.json()["code"] == "folder_needed"
    assert env.sheets_world.files[simulated_id("owner")]["tabs"] == before
    # After the folder step the tracker stays where it is, and its close copies it into History.
    await env.consent("folder")
    root = env.google.add_folder(EMAIL, "LifeBuckets")
    setup = (await env.call("POST", "/api/drive/setup", {"folderId": root})).json()
    done = await env.close(shown())
    assert done.status_code == 200, done.json()
    assert env.google.files[done.json()["copy"]["id"]]["parents"] == [setup["historyId"]]
    assert env.google._meta(simulated_id("owner"))["parents"] == [f"root:{EMAIL}"]
    assert "History" not in env.sheets_world.files[simulated_id("owner")]["tabs"] or \
        env.sheets_world.files[simulated_id("owner")]["tabs"]["History"] == before.get("History")


async def test_an_old_tab_still_holding_a_day_is_copied_when_today_opens(env):
    body = await env.linked(local_tracker(day="2026-12-12", phase="plan", revision=0))
    sheet, history = body["trackerId"], body["historyId"]
    tabs(env, sheet)["LifeBuckets"] = [["Open day", "2026-12-10"]]
    answer = await env.call("POST", "/api/tracker/cycle", {"event": "open", "shown": {"openDay": None,
        "phase": "new-day", "revision": 0}, "date": "2026-12-12"})
    assert answer.status_code == 200, answer.json()
    assert answer.json()["copy"]["name"].startswith("2026-12-10 — LifeBuckets — ")
    assert len(history_files(env, history)) == 1 and tabs(env, sheet)["LifeBuckets"][0] == ["Open day", "2026-12-12"]


async def test_a_disconnected_or_ended_grant_answers_grant_ended_with_its_reason(env):
    await env.linked()
    await env.call("POST", "/api/drive/disconnect", {})
    disconnected = await env.call("GET", "/api/tracker")
    assert disconnected.status_code == 403 and disconnected.json()["reason"] == "disconnected"
    await env.consent("reconnect")
    assert (await env.call("GET", "/api/tracker")).status_code == 200
    env.google.fail.add("invalid_grant")
    env.gwi.credentials._cache.clear()
    ended = await env.call("GET", "/api/tracker")
    assert ended.status_code == 403 and ended.json()["code"] == "grant_ended" and ended.json()["reason"] == "ended"


async def test_a_tracker_newer_than_the_code_answers_tracker_too_new(env):
    body = await env.linked()
    env.sheets_world.files[body["trackerId"]]["metadata"]["lifebuckets.schema"] = "99"
    answer = await env.call("GET", "/api/tracker")
    assert answer.status_code == 422 and answer.json()["code"] == "tracker_too_new"


async def test_a_tracker_moved_out_of_the_root_is_refused(env):
    body = await env.linked()
    env.google.files[body["trackerId"]]["parents"] = [env.google.add_folder(EMAIL, "Elsewhere")]
    answer = await env.call("GET", "/api/tracker")
    assert answer.status_code == 403 and answer.json()["code"] == "outside_root"


async def test_a_linked_members_question_reads_their_own_tracker_under_their_grant(env):
    body = await env.linked()
    item = tabs(env, body["trackerId"])["Daily"][1][0]
    env.google.calls.clear()
    answer = await env.call("POST", "/api/chatkit/ask", {"question": "What is planned?", "screen": "plan",
                                                         "step": "a-to-g", "itemIds": [item]})
    assert answer.status_code == 200, answer.json()
    assert [entry["itemId"] for entry in env.provider.asked[0]["items"]] == [item]
    assert not any(c["op"].startswith(("drive.copy", "drive.create")) for c in env.google.calls)


async def test_the_browser_suites_members_control_seeds_linked_accounts_through_the_real_folder_step(env):
    tracker_tabs = env.sheets_world.files[simulated_id("owner")]["tabs"]
    tracker_tabs["LifeBuckets"] = local_tracker()["lifebuckets"]
    for row in tracker_tabs["Daily"][1:]:
        if len(row) > 5:
            row[5] = None
    seeded = await env.call("POST", "/api/drive/simulated",
                            {"members": [{"uid": "owner", "email": EMAIL.upper(), "sheet": simulated_id("owner")}]})
    assert seeded.status_code == 200
    registration = (await env.call("GET", "/api/registration")).json()
    assert registration["state"] == "linked" and registration["driveAllowed"] is True
    env.reg["id"] = registration["regId"]
    member = env.docs.data[MEMBERS]["owner"]
    assert member["trackerId"] == simulated_id("owner") and member["trackerOutside"] is True
    assert (await env.call("GET", "/api/tracker")).status_code == 200
    done = await env.close(shown())
    assert done.status_code == 200 and env.google.files[done.json()["copy"]["id"]]["parents"] == [member["historyId"]]
    assert env.google._meta(simulated_id("owner"))["parents"] == [f"root:{EMAIL}"]   # never moved


async def test_the_members_control_without_a_folder_leaves_a_member_linked_before_folders(env):
    seeded = await env.call("POST", "/api/drive/simulated",
                            {"members": [{"uid": "owner", "email": EMAIL, "sheet": simulated_id("owner"), "folder": False}]})
    assert seeded.status_code == 200
    registration = (await env.call("GET", "/api/registration")).json()
    assert registration["state"] == "linked_no_folder"
    env.reg["id"] = registration["regId"]
    assert (await env.call("GET", "/api/tracker")).status_code == 200
    assert (await env.call("POST", "/api/drive/simulated", {"members": "owner"})).status_code == 400
    report = (await env.call("GET", "/api/drive/simulated")).json()
    assert set(report) == {"files", "calls"} and report["files"] == {}
