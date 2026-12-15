"""SPRINT-013 phase 1's experiment endpoint, end to end in a local run: the flag and who may use it, the consent through
the static page, the binding, and 06's steps A to G with the follow-ups C6 and C3, against the simulated two-identity
Drive. The deployed run makes the same calls through GoogleRest."""
import copy
import logging
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi import FastAPI
from server.auth import AuthenticationError
from server.gwi import DOC_MIME, FOLDER_MIME, SHEET_MIME, SHORTCUT_MIME
from server.gwi.simulated import MemoryDocs, SimulatedGoogle
from server.proof import REDIRECT, add_proof_routes, peak_per_minute, proof_component

T1, T2 = "t1@example.test", "t2@example.test"
ENV = {"LIFEBUCKETS_PROOF": "on", "LIFEBUCKETS_PROOF_UIDS": "t1,t2"}


class Verifier:
    async def claims(self, token):
        if token not in ("t1", "t2", "other"):
            raise AuthenticationError()
        return {"uid": token, "email": token + "@example.test", "email_verified": True, "provider": "google.com",
                "auth_time": 1}


def link(file_id):
    return f"https://drive.google.com/drive/folders/{file_id}"


def doc_link(file_id):
    return f"https://docs.google.com/document/d/{file_id}/edit"


@pytest.fixture
async def env():
    google, docs = SimulatedGoogle(), MemoryDocs()
    proof = proof_component(ENV, docs, "demo-lifebuckets", simulated_google=google)
    app = FastAPI()
    add_proof_routes(app, Verifier(), proof, simulated_google=google)
    drive = proof.simulated
    w = type("World", (), {})()
    w.proof, w.drive, w.docs, w.google = proof, drive, docs, google
    w.root = drive.add(T1, "LB013-root")
    drive.share(w.root, drive.account)
    for name, mime in (("Existing Doc", DOC_MIME), ("Existing Sheet", SHEET_MIME), ("Independent file", SHEET_MIME)):
        setattr(w, name.split()[1].lower(), drive.add(T1, name, mime, w.root))
    w.nested = drive.add(T1, "Nested", FOLDER_MIME, w.root)
    drive.add(T1, "Nested Doc", DOC_MIME, w.nested)
    drive.add(T1, "Later file", DOC_MIME, w.nested)
    w.deep = drive.add(T1, "Deep", FOLDER_MIME, w.nested)
    drive.add(T1, "Deep Sheet", SHEET_MIME, w.deep)
    w.private = drive.add(T1, "LB013-private")
    w.private_doc = drive.add(T1, "Private Doc", DOC_MIME, w.private)
    drive.add(T1, "Shortcut out", SHORTCUT_MIME, w.root, shortcutDetails={"targetId": w.private_doc})
    w.viewer = drive.add(T1, "LB013-viewer")
    drive.share(w.viewer, drive.account, "reader")
    w.t2_root = drive.add(T2, "LB013-T2-root")
    drive.share(w.t2_root, drive.account)
    w.t2_sheet = drive.add(T2, "T2 Sheet", SHEET_MIME, w.t2_root)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def call(method, path, body=None, token="t1", **params):
            headers = {"Authorization": "Bearer " + token} if token else {}
            response = await client.request(method, path, json=body, headers=headers, params=params)
            return response.status_code, response.json() if response.content else None

        async def consent(token="t1", account=None, second=False):
            status, body = await call("POST", "/api/proof/start", {"second": second}, token=token)
            assert status == 200
            url = urlparse(body["url"])
            params = {k: v[0] for k, v in parse_qs(url.query).items()}
            if account:
                params["account"] = account
            answer = await client.get(url.path, params=params)
            back = {k: v[0] for k, v in parse_qs(urlparse(answer.headers["location"]).query).items()}
            assert urlparse(answer.headers["location"]).path == "/proof-callback.html"
            status, body = await call("POST", "/api/proof/callback", back, token=None)
            return body["outcome"]

        async def run(step, token="t1", given=None, switches=None):
            status, body = await call("POST", "/api/proof/run", {"step": step, "input": given or {},
                                                                 "switches": switches or {}}, token=token)
            assert status == 200, body
            return body
        w.call, w.consent, w.run = call, consent, run
        yield w


async def test_the_routes_exist_only_with_the_flag_and_production_refuses_it():
    google, docs = SimulatedGoogle(), MemoryDocs()
    assert proof_component({}, docs, "demo-lifebuckets", simulated_google=google) is None
    assert proof_component({"LIFEBUCKETS_PROOF": "off"}, docs, "lifebuckets-bd43d") is None
    with pytest.raises(ValueError):
        proof_component({"LIFEBUCKETS_PROOF": "on"}, docs, "lifebuckets-bd43d")
    with pytest.raises(ValueError, match="needs"):
        proof_component({"LIFEBUCKETS_PROOF": "on"}, docs, "lifebuckets-dev")
    live = {"LIFEBUCKETS_PROOF": "on", "LIFEBUCKETS_PROOF_UIDS": "a", "LIFEBUCKETS_INTEGRATION_ACCOUNT":
            "lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com", "LIFEBUCKETS_PROOF_CLIENT_ID": "c",
            "LIFEBUCKETS_PROOF_CLIENT_SECRET": "s", "LIFEBUCKETS_KMS_KEY": "projects/p/locations/l/keyRings/r/cryptoKeys/k"}
    with pytest.raises(ValueError, match="redirect"):
        proof_component({**live, "LIFEBUCKETS_PROOF_REDIRECT_URI": "https://lifebuckets-dev.web.app/api/proof/callback"},
                        docs, "lifebuckets-dev")
    proof = proof_component({**live, "LIFEBUCKETS_PROOF_REDIRECT_URI": REDIRECT}, docs, "lifebuckets-dev")
    assert proof.testers == {"a"} and proof.simulated is None


async def test_only_the_listed_test_accounts_may_use_it(env):
    assert (await env.call("GET", "/api/proof/status", token="other"))[0] == 403
    assert (await env.call("GET", "/api/proof/status", token=None))[0] == 401
    status, body = await env.call("GET", "/api/proof/status")
    assert status == 200 and body["consented"] is False and any(s["id"] == "A" for s in body["steps"])


async def test_consent_returns_through_the_static_page_and_is_tied_to_the_signed_in_account(env):
    assert await env.consent() == "connected"
    assert (await env.call("GET", "/api/proof/status"))[1]["consented"] is True
    assert await env.consent(account=T2) == "account_mismatch"   # T1 is signed in, T2 consents
    start = (await env.call("POST", "/api/proof/start", {}))[1]["url"]
    params = parse_qs(urlparse(start).query)
    assert params["scope"][0].split() == ["openid", "https://www.googleapis.com/auth/drive.file"]
    assert "include_granted_scopes" not in params


async def test_a_to_g_run_through_the_endpoint_and_log_no_id_or_email(env, caplog):
    caplog.set_level(logging.INFO, logger="lifebuckets.proof")
    assert await env.consent() == "connected"
    bound = await env.run("bind", given={"link": link(env.root)})
    assert bound["verdict"] == "registered" and bound["checks"]["owner"] == "yes"
    a = await env.run("A")
    assert a["verdict"] == "pass" and a["missing"] == [] and isinstance(a["ownerEmailVisible"], bool)
    assert (await env.run("B"))["verdict"] == "pass"
    c1 = await env.run("C1")
    assert c1["verdict"] == "pass" and c1["ownedByMember"] is True
    c5 = await env.run("C5")
    assert c5["verdict"] == "recorded" and set(c5["crossing"]) == {"appProperties", "properties"}
    assert (await env.run("D3"))["verdict"] == "pass"
    assert (await env.run("D4"))["accountCreated"] is True   # as on dev (06's page 27): a folder uses no storage
    d4b = await env.run("D4b")   # but a file needs storage the account doesn't have
    assert d4b["verdict"] == "pass" and (d4b["status"], d4b["reason"]) == (403, "storageQuotaExceeded")
    d6 = await env.run("D6")
    assert {"D3 Sheet", "D4 folder"} <= set(d6["found"])
    e2 = await env.run("E2")
    assert e2["verdict"] == "pass" and e2["scopes"] == sorted(["openid", "https://www.googleapis.com/auth/drive.file"])
    await env.run("name", given={"link": doc_link(env.private_doc), "name": "Private Doc"})
    assert (await env.run("F1"))["verdict"] == "pass"
    assert (await env.run("F2"))["verdict"] == "pass"
    moved = next(i for i, f in env.drive.files.items() if f["name"] == "Moved Doc")
    env.drive.move_by_hand(moved, env.private)
    f3 = await env.run("F3")
    assert f3["verdict"] == "refused" and "memberReaches" not in f3 and f3["check"] == "refused"
    assert not any(r["identity"] == "member" for r in f3["rows"])   # Q9b: no read outside the folder
    await env.run("name", given={"link": link(env.private), "name": "LB013-private"})
    await env.run("name", given={"link": doc_link(env.t2_sheet), "name": "T2 Sheet"})
    f5 = await env.run("F5")
    assert f5["verdict"] == "pass" and all(v["googleCalls"] == 0 for v in f5["requests"].values())
    rows = [r for step in (a, c1) for r in step["rows"]]
    assert {r["identity"] for r in rows} >= {"account", "member"}
    log = caplog.text
    assert "proof step=" in log and "@" not in log and "sim-folder" not in log and "sim-file" not in log
    assert "sim-access" not in log and "sim-refresh" not in log


async def test_each_other_link_is_refused_by_its_check_and_overlap_both_ways(env):
    assert await env.consent() == "connected"
    for target, code in ((env.private, "folder_unreachable"), (env.doc, "not_a_folder"),
                         (env.viewer, "folder_not_editable"), (env.t2_root, "folder_not_owned")):
        assert (await env.run("bind", given={"link": link(target)}))["verdict"] == code
    for evidence in ("folder", "capabilities", "owner", "member", "scan"):
        refused = await env.run("bind", given={"link": link(env.root)}, switches={"withhold": evidence})
        assert refused["verdict"] != "registered"
    big = await env.run("bind", given={"link": link(env.root)}, switches={"scanLimit": 1})
    assert big["verdict"] == "folder_too_large"   # F6: fails closed past the lowered limit
    assert (await env.run("bind", given={"link": link(env.root)}))["verdict"] == "registered"
    assert await env.consent(token="t2") == "connected"
    inside = env.drive.add(T2, "T2 inside", FOLDER_MIME, env.root)
    assert (await env.run("bind", token="t2", given={"link": link(inside)}))["verdict"] == "folder_nested"
    await env.run("aside", switches={"aside": True})
    assert (await env.run("bind", token="t2", given={"link": link(inside)}))["verdict"] == "registered"
    assert (await env.run("bind", given={"link": link(env.root)}))["verdict"] == "folder_contains_other"
    await env.run("aside", switches={"aside": False})
    # F6's fourth case: T2's root moved under T1's is refused for T2 and skipped by T1's discovery, then moved back.
    assert (await env.run("bind", token="t2", given={"link": link(env.t2_root)}))["verdict"] == "registered"
    found = (await env.run("discover"))["found"]
    env.drive.move_by_hand(env.t2_root, env.root)
    assert (await env.run("root", token="t2"))["verdict"] == "folder_nested"
    assert (await env.run("discover"))["found"] == found   # T2's root and its Sheet are skipped
    env.drive.move_by_hand(env.t2_root, env.drive.root(T2))
    assert (await env.run("root", token="t2"))["verdict"] == "root_ok"


async def test_revocation_and_the_second_grant(env):
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    await env.run("C1")
    assert await env.consent(second=True) == "connected"
    status = (await env.call("GET", "/api/proof/status"))[1]
    assert status["consented"] and status["second"]
    g3 = await env.run("G3")
    assert g3["verdict"] == "pass" and g3["firstRefresh"] != "ok" and g3["secondRefresh"] is not None
    status = (await env.call("GET", "/api/proof/status"))[1]   # finding 9: an ended grant is no longer reported
    assert not status["consented"] and status["second"] == (g3["secondRefresh"] == "ok")
    start = (await env.call("POST", "/api/proof/start", {}))[1]
    assert "prompt=consent" in start["url"]   # so Google returns a refresh token again
    env.drive.unshare(env.root, env.drive.account)
    g1 = await env.run("G1")
    assert g1["verdict"] == "stopped" and g1["rootState"] == "folder_unshared"
    after = await env.run("G3")   # 06's day 2: G3 after G1 keeps its result although the root now refuses
    assert after["firstRefresh"] != "ok" and after["createdAfterRevoke"] is False
    assert after["createdAfterRevokeReason"] == "folder_unshared"
    assert (await env.call("POST", "/api/proof/disconnect", {"grant": 2}))[1]["revoked"] in ("revoked", "already", "none")


class Ended:
    """A member identity whose token Google has ended, as the deployed `RestIdentity` behaves after G3's revoke."""
    def __getattr__(self, name):
        async def call(*args, **kwargs):
            from server.gwi import GwiError
            raise GwiError("grant_ended", "ended")
        return call


async def test_the_g_steps_after_a_revoke_record_the_member_as_not_reached(env, monkeypatch):
    # 06's page 27, day 2: G6's member half raised grant_ended before its map was recorded.
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    await env.run("C1")
    monkeypatch.setattr(env.proof, "_member", lambda uid, email, store=None: Ended())
    g6 = await env.run("G6")
    member = {k: v for k, v in g6["reached"].items() if k.startswith("member:")}
    assert member and not any(member.values()) and set(g6["reached"]) >= {"account:Existing Doc", "member:Existing Doc"}
    assert g6["verdict"] in ("pass", "fail")
    rows = [r for r in g6["rows"] if r["identity"] == "member"]
    assert rows and all(r["status"] is None and r["reason"] == "grant_ended" for r in rows)
    g4 = await env.run("G4")
    assert g4["verdict"] == "recorded" and g4["reached"] and not any(g4["reached"].values())
    g3 = await env.run("G3")
    assert g3["createdAfterRevoke"] is False and g3["createdAfterRevokeReason"] == "grant_ended"


async def test_t19_records_booleans_and_keeps_another_persons_limited_folder_out_of_the_members_items(env):
    # 06's page 29, Parts C and D; 05's pages 44 and 45.
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    assert (await env.run("T19"))["items"] == {"T19 folder": {"named": False}, "T19 Doc": {"named": False}}
    folder = env.drive.add(T2, "T19 folder", FOLDER_MIME, env.root, inheritedPermissionsDisabled=True)
    doc = env.drive.add(T2, "T19 Doc", DOC_MIME, folder)
    await env.run("name", given={"link": link(folder), "name": "T19 folder"})
    await env.run("name", given={"link": doc_link(doc), "name": "T19 Doc"})
    await env.run("discover")
    limited = await env.run("T19")   # Part C: limited access, no direct share
    assert limited["verdict"] == "pass" and limited["listingRead"] is True
    assert limited["items"]["T19 folder"] == {"named": True, "opens": False, "inheritedOff": None,
                                              "inMemberItems": False, "listedInRoot": False}
    assert limited["items"]["T19 Doc"] == {"named": True, "opens": False, "inheritedOff": None, "inMemberItems": False}
    env.drive.share(folder, env.drive.account)   # Part D: T2 shares it with the account directly
    await env.run("discover")
    shared = await env.run("T19")
    assert shared["verdict"] == "pass"
    assert shared["items"]["T19 folder"] == {"named": True, "opens": True, "inheritedOff": True,
                                             "inMemberItems": False, "listedInRoot": True}
    assert shared["items"]["T19 Doc"]["opens"] is True and shared["items"]["T19 Doc"]["inMemberItems"] is False


# ---- Every row's pass rule on simulated Google (04's option 1; 07's page 54, step 1b) --------------------------------
# Each row of 06's pages 19, 20, 22, 23 and 26 is asserted here or in the tests above; test_proof.md maps them. The
# standing-fixture rule (04's page 25): Pablo's LB013 tree is made once, and a row leaves it as it found it, except the
# rows that are about changing it (D5's move, F3's and F6's moves by hand, G1's and G2's unsharing), whose change is
# asserted exactly.

def standing(env, ids):
    """The tree as Drive keeps it: name, parents, owner, shares and trashed, for the fixture's items."""
    files = env.drive.files
    return {i: (files[i]["name"], tuple(files[i].get("parents") or []), files[i]["owner"],
                tuple(sorted((who, share["role"]) for who, share in files[i]["shares"].items())),
                bool(files[i].get("trashed"))) for i in ids}


async def bound(env):
    fixture = list(env.drive.files)
    assert await env.consent() == "connected"
    assert (await env.run("bind", given={"link": link(env.root)}))["verdict"] == "registered"
    return fixture, standing(env, fixture)


async def test_rows_a_to_d_meet_their_pass_rules_and_leave_the_standing_tree_as_found(env):
    fixture, before = await bound(env)
    a = await env.run("A")   # all nine listed and read, nothing from LB013-private
    assert a["verdict"] == "pass" and a["missing"] == []
    b = await env.run("B")   # both edits, the owner unchanged, no copy
    assert b["verdict"] == "pass" and all(f["ownerUnchanged"] for f in b["files"].values())
    assert sum(f["name"] == "Existing Doc" for f in env.drive.files.values()) == 1
    c1 = await env.run("C1")
    assert c1["verdict"] == "pass" and c1["ownedByMember"] is True
    assert (await env.run("C5"))["verdict"] == "recorded"
    assert (await env.run("D1"))["verdict"] == "recorded"
    assert (await env.run("D3"))["verdict"] == "pass"   # T1 owns it all and the account reaches it
    assert (await env.run("D4"))["verdict"] == "recorded"
    assert (await env.run("D4b"))["verdict"] == "pass"
    assert standing(env, fixture) == before   # A to D4b leave Pablo's tree as they found it
    d5 = await env.run("D5")
    assert d5["verdict"] == "recorded"
    d6 = await env.run("D6")
    assert {"D3 folder", "D3 Sheet", "D4 folder"} <= set(d6["found"])
    after = standing(env, fixture)
    assert {i for i in before if before[i] != after[i]} <= {env.doc}   # D5 moves only Existing Doc
    if d5["moved"]["account"]:
        assert after[env.doc][1] == (env.nested,) and d5["moved"]["accountStillReaches"] is True


async def test_rows_e_work_with_no_browser_and_exactly_the_two_scopes(env):
    fixture, before = await bound(env)
    assert (await env.run("E1"))["verdict"] == "pass"
    e2 = await env.run("E2")
    assert e2["verdict"] == "pass" and e2["mintedOnServer"] is True
    assert e2["scopes"] == sorted(["openid", "https://www.googleapis.com/auth/drive.file"])
    assert (await env.run("E3"))["verdict"] == "pass"
    assert standing(env, fixture) == before


async def test_rows_f1_and_f2_are_refused_by_google_with_404_for_both_identities(env):
    fixture, before = await bound(env)
    await env.run("C1")
    await env.run("name", given={"link": doc_link(env.private_doc), "name": "Private Doc"})
    for step in ("F1", "F2"):
        result = await env.run(step)
        assert result["verdict"] == "pass" and not any(result["reached"].values())
        refused = [(r["identity"], r["status"], r["reason"]) for r in result["rows"]
                   if r["item"] in ("Private Doc", "shortcut target")]
        assert {who for who, _, _ in refused} == {"account", "member"}
        assert all((status, reason) == (404, "notFound") for _, status, reason in refused)
    assert standing(env, fixture) == before


async def ended_at_google(env, email=T1):
    """G5: the person removes LifeBuckets in their Google Account, which ends every grant they gave it."""
    for token, grant in list(env.google.refresh_tokens.items()):
        if grant["email"] == email and not grant["revoked"]:
            await env.google.revoke(token)


async def test_rows_g_stop_each_path_and_tell_unshared_from_revoked(env):
    fixture, before = await bound(env)
    await env.run("C1")
    assert await env.consent(token="t2") == "connected"
    assert (await env.run("bind", token="t2", given={"link": link(env.t2_root)}))["verdict"] == "registered"
    env.drive.unshare(env.root, env.drive.account)   # G1: T1 removes the account's share in Drive
    g1 = await env.run("G1")
    assert g1["verdict"] == "stopped" and g1["rootState"] == "folder_unshared"   # "no longer shared"
    g2 = await env.run("G2", token="t2")   # recorded, not judged
    assert g2["verdict"] == "recorded" and isinstance(g2["removed"], bool)
    assert await env.consent() == "connected"   # G4: a new grant, recorded
    assert (await env.run("G4"))["verdict"] == "recorded"
    await ended_at_google(env)
    g5 = await env.run("G5")
    assert g5["verdict"] == "pass" and g5["refresh"] == "ended"   # "access revoked", not "no longer shared"
    g6 = await env.run("G6")
    assert g6["verdict"] == "pass" and g6["reached"] and not any(g6["reached"].values())
    member = [r for r in g6["rows"] if r["identity"] == "member"]
    assert member and all(r["reason"] == "grant_ended" for r in member)
    after = standing(env, fixture)   # only the two shares G1 and G2 removed have changed
    assert {i for i in before if before[i] != after[i]} <= {env.root, env.t2_root}
    assert all(who != env.drive.account for who, _ in after[env.root][3])


async def test_create_then_place_and_the_app_made_folder_when_c1_fails(env):
    env.drive.drive_file_parents = "app"
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    assert (await env.run("C1"))["verdict"] == "fail"
    cut = await env.run("C6", switches={"cutAfterCreate": True})
    assert all(p["status"] == "cut" for p in cut["placements"].values())
    placed = await env.run("C6")
    assert placed["verdict"] == "placed" and all(p["resumed"] for p in placed["placements"].values())
    c3 = await env.run("C3")
    assert c3["folderMade"] and c3["shareByGrant"] and all(c3["created"].values())
    listed = await env.run("C3-list")
    assert {"C3 Doc", "C3 Sheet"} <= set(listed["found"])


def test_the_peak_counts_calls_in_any_sixty_seconds():
    history = [(0, "account", "sheet_write"), (30, "account", "sheet_read"), (59, "account", "sheet_write"),
               (61, "account", "sheet_write"), (200, "member", "sheet_write")]
    assert peak_per_minute(history, "account", "sheet") == 3
    assert peak_per_minute(history, "member") == 1


async def test_no_consent_url_ever_asks_include_granted_scopes(env):
    """05's rule: a new consent never merges earlier grants, whether first, second or after a stored grant."""
    for body in ({}, {"second": True}):
        url = (await env.call("POST", "/api/proof/start", body))[1]["url"]
        assert "include_granted_scopes" not in url
    assert await env.consent() == "connected"
    url = (await env.call("POST", "/api/proof/start", {}))[1]["url"]
    assert "include_granted_scopes" not in url and "prompt=consent" in url   # always asked (05's page 43, finding 9)


async def test_a_local_run_can_build_the_test_folders_for_an_account(env):
    status, links = await env.call("POST", "/api/proof/simulated", {"owner": T1}, token=None)
    assert status == 200 and set(links) == {"root", "private", "privateDoc"}
    assert (await env.call("POST", "/api/proof/simulated", {"owner": "not-an-email"}, token=None))[0] == 400
    assert await env.consent() == "connected"
    assert (await env.run("bind", given={"link": links["root"]}))["verdict"] == "registered"


async def test_c4b_copies_the_adopted_tracker_and_a_mismatch_marks_the_new_one_without_deleting(env, monkeypatch):
    """C4 through the endpoint, with the copy tests' fake Sheets world standing in for Google's Sheets API."""
    import importlib.util
    from pathlib import Path
    spec = importlib.util.spec_from_file_location("sheet_copy_tests", Path(__file__).with_name("test_gwi_sheet_copy.py"))
    helpers = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helpers)
    sheets = helpers.World()
    adopted = env.drive.add(T1, "Adopted tracker", SHEET_MIME, env.root)
    for store in (sheets.docs, sheets.meta, sheets.revisions, sheets.comments):
        store[adopted] = store.pop("source")
    sheets.docs["source"] = sheets.docs[adopted]   # the fake recomputes results from "source"
    renamed = []

    class Combo:
        def __init__(self, who):
            self.drive, self.sheet = env.drive.identity("account" if who == "account" else T1), helpers.Client(sheets, who)

        def __getattr__(self, name):
            return getattr(self.sheet, name) if hasattr(self.sheet, name) else getattr(self.drive, name)

        async def create(self, name, mime, parent, item=None):
            made = await self.drive.create(name, mime, parent, item=item)
            if mime == SHEET_MIME:
                sheets.empty(made["id"])
            return made

        async def rename(self, file_id, name, item=None):
            renamed.append(name)
            return {}

        async def upload_sheet(self, name, folder, data, item=None):   # C4c's import: the tabs, and no blank one
            made = await self.drive.create(name, SHEET_MIME, folder, item=item)
            sheets.docs[made["id"]] = {**copy.deepcopy(sheets.docs[adopted]), "spreadsheetId": made["id"]}
            return made
    proof = env.proof
    monkeypatch.setattr(proof, "_account", lambda: Combo("account"))
    monkeypatch.setattr(proof, "_member", lambda uid, email, store=None: Combo("member"))
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    monkeypatch.setattr(proof, "simulated", None)
    copied = await env.run("C4b")
    assert copied["verdict"] == "pass", copied
    assert copied["switched"] is False and copied["deleted"] is False and all(copied["originalUntouched"].values())
    assert all(v["result"] == "yes" for v in copied["kept"].values())
    altered = await env.run("C4b", switches={"mismatch": True})
    assert altered["verdict"] == "mismatch" and altered["marked"] is True and altered["deleted"] is False
    assert renamed == ["(not verified) Adopted tracker (C4b)"]
    imported = await env.run("C4c")   # 06's page 24, finding 6: the import gets the About tab it lacked
    assert imported["verdict"] == "pass" and imported["aboutAdded"] is True and imported["aboutWritten"] is True

    write = helpers.Client.sheets_values

    async def refused(self, file_id, cells, rows, item=None):   # only the About tab's write fails
        from server.gwi import GoogleError
        if helpers.ABOUT_TAB in cells:
            raise GoogleError(400, "badRequest")
        return await write(self, file_id, cells, rows, item=item)
    monkeypatch.setattr(helpers.Client, "sheets_values", refused)
    unwritten = await env.run("C4c", switches={"mismatch": True})
    assert unwritten["verdict"] == "mismatch" and unwritten["aboutWritten"] is False and unwritten["marked"] is True
    assert renamed[-1] == "(not verified) Adopted tracker (C4c)"
    assert (await env.run("C4d"))["verdict"] == "not_built"


# ---- 05's page 43 after phase 1: the Google identity claim, read when consent starts ----------------------------------

async def test_consent_reports_with_booleans_only_whether_the_claim_matches(env, caplog):
    caplog.set_level(logging.INFO)
    assert await env.consent() == "connected"
    checks = (await env.call("GET", "/api/proof/status"))[1]["subjectCheck"]
    assert checks == {"1": {"claimSub": True, "claimRecorded": True}}
    assert "proof step=subject grant=1 claim_sub=true claim_recorded=true" in caplog.text
    assert await env.consent(account=T2) == "account_mismatch"
    assert (await env.call("GET", "/api/proof/status"))[1]["subjectCheck"]["1"]["claimSub"] is False
    assert "sim-sub-" not in caplog.text and T1 not in caplog.text and T2 not in caplog.text


async def test_the_members_expired_states_go_at_their_next_request(env):
    from server.gwi.oauth import STATES
    env.docs.data.setdefault(STATES, {}).update({
        "old-t1": {"uid": "t1", "email": T1, "expires": 5}, "old-t2": {"uid": "t2", "email": T2, "expires": 5}})
    assert (await env.call("GET", "/api/proof/status"))[0] == 200
    assert set(env.docs.data[STATES]) == {"old-t2"}


def live_proof():
    from server.gwi.simulated import MemoryDocs
    docs = MemoryDocs()
    env = {"LIFEBUCKETS_PROOF": "on", "LIFEBUCKETS_PROOF_UIDS": "a", "LIFEBUCKETS_PROOF_REDIRECT_URI": REDIRECT,
           "LIFEBUCKETS_INTEGRATION_ACCOUNT": "lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com",
           "LIFEBUCKETS_PROOF_CLIENT_ID": "c", "LIFEBUCKETS_PROOF_CLIENT_SECRET": "s",
           "LIFEBUCKETS_KMS_KEY": "projects/p/locations/l/keyRings/r/cryptoKeys/k"}
    return docs, proof_component(env, docs, "lifebuckets-dev")


@pytest.mark.parametrize("google,status", [(None, 403), ("google-sub-1", 200)])
async def test_the_deployed_start_needs_the_tokens_single_google_identity(google, status):
    from server.gwi.oauth import STATES

    class LiveVerifier:
        async def claims(self, token):
            return {"uid": "a", "email": "a@example.test", "email_verified": True, "auth_time": 1, "google": google}
    docs, proof = live_proof()
    app = FastAPI()
    add_proof_routes(app, LiveVerifier(), proof)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        answer = await client.post("/api/proof/start", json={}, headers={"Authorization": "Bearer a"})
    assert answer.status_code == status
    if google is None:   # refused before any state is written or anyone is sent to Google
        assert answer.json() == {"code": "account_mismatch"} and not docs.data.get(STATES)
    else:
        (record,) = docs.data[STATES].values()
        assert record["google"] == google and "email" not in record
        assert "login_hint" not in answer.json()["url"]


@pytest.mark.parametrize("firebase,expected", [
    ({"identities": {"google.com": ["g-1"], "email": ["a@example.test"]}}, "g-1"),
    ({"identities": {"google.com": ["g-1", "g-2"]}}, None),
    ({"identities": {"google.com": []}}, None),
    ({"identities": {"google.com": [""]}}, None),
    ({"identities": {"google.com": "g-1"}}, None),
    ({"identities": {"email": ["a@example.test"]}}, None),
    ({}, None), (None, None)])
def test_the_google_identity_is_the_single_non_empty_google_entry(firebase, expected):
    from server.auth import google_identity
    assert google_identity(firebase) == expected


async def test_the_verifier_reads_the_claim_from_the_verified_token_without_check_revoked(monkeypatch):
    from server import auth as module
    seen = {}

    def verify(token, app=None, **options):
        seen.update(options)
        return {"uid": "u1", "email": "a@example.test", "email_verified": True, "auth_time": 1,
                "firebase": {"sign_in_provider": "google.com", "identities": {"google.com": ["g-1"]}}}
    monkeypatch.setenv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")
    monkeypatch.setattr(module.auth, "verify_id_token", verify)
    claims = await module.FirebaseVerifier("demo-lifebuckets").claims("token")
    assert claims["google"] == "g-1" and claims["provider"] == "google.com" and "check_revoked" not in seen


async def test_d4b_records_a_created_sheet_as_a_finding_and_never_trashes_it(env, monkeypatch):
    assert await env.consent() == "connected"
    await env.run("bind", given={"link": link(env.root)})
    drive, made = env.drive, {}
    real = drive.create

    def lenient(who, name, mime, parent_id, item):   # a Google that would let the account own a file
        if who == "account":
            file_id = drive.add(drive.account, name, mime, parent_id)
            made["id"] = file_id
            return drive._view(who, drive.files[file_id])
        return real(who, name, mime, parent_id, item)
    monkeypatch.setattr(drive, "create", lenient)
    found = await env.run("D4b")
    assert found["verdict"] == "finding" and found["accountCreated"] is True and found["trashed"] is False
    assert not drive.files[made["id"]].get("trashed")   # kept until 00 confirms Pablo's yes
    assert "D4b Sheet" in (await env.call("GET", "/api/proof/status"))[1]["items"]
