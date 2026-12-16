"""SPRINT-013's Connect (S013-AC01, AC02, AC05, AC06, AC07): share a folder, paste its link, approve drive.file. The
whole path runs through the app's own routes against the simulated Google, which holds each token to what 06 saw real
Google allow it."""
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.drive_setup import DriveSetup
from server.gwi import DRIVE_FILE_SCOPE, DRIVE_SCOPE, FOLDER_MIME, SHEET_MIME
from server.gwi.credentials import CREDENTIALS, record_id
from server.gwi.folders import FOLDERS
from server.gwi.simulated import INTEGRATION_ADDRESS, MemoryDocs, SimulatedComponent, subject_for
from server.membership import MEMBERS, REG_HEADER, Membership
from server.tests.test_day_copy import local_tracker as closing_tracker, shown
from server.tests.test_drive_setup import local_tracker
from server.tracker import MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker


class Verifier:
    """A Google sign-in: the token names one Google account, which the approval must match."""
    google = True

    async def claims(self, token):
        if token not in ("owner", "other"):
            raise AuthenticationError()
        email = token + "@example.test"
        return {"uid": token, "email": email, "email_verified": True, "provider": "google.com", "auth_time": 10**12,
                "google": subject_for(email) if self.google else None}

    async def verify(self, token):
        return token


class World:
    """One person's clicks, as HTTP calls."""

    def __init__(self, client, gwi, membership, verifier):
        self.client, self.gwi, self.google, self.membership, self.verifier = client, gwi, gwi.google, membership, verifier
        self.reg = {}

    async def call(self, method, path, body=None, who="owner"):
        headers = {"Authorization": "Bearer " + who, **({REG_HEADER: self.reg[who]} if who in self.reg else {})}
        return await self.client.request(method, path, json=body, headers=headers)

    async def register(self, who="owner", invited=True):
        if invited:
            await self.gwi.docs.put("allowlist", who + "@example.test", {"addedAt": 1, "by": "test"})
        answer = (await self.call("POST", "/api/register", {"requestKey": "request-key-" + who}, who)).json()
        self.reg[who] = answer["regId"]
        return answer

    def folder(self, who="owner", name="Life", role="writer", parent=None):
        folder = self.google.add_folder(who + "@example.test", name, parent)
        if role:
            self.google.owner_shares(folder, role=role)
        return folder

    @staticmethod
    def link(folder):
        return f"https://drive.google.com/drive/folders/{folder}?usp=sharing"

    async def approve(self, who="owner", as_account=None, scopes=None, purpose="connect"):
        """Connect, Google's screen, and the static page's POST. Returns the outcome the page is told."""
        started = await self.call("POST", "/api/drive/connect", {"purpose": purpose}, who)
        assert started.status_code == 200, started.json()
        asked = parse_qs(urlparse(started.json()["url"]).query)
        code = self.google.issue_code((as_account or who) + "@example.test", scopes or asked["scope"][0].split())
        self.asked = asked
        answer = await self.client.post("/api/drive/callback", json={"code": code, "state": asked["state"][0]})
        return answer.json()["outcome"]

    async def finish(self, folder, who="owner", **extra):
        return await self.call("POST", "/api/drive/setup",
                               {"folderLink": self.link(folder), "tracker": local_tracker(), **extra}, who)

    def files(self, folder):
        return {f["name"]: f for f in self.google.files.values() if folder in f["parents"]}


@pytest.fixture
async def world():
    sheets, docs = SimulatedTracker(), MemoryDocs()
    gwi = SimulatedComponent(sheets, docs=docs, flow="constrained")
    store, membership, verifier = MemoryLinkStore(), Membership(docs), Verifier()
    tracker = Tracker(sheets, store, sheets.share_with)
    setup = DriveSetup(membership, gwi, store)
    tracker.attach(membership, gwi)
    app = create_app(verifier, tracker=tracker, membership=membership, credentials=gwi.credentials, setup=setup,
                     limiter=RateLimiter())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        yield World(client, gwi, membership, verifier)


async def test_share_paste_approve_connects_and_the_tracker_belongs_to_the_member(world):
    registered = await world.register()
    assert (registered["flow"], registered["integrationAddress"]) == ("four_steps", INTEGRATION_ADDRESS)
    folder = world.folder()
    assert (await world.call("POST", "/api/drive/folder", {"link": world.link(folder)})).json() == {"shared": True}
    assert await world.approve() == "connected"
    assert world.asked["scope"] == ["openid " + DRIVE_FILE_SCOPE]
    assert urlparse(world.asked["redirect_uri"][0]).path == "/drive-callback.html"
    assert "include_granted_scopes" not in world.asked and "login_hint" not in world.asked
    done = await world.finish(folder)
    assert done.status_code == 200, done.json()
    assert (done.json()["state"], done.json()["rootId"], done.json()["created"]) == ("linked", folder, True)
    made = world.files(folder)
    assert {name: f["mimeType"] for name, f in made.items()} == {"LifeBuckets": SHEET_MIME, "History": FOLDER_MIME}
    assert {f["owner"] for f in made.values()} == {"owner@example.test"}   # never the integration account
    read = await world.call("GET", "/api/tracker")
    assert read.status_code == 200, read.json()
    # The grant stored is drive.file only, and the folder is registered to this member.
    assert (await world.gwi.docs.get(CREDENTIALS, record_id("owner")))["scopes"] == sorted(["openid", DRIVE_FILE_SCOPE])
    assert (await world.gwi.docs.get(FOLDERS, folder))["uid"] == "owner"


async def test_the_open_day_is_read_back_saved_and_closed_into_history(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    await world.finish(folder)
    view = (await world.call("GET", "/api/tracker")).json()
    assert view["openDay"] == "2026-12-12"
    history = world.files(folder)["History"]["id"]
    saved = await world.call("POST", "/api/drive/snapshots", {"snapshotId": "snapshot-1", "day": "2026-12-11",
                                                              "closedAt": "2026-12-11T20:00:00Z", "tracker": local_tracker()})
    assert saved.status_code == 200, saved.json()
    assert [f["owner"] for f in world.files(history).values()] == ["owner@example.test"]


async def test_closing_a_day_copies_the_tracker_into_history_as_the_members_own_file(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    await world.finish(folder, tracker=closing_tracker())
    closed = await world.call("POST", "/api/tracker/cycle", {"event": "close", "shown": shown()})
    assert closed.status_code == 200, closed.json()
    copies = list(world.files(world.files(folder)["History"]["id"]).values())
    assert [(f["id"], f["owner"]) for f in copies] == [(closed.json()["copy"]["id"], "owner@example.test")]


async def test_a_retry_after_a_failure_makes_nothing_twice(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    world.google.fail = {"create_refused"}
    assert (await world.finish(folder)).status_code == 502
    world.google.fail = set()
    assert (await world.finish(folder)).status_code == 200
    assert sorted(world.files(folder)) == ["History", "LifeBuckets"]


@pytest.mark.parametrize("role, code, status", [(None, "folder_unreachable", 409), ("reader", "folder_not_editable", 409)])
async def test_the_link_check_says_what_is_wrong_with_the_share_before_any_approval(world, role, code, status):
    await world.register()
    answer = await world.call("POST", "/api/drive/folder", {"link": world.link(world.folder(role=role))})
    assert (answer.status_code, answer.json()["code"]) == (status, code)


async def test_the_link_check_refuses_what_is_not_a_folder_link_or_not_a_folder(world):
    await world.register()
    folder = world.folder()
    sheet = world.google.add_sheet("owner@example.test", "A sheet", folder)
    for link, code in (("my folder", "folder_link_invalid"), ("https://example.test/drive/folders/" + folder, "folder_link_invalid"),
                       (world.link(sheet), "not_a_folder")):
        assert (await world.call("POST", "/api/drive/folder", {"link": link})).json()["code"] == code


async def test_someone_elses_folder_is_refused_even_when_lifebuckets_can_edit_it(world):
    await world.register()
    theirs = world.folder("other", "Theirs")
    assert await world.approve() == "connected"
    refused = await world.finish(theirs)
    assert (refused.status_code, refused.json()["code"]) == (403, "folder_not_owned")
    assert world.files(theirs) == {} and (await world.gwi.docs.get(MEMBERS, "owner"))["state"] == "local"


async def test_a_folder_connected_to_another_account_is_refused(world):
    await world.register("other")
    theirs = world.folder("other", "Theirs")
    assert await world.approve("other") == "connected"
    assert (await world.finish(theirs, "other")).status_code == 200
    await world.register()
    inside = world.google.add_folder("owner@example.test", "Mine inside theirs", theirs)
    world.google.owner_shares(inside)
    await world.approve()
    assert (await world.finish(inside)).json()["code"] == "folder_nested"


async def test_another_google_account_full_drive_or_an_unticked_box_stores_nothing(world):
    await world.register()
    assert await world.approve(as_account="other") == "account_mismatch"
    assert await world.approve(scopes=["openid", DRIVE_FILE_SCOPE, DRIVE_SCOPE]) == "scope_refused"
    assert await world.approve(scopes=["openid"]) == "scope_missing"
    assert await world.gwi.docs.get(CREDENTIALS, record_id("owner")) is None


async def test_without_an_approval_or_an_invitation_nothing_is_made(world):
    await world.register()
    folder = world.folder()
    assert (await world.finish(folder)).json()["code"] == "grant_ended"
    await world.register("other", invited=False)
    for path, body in (("/api/drive/folder", {"link": world.link(folder)}), ("/api/drive/connect", {"purpose": "connect"})):
        assert (await world.call("POST", path, body, "other")).json()["code"] == "not_invited"
    assert "integrationAddress" not in (await world.call("GET", "/api/registration", who="other")).json()
    assert world.files(folder) == {}


async def test_a_session_with_no_google_account_is_refused_before_google(world, monkeypatch):
    world.verifier.google = False
    monkeypatch.delattr(SimulatedComponent, "subject_for")   # the local runs' stand-in, which the real server lacks
    await world.register()
    assert (await world.call("POST", "/api/drive/connect", {"purpose": "connect"})).json()["code"] == "account_mismatch"


async def test_a_sheet_another_app_made_is_left_alone_and_a_new_tracker_is_made(world):
    await world.register()
    folder = world.folder()
    from server.drive_setup import starter
    cells = starter()
    old = world.google.add_sheet("owner@example.test", "My old tracker", folder,
                                 tabs={"Daily": cells["daily"], "LifeBuckets": cells["lifebuckets"]})
    await world.approve()
    done = (await world.finish(folder)).json()
    assert done["created"] and done["trackerId"] != old


async def test_the_old_folder_browser_and_folder_ids_are_closed_in_this_flow(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    assert (await world.call("GET", "/api/drive/folders")).json()["code"] == "operation_not_allowed"
    assert (await world.call("POST", "/api/drive/setup", {"folderId": folder, "tracker": local_tracker()})).json()["code"] == "invalid_request"


async def test_unsharing_stops_the_tracker_and_sharing_again_brings_it_back(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    await world.finish(folder)
    world.google.owner_shares(folder, role=None)
    assert (await world.call("GET", "/api/tracker")).status_code != 200
    world.google.owner_shares(folder)
    assert (await world.call("GET", "/api/tracker")).status_code == 200


async def test_disconnect_and_reconnect_keep_the_same_tracker(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    before = (await world.finish(folder)).json()["trackerId"]
    assert (await world.call("POST", "/api/drive/disconnect", {})).status_code == 200
    assert (await world.call("GET", "/api/tracker")).status_code != 200
    assert await world.approve(purpose="reconnect") == "connected"
    assert (await world.call("GET", "/api/tracker")).status_code == 200
    assert (await world.gwi.docs.get(MEMBERS, "owner"))["trackerId"] == before


async def test_an_account_connected_the_old_way_is_told_how_to_move(world):
    await world.register()
    await world.membership.update("owner", world.reg["owner"], state="linked", rootId="old", trackerId="old")
    refused = await world.call("POST", "/api/drive/connect", {"purpose": "reconnect"})
    assert (refused.status_code, refused.json()["code"]) == (409, "move_needed")


async def test_closing_the_account_frees_the_folder_for_a_new_registration(world):
    await world.register()
    folder = world.folder()
    await world.approve()
    await world.finish(folder)
    challenge = (await world.call("POST", "/api/account/close/start", {})).json()["challenge"]
    closed = await world.call("POST", "/api/account/close/confirm", {"challenge": challenge, "text": "CLOSE"})
    assert closed.status_code == 200, closed.json()
    assert await world.gwi.docs.get(FOLDERS, folder) is None
    assert sorted(world.files(folder)) == ["History", "LifeBuckets"]   # the member's files stay


async def test_the_callback_page_gets_only_an_outcome(world):
    denied = await world.client.post("/api/drive/callback", json={"state": "x" * 20, "error": "access_denied"})
    assert denied.json() == {"outcome": "state_invalid"}
    for body in ({}, {"state": 1}, {"state": "x" * 20, "extra": "1"}):
        assert (await world.client.post("/api/drive/callback", json=body)).status_code == 400
