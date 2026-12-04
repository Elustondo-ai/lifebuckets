"""Tracker routes and module against the simulated Google and an in-memory link store. No live Google call."""
import copy
import json
import logging
from datetime import date

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.tracker import (CANARY_ROW, CANARY_TOKEN, HEADER_ROW, GoogleError, GoogleSheets, MemoryLinkStore,
    RateLimiter, SimulatedTracker, Tracker, color, fixture_daily, open_day, simulated_id, TrackerError)

TODAY = date(2026, 12, 1)
STRUCTURAL = {"addSheet"}


class Verifier:
    """Synthetic ID tokens: the token names the account."""
    accounts = {
        "owner": ("owner", "owner@example.test", True, "google.com"),
        "other": ("other", "other@example.test", True, "google.com"),
        "fresh": ("fresh", "fresh@example.test", True, "google.com"),
        "shouty": ("shouty", "FRESH@Example.Test", True, "google.com"),
        "twin": ("twin", "owner@example.test", True, "google.com"),
        "unverified": ("unverified", "unverified@example.test", False, "google.com"),
        "password": ("password", "fresh@example.test", True, "password"),
    }

    async def claims(self, token):
        if token not in self.accounts:
            raise AuthenticationError()
        uid, email, verified, provider = self.accounts[token]
        return {"uid": uid, "email": email, "email_verified": verified, "provider": provider}

    async def verify(self, token):
        return (await self.claims(token))["uid"]


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def url(name):
    return f"https://docs.google.com/spreadsheets/d/{simulated_id(name)}/edit#gid=0"


@pytest.fixture
async def env():
    google, store, clock = SimulatedTracker(), MemoryLinkStore(), Clock()
    tracker = Tracker(google, store, google.share_with, today=lambda: TODAY)
    app = create_app(Verifier(), tracker=tracker, limiter=RateLimiter(clock))
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        client.google, client.store, client.clock, client.tracker = google, store, clock, tracker

        async def call(method, path, token="owner", body=None, **kw):
            headers = {"Authorization": "Bearer " + token} if token is not None else {}
            return await client.request(method, path, headers=headers, json=body, **kw)
        client.call = call
        await store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-01T00:00:00Z")
        await store.link("other", simulated_id("other"), "other@example.test", "2026-12-01T00:00:00Z")
        yield client


def ops(google, kind=None):
    return [w["op"] for w in google.writes] if kind is None else [c["op"] for c in google.calls]


def tab(google, name, tab_name="Daily"):
    return google.files[simulated_id(name)]["tabs"][tab_name]


async def set_tabs(client, name, **tabs):
    response = await client.post("/api/tracker/simulated", json={"sheet": simulated_id(name), "tabs": tabs})
    assert response.status_code == 200


# ---- AC01: linking ------------------------------------------------------------------------------------------------

async def test_link_owned_sheet_stores_it_and_creates_nothing_when_the_tab_exists(env):
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("fresh")})
    assert response.status_code == 200 and set(response.json()) == {"linkedAt"}
    assert (await env.store.get("fresh"))["sheetId"] == simulated_id("fresh")
    assert env.google.writes == []


async def test_link_adds_the_lifebuckets_tab_only_when_missing(env):
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("notab")})
    assert response.status_code == 200
    assert env.google.writes == [{"op": "addSheet", "sheet": simulated_id("notab"), "title": "LifeBuckets", "A1": "Open day"}]
    assert tab(env.google, "notab", "LifeBuckets") == [["Open day"]]
    assert (await env.call("GET", "/api/tracker", "fresh")).status_code == 200
    again = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("notab")})
    assert again.status_code == 200 and len(env.google.writes) == 1


async def test_link_hidden_owner_email_uses_the_owner_permission(env):
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("hidden-visible")})).status_code == 200


async def test_link_compares_email_without_case(env):
    assert (await env.call("POST", "/api/tracker/link", "shouty", {"link": url("fresh")})).status_code == 200


@pytest.mark.parametrize("sheet", ["owner", "unshared", "shareddrive", "hidden-private", "document", "nonexistent"])
async def test_every_ownership_failure_is_the_same_refusal_and_reads_nothing(env, sheet):
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url(sheet)})
    assert response.status_code == 422 and response.json()["code"] == "link_refused"
    assert response.json()["error"].startswith("LifeBuckets could not link that spreadsheet.")
    assert response.json()["shareWith"] == env.google.share_with
    assert await env.store.get("fresh") is None and env.google.writes == []
    assert all(op.startswith("drive.") for op in ops(env.google, "calls"))


async def test_link_messages_leave_the_address_to_share_with(env):
    # Page 27, fix 2: the link screen names the address once, in step 1, so these two messages leave it out.
    share = env.google.share_with
    unlinked = (await env.call("GET", "/api/tracker", "fresh")).json()
    refused = (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("owner")})).json()
    assert unlinked["code"] == "not_linked" and unlinked["error"] == "No tracker is linked to this account yet."
    assert refused["code"] == "link_refused" and refused["error"] == (
        "LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, "
        "shared as Editor with the address above.")
    for body in (unlinked, refused):
        assert share not in body["error"] and body["shareWith"] == share
    # not_editor shows on the map, where step 1 is not visible, so it keeps the address.
    env.google.files[simulated_id("owner")]["editor"] = False
    view_only = (await env.call("POST", "/api/tracker/status", body=status())).json()
    assert view_only["code"] == "not_editor" and share in view_only["error"]


async def test_a_sheet_linked_to_another_account_is_refused(env):
    # Same Google email, different account: the sheet record already names the first account.
    response = await env.call("POST", "/api/tracker/link", "twin", {"link": url("owner")})
    assert response.json()["code"] == "link_refused" and await env.store.get("twin") is None


@pytest.mark.parametrize("link", ["https://example.com/spreadsheets/d/" + "a" * 30, "http://docs.google.com/spreadsheets/d/" + "a" * 30,
    "https://docs.google.com/document/d/" + "a" * 30, "https://docs.google.com/spreadsheets/d/short", url("fresh") + "\n", ""])
async def test_a_link_that_is_not_a_sheet_link_is_refused_before_google(env, link):
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": link})
    assert response.status_code == 400 and response.json()["code"] == "invalid_link" and env.google.calls == []


@pytest.mark.parametrize("problem,code", [("no_daily", "setup_needed"), ("header", "layout_changed"), ("rows", "invalid_rows")])
async def test_link_checks_the_daily_tab_before_creating_or_storing(env, problem, code):
    daily = fixture_daily()
    tabs = {"Other": [["x"]]} if problem == "no_daily" else {"Daily": daily}
    if problem == "header":
        daily[0][4], daily[0][5] = daily[0][5], daily[0][4]
    if problem == "rows":
        daily.append(["Z1", "Nowhere", "Lost"])
    await set_tabs(env, "notab", **tabs)
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("notab")})
    assert response.status_code == 422 and response.json()["code"] == code
    assert await env.store.get("fresh") is None and env.google.writes == []


async def test_unverified_or_password_sign_in_cannot_link_in_production(env):
    for token in ["unverified", "password"]:
        response = await env.call("POST", "/api/tracker/link", token, {"link": url("fresh")})
        assert response.status_code == 403 and response.json()["code"] == "email_unverified"
    assert env.google.calls == []


async def test_local_runs_accept_verified_emulator_password_accounts():
    google = SimulatedTracker()
    app = create_app(Verifier(), tracker=Tracker(google, MemoryLinkStore(), google.share_with), accept_password=True)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/tracker/link", json={"link": url("fresh")}, headers={"Authorization": "Bearer password"})
    assert response.status_code == 200


async def test_relinking_replaces_the_earlier_link_and_a_failure_keeps_it(env):
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("fresh")})).status_code == 200
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("unshared")})).status_code == 422
    assert (await env.store.get("fresh"))["sheetId"] == simulated_id("fresh")
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("notab")})).status_code == 200
    assert (await env.store.get("fresh"))["sheetId"] == simulated_id("notab")
    assert await env.store.sheet_uid(simulated_id("fresh")) is None


# ---- AC02 and AC03: reading -----------------------------------------------------------------------------------------

async def test_the_map_is_every_data_row_in_sheet_order_and_loading_writes_nothing(env):
    response = await env.call("GET", "/api/tracker")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"openDay", "rows", "readAt", "assistant"} and body["openDay"] is None
    assert [r["itemId"] for r in body["rows"]] == ["A", "A1", "A1a", "A1b", "A2", "A3", "B", "B1"]
    assert [r["level"] for r in body["rows"]][:4] == ["category", "bucket", "sub-bucket", "sub-bucket"]
    mind = body["rows"][1]
    assert mind == {"itemId": "A1", "level": "bucket", "category": "Life", "bucket": "Mind", "subBucket": "",
                    "name": "Mind", "status": "blue", "actionStatusDay": "green", "currentFocus": "Read before bed"}
    assert body["rows"][3]["name"] == CANARY_ROW and body["rows"][5]["status"] == "unknown"
    assert body["rows"][4]["status"] == body["rows"][4]["actionStatusDay"] == "white"
    assert "Not read" not in response.text and env.google.writes == []


async def test_a_change_made_in_the_sheet_appears_on_the_next_read(env):
    tab(env.google, "owner")[2][4] = -2
    assert (await env.call("GET", "/api/tracker")).json()["rows"][1]["status"] == "red"


# ---- AC04: colors -----------------------------------------------------------------------------------------------------

@pytest.mark.parametrize("value,expected", [(2, "blue"), (1, "green"), (0, "white"), (-1, "yellow"), (-2, "red"),
    (None, "white"), ("", "white"), ("  ", "white"), ("2", "blue"), (" -1 ", "yellow"), (2.0, "blue"), (3, "unknown"),
    (0.5, "unknown"), ("TRUE", "unknown"), (True, "unknown"), (False, "unknown"), ("green", "unknown"), ("+1", "unknown")])
def test_numbers_show_as_colors(value, expected):
    assert color(value) == expected


@pytest.mark.parametrize("cell,expected", [(None, None), ("", None), ("2026-12-01", "2026-12-01"), (46357, "2026-12-01")])
def test_open_day_cell(cell, expected):
    assert open_day(cell) == expected


@pytest.mark.parametrize("cell", ["yesterday", "2026-02-30", "12/01/2026", 5, True])
def test_unreadable_open_day(cell):
    with pytest.raises(TrackerError, match="bad_open_day"):
        open_day(cell)


# ---- AC05: one-cell writes ---------------------------------------------------------------------------------------------

def status(item="A1", field="status", expected="blue", chosen="red", day=None):
    body = {"itemId": item, "field": field, "expected": expected, "color": chosen}
    return body | ({"openDay": day} if day else {})


async def test_a_color_writes_one_number_into_its_cell(env):
    response = await env.call("POST", "/api/tracker/status", body=status())
    assert response.status_code == 200 and response.json()["color"] == "red"
    assert env.google.writes == [{"op": "update", "sheet": simulated_id("owner"), "range": "Daily!E3", "value": -2}]


async def test_the_write_follows_the_item_id_after_rows_move(env):
    daily = fixture_daily()
    daily.insert(1, ["A0", "Life", "Awareness"])
    await set_tabs(env, "owner", Daily=daily, LifeBuckets=[["Open day"]])
    before = copy.deepcopy(tab(env.google, "owner"))
    assert (await env.call("POST", "/api/tracker/status", body=status())).status_code == 200
    assert env.google.writes[-1]["range"] == "Daily!E4"
    after = tab(env.google, "owner")
    assert after[3][4] == -2 and [r for i, r in enumerate(after) if i != 3] == [r for i, r in enumerate(before) if i != 3]


async def test_white_on_a_blank_cell_writes_zero(env):
    response = await env.call("POST", "/api/tracker/status", body=status("A2", expected="white", chosen="white"))
    assert response.status_code == 200 and env.google.writes[-1] == {"op": "update", "sheet": simulated_id("owner"), "range": "Daily!E6", "value": 0}


@pytest.mark.parametrize("body", [status(expected="green"), status("A3", expected="white"), status("missing", expected="white")])
async def test_a_stale_unknown_or_missing_cell_answers_409_and_writes_nothing(env, body):
    response = await env.call("POST", "/api/tracker/status", body=body)
    assert response.status_code == 409 and response.json()["code"] == "changed" and env.google.writes == []


# ---- AC06: the open day -------------------------------------------------------------------------------------------------

async def test_no_day_open_stores_the_device_date_and_keeps_it(env):
    response = await env.call("POST", "/api/tracker/day/open", body={"date": "2026-12-02"})
    assert response.json() == {"openDay": "2026-12-02"}
    assert env.google.writes == [{"op": "update", "sheet": simulated_id("owner"), "range": "LifeBuckets!B1", "value": "2026-12-02"}]
    later = await env.call("POST", "/api/tracker/day/open", body={"date": "2026-11-30"})
    assert later.json() == {"openDay": "2026-12-02"} and len(env.google.writes) == 1
    assert (await env.call("GET", "/api/tracker")).json()["openDay"] == "2026-12-02"
    assert (await env.call("GET", "/api/tracker", "owner")).json()["openDay"] == "2026-12-02"


@pytest.mark.parametrize("value,code", [("2026-12-05", "invalid_date"), ("2026-02-30", "invalid_date"),
    ("12/01/2026", "invalid_date"), (20261201, "invalid_request"), ("2026-12-01T00:00", "invalid_request")])
async def test_a_wrong_device_date_opens_nothing(env, value, code):
    response = await env.call("POST", "/api/tracker/day/open", body={"date": value})
    assert response.json()["code"] == code and env.google.writes == []


async def test_an_action_change_needs_the_day_still_open(env):
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-01")
    stale = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="green", day="2026-11-30"))
    assert stale.status_code == 409 and env.google.writes == []
    fresh = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="green", day="2026-12-01"))
    assert fresh.status_code == 200 and env.google.writes[-1]["range"] == "Daily!F3"
    missing = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="red"))
    assert missing.json()["code"] == "invalid_request"


# ---- AC07: Close day ------------------------------------------------------------------------------------------------------

async def test_close_day_blanks_column_f_then_ends_the_day_and_nothing_else(env):
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-01")
    before = copy.deepcopy(tab(env.google, "owner"))
    response = await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})
    assert response.json() == {"openDay": None}
    assert env.google.writes == [{"op": "batchClear", "sheet": simulated_id("owner"), "ranges": ["Daily!F2:F1000"]},
                                 {"op": "clear", "sheet": simulated_id("owner"), "range": "LifeBuckets!B1"}]
    after = tab(env.google, "owner")
    assert all(len(r) < 6 or r[5] is None for r in after[1:]) and after[0] == HEADER_ROW
    strip = lambda rows: [r[:5] + r[6:] for r in rows]
    assert strip(after) == strip(before)
    reopened = await env.call("POST", "/api/tracker/day/open", body={"date": "2026-12-02"})
    assert reopened.json() == {"openDay": "2026-12-02"}
    assert all(r["actionStatusDay"] == "white" for r in (await env.call("GET", "/api/tracker")).json()["rows"])


async def test_a_close_that_fails_partway_leaves_the_day_open(env):
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-01")
    await env.post("/api/tracker/simulated", json={"fail": "close_partway"})
    response = await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})
    assert response.status_code == 502 and response.json()["code"] == "close_incomplete"
    await env.post("/api/tracker/simulated", json={"fail": None})
    assert (await env.call("GET", "/api/tracker")).json()["openDay"] == "2026-12-01"
    assert (await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})).json() == {"openDay": None}


async def test_close_with_no_day_or_another_day(env):
    assert (await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})).json() == {"openDay": None}
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-02")
    response = await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})
    assert response.status_code == 409 and env.google.writes == []


# ---- AC09: sign-in first, the stored tracker only, strict bodies ------------------------------------------------------------

ROUTES = [("GET", "/api/tracker", None), ("POST", "/api/tracker/link", {"link": url("owner")}),
          ("POST", "/api/tracker/status", status()), ("POST", "/api/tracker/day/open", {"date": "2026-12-01"}),
          ("POST", "/api/tracker/day/close", {"openDay": "2026-12-01"})]


@pytest.mark.parametrize("method,path,body", ROUTES)
@pytest.mark.parametrize("token", [None, "", "forged"])
async def test_every_route_answers_401_before_any_google_call(env, method, path, body, token):
    headers = {} if token is None else {"Authorization": "Bearer " + token}
    response = await env.request(method, path, json=body, headers=headers)
    assert response.status_code == 401 and response.json()["code"] == "signed_out"
    assert response.headers["cache-control"] == "no-store" and response.headers["x-content-type-options"] == "nosniff"
    assert env.google.calls == []


@pytest.mark.parametrize("method,path,body", [
    ("POST", "/api/tracker/status", status() | {"sheetId": simulated_id("other")}),
    ("POST", "/api/tracker/status", status() | {"range": "Daily!A1"}),
    ("POST", "/api/tracker/status", status() | {"column": "A"}),
    ("POST", "/api/tracker/status", status() | {"value": 7}),
    ("POST", "/api/tracker/status", status(chosen=2)),
    ("POST", "/api/tracker/status", status(chosen="unknown")),
    ("POST", "/api/tracker/status", status(expected="unknown")),
    ("POST", "/api/tracker/status", status(field="currentFocus")),
    ("POST", "/api/tracker/day/open", {"date": "2026-12-01", "sheet": simulated_id("other")}),
    ("POST", "/api/tracker/day/close", {"openDay": "soon"}),
    ("POST", "/api/tracker/link", {"link": url("fresh"), "uid": "other"}),
    ("GET", "/api/tracker?sheet=" + simulated_id("other"), None),
])
async def test_browser_chosen_sheets_ranges_columns_and_values_are_refused(env, method, path, body):
    response = await env.call(method, path, body=body)
    assert response.status_code == 400 and response.json()["code"] == "invalid_request"
    assert env.google.calls == [] and env.google.writes == []


async def test_bodies_over_4_kb_are_refused(env):
    response = await env.call("POST", "/api/tracker/link", body={"link": "https://docs.google.com/spreadsheets/d/" + "a" * 5000})
    assert response.json()["code"] == "invalid_request" and env.google.calls == []


async def test_a_duplicated_item_id_is_refused(env):
    daily = fixture_daily()
    daily.append(["A1", "Things", "Copy"])
    await set_tabs(env, "owner", Daily=daily, LifeBuckets=[["Open day"]])
    response = await env.call("POST", "/api/tracker/status", body=status())
    assert response.json()["code"] == "invalid_rows" and response.json()["error"].endswith("rows 11.") and env.google.writes == []


class OwnerVerifier(Verifier):
    # The owner's sheet, under a distinctive UID, so an answer that leaked it would show.
    accounts = {**Verifier.accounts, "keeper": ("uid-keeper-5d2a", "owner@example.test", True, "google.com")}


@pytest.mark.parametrize("allowed_owner,expected", [
    ("uid-keeper-5d2a", {"keeper": True, "other": False}),
    (None, {"keeper": True, "other": True}),
])
async def test_assistant_flag_follows_the_owner_rule(allowed_owner, expected):
    # Page 27, fix 4: the tracker answers yes or no from the chat route's own rule, and never names the owner.
    google, store = SimulatedTracker(), MemoryLinkStore()
    await store.link("uid-keeper-5d2a", simulated_id("owner"), "owner@example.test", "2026-12-01T00:00:00Z")
    await store.link("other", simulated_id("other"), "other@example.test", "2026-12-01T00:00:00Z")
    tracker = Tracker(google, store, google.share_with, today=lambda: TODAY)
    app = create_app(OwnerVerifier(), allowed_owner=allowed_owner, tracker=tracker)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        for token, allowed in expected.items():
            headers = {"Authorization": "Bearer " + token}
            response = await client.get("/api/tracker", headers=headers)
            assert response.status_code == 200 and response.json()["assistant"] is allowed
            if token != "keeper":
                assert "uid-keeper-5d2a" not in response.text
            chat = await client.post("/api/chatkit", headers=headers, content=b"{}")
            assert (chat.status_code == 403) is not allowed


async def test_setup_missing_answers_503_first():
    app = create_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/tracker", headers={"Authorization": "Bearer owner"})
    assert response.status_code == 503 and response.json()["code"] == "not_configured"


async def test_rate_limits_come_after_the_email_and_before_google(env):
    for _ in range(30):
        assert (await env.call("GET", "/api/tracker")).status_code == 200
    calls = len(env.google.calls)
    response = await env.call("GET", "/api/tracker")
    assert response.status_code == 429 and response.json()["code"] == "rate_limited" and len(env.google.calls) == calls
    assert (await env.call("GET", "/api/tracker", "other")).status_code == 200
    env.clock.now += 61
    assert (await env.call("GET", "/api/tracker")).status_code == 200


async def test_five_link_attempts_in_ten_minutes(env):
    for _ in range(5):
        await env.call("POST", "/api/tracker/link", "fresh", {"link": url("unshared")})
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("fresh")})).status_code == 429
    env.clock.now += 601
    assert (await env.call("POST", "/api/tracker/link", "fresh", {"link": url("fresh")})).status_code == 200


async def test_simulated_routes_exist_only_with_the_simulated_tracker():
    class Google:
        mode = "google"
    app = create_app(Verifier(), tracker=Tracker(Google(), MemoryLinkStore(), "x@y.iam.gserviceaccount.com"))
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        assert (await client.get("/api/tracker/simulated")).status_code in (404, 405)
        assert (await client.post("/api/tracker/simulated", json={"reset": True})).status_code in (404, 405)


# ---- AC10: two users, two trackers ----------------------------------------------------------------------------------------

async def test_each_user_reaches_only_their_own_tracker(env):
    tab(env.google, "other")[2][8] = "Other's focus"
    owner = (await env.call("GET", "/api/tracker", "owner")).json()
    other = (await env.call("GET", "/api/tracker", "other")).json()
    assert owner["rows"][1]["currentFocus"] == "Read before bed" and other["rows"][1]["currentFocus"] == "Other's focus"
    env.google.calls.clear()
    assert (await env.call("POST", "/api/tracker/link", "other", {"link": url("owner")})).json()["code"] == "link_refused"
    for method, path, body in ROUTES[2:]:
        await env.call(method, path, "other", body)
    owner_sheet = simulated_id("owner")
    assert [c for c in env.google.calls if c["sheet"] == owner_sheet and not c["op"].startswith("drive.")] == []
    assert all(w["sheet"] != owner_sheet for w in env.google.writes)
    assert (await env.store.get("other"))["sheetId"] == simulated_id("other")


# ---- AC11: no token or tracker row reaches a response or a log --------------------------------------------------------------

async def test_canary_token_and_rows_never_reach_responses_or_logs(env, caplog):
    caplog.set_level(logging.DEBUG)
    responses = [await env.call("GET", "/api/tracker"), await env.call("POST", "/api/tracker/status", body=status()),
                 await env.call("POST", "/api/tracker/day/open", body={"date": "2026-12-01"}),
                 await env.call("POST", "/api/tracker/link", "fresh", {"link": url("unshared")}),
                 await env.get("/api/tracker/simulated")]
    for response in responses:
        assert CANARY_TOKEN not in response.text and CANARY_TOKEN not in str(response.headers)
        assert "set-cookie" not in response.headers
    tracker_lines = [r.getMessage() for r in caplog.records if r.name == "lifebuckets.tracker"]
    assert tracker_lines and all(line.startswith("tracker op=") for line in tracker_lines)
    for secret in [CANARY_TOKEN, CANARY_ROW, simulated_id("owner"), "owner@example.test", "Read before bed"]:
        assert secret not in caplog.text


# ---- AC12: named problems, nothing written -----------------------------------------------------------------------------------

async def test_an_unshared_or_transferred_sheet_ends_the_link(env):
    await env.post("/api/tracker/simulated", json={"sheet": simulated_id("owner"), "owner": None})
    response = await env.call("GET", "/api/tracker")
    assert response.status_code == 409 and response.json()["code"] == "link_ended" and await env.store.get("owner") is None
    assert await env.store.sheet_uid(simulated_id("owner")) is None
    await env.post("/api/tracker/simulated", json={"sheet": simulated_id("other"), "owner": "someone@example.test"})
    assert (await env.call("GET", "/api/tracker", "other")).json()["code"] == "link_ended"
    assert (await env.call("GET", "/api/tracker", "other")).json()["code"] == "not_linked"


@pytest.mark.parametrize("change,code", [
    (lambda tabs: tabs.pop("Daily"), "setup_needed"),
    (lambda tabs: tabs.pop("LifeBuckets"), "tab_missing"),
    (lambda tabs: tabs["Daily"][0].__setitem__(8, "Focus"), "layout_changed"),
    (lambda tabs: tabs["Daily"][0].__setitem__(0, "Status"), "layout_changed"),
    (lambda tabs: tabs["LifeBuckets"].__setitem__(0, ["Day"]), "layout_changed"),
    (lambda tabs: tabs["LifeBuckets"][0].append("next week"), "bad_open_day"),
    (lambda tabs: tabs["Daily"].extend([[] for _ in range(989)] + [["Z", "Late"]]), "too_large"),
    (lambda tabs: tabs["Daily"][2].__setitem__(8, "x" * 1001), "too_large"),
    (lambda tabs: tabs["Daily"].append(["Z9", "", "Orphan"]), "invalid_rows"),
])
async def test_each_problem_is_named_and_nothing_is_written(env, change, code):
    change(env.google.files[simulated_id("owner")]["tabs"])
    for method, path, body in [ROUTES[0], ROUTES[2], ROUTES[3], ROUTES[4]]:
        response = await env.call(method, path, body=body)
        assert response.json()["code"] == code and "rows" not in response.json()
    assert env.google.writes == []


async def test_invalid_rows_names_up_to_ten_rows(env):
    env.google.files[simulated_id("owner")]["tabs"]["Daily"] += [["", "Lost"]] * 12
    message = (await env.call("GET", "/api/tracker")).json()["error"]
    assert message == "Some tracker rows cannot be placed: rows 11, 12, 13, 14, 15, 16, 17, 18, 19, 20."


async def test_google_unavailable_keeps_the_link_and_writes_nothing(env):
    await env.post("/api/tracker/simulated", json={"fail": "unavailable"})
    for method, path, body in ROUTES:
        response = await env.call(method, path, body=body)
        assert response.status_code == 502 and response.json()["code"] == "google_unavailable"
    assert await env.store.get("owner") is not None and env.google.writes == []


async def test_a_view_only_tracker_answers_not_editor(env):
    env.google.files[simulated_id("owner")]["editor"] = False
    response = await env.call("POST", "/api/tracker/status", body=status())
    assert response.status_code == 422 and response.json()["code"] == "not_editor" and env.google.writes == []


async def test_store_unavailable_answers_503(env):
    async def broken(uid):
        from server.tracker import StoreUnavailable
        raise StoreUnavailable()
    env.store.get = broken
    response = await env.call("GET", "/api/tracker")
    assert response.status_code == 503 and response.json()["code"] == "store_unavailable" and env.google.calls == []


# ---- The real Google client, without the network --------------------------------------------------------------------------------

class Session:
    def __init__(self, answers):
        self.answers, self.requests = answers, []

    def request(self, method, url, **kwargs):
        self.requests.append((method, url, kwargs))
        status, body = self.answers.pop(0)

        class Response:
            status_code = status

            def json(self):
                if body is None:
                    raise ValueError()
                return body
        return Response()


async def test_google_client_reads_unformatted_and_writes_raw():
    google = GoogleSheets()
    google._session = Session([(200, {"valueRanges": [{"values": [["Item ID"]]}, {}]}),
                               (200, {"updatedRange": "Daily!E3", "updatedCells": 1}), (200, {})])
    assert await google.read_ranges("sheet_id_with_20_chars", ["Daily!A1:M1000", "LifeBuckets!A1:B1"]) == [[["Item ID"]], []]
    await google.write_cell("sheet_id_with_20_chars", "Daily!E3", 2)
    await google.clear_ranges("sheet_id_with_20_chars", ["Daily!F2:F1000"])
    (_, read_url, read), (method, write_url, write), (_, clear_url, clear) = google._session.requests
    assert read_url.endswith("/values:batchGet") and ("valueRenderOption", "UNFORMATTED_VALUE") in read["params"]
    assert method == "PUT" and write_url.endswith("/values/Daily%21E3") and write["params"] == {"valueInputOption": "RAW"}
    assert write["json"]["values"] == [[2]] and write["timeout"] == 10 and clear["json"] == {"ranges": ["Daily!F2:F1000"]}


@pytest.mark.parametrize("answer", [(429, {}), (500, {}), (401, {}), (200, None)])
async def test_google_client_maps_failures_without_their_bodies(answer):
    google = GoogleSheets()
    google._session = Session([answer])
    with pytest.raises(GoogleError) as raised:
        await google.file_meta("sheet_id_with_20_chars")
    assert "SECRET" not in str(raised.value)


async def test_google_client_times_out_after_ten_seconds():
    class Slow:
        def request(self, *args, **kwargs):
            import time
            time.sleep(0.3)
    google = GoogleSheets(timeout=0.05)
    google._session = Slow()
    with pytest.raises(GoogleError) as raised:
        await google.tab_titles("sheet_id_with_20_chars")
    assert raised.value.status is None


def test_simulated_report_never_carries_the_token():
    google = SimulatedTracker()
    assert CANARY_TOKEN not in json.dumps(google.report())


async def test_a_simulated_reset_also_restarts_the_limits(env):
    for _ in range(30):
        await env.call("GET", "/api/tracker")
    assert (await env.call("GET", "/api/tracker")).status_code == 429
    assert (await env.post("/api/tracker/simulated", json={"reset": True})).status_code == 200
    assert (await env.call("GET", "/api/tracker")).status_code != 429


# ---- 10's review fixes -----------------------------------------------------------------------------------------------

class SheetSession:
    """Drive and Sheets for one owned sheet, as seen by GoogleSheets; a write takes `delay` seconds in its thread."""
    def __init__(self, delay=0.0):
        self.delay, self.events = delay, []

    def request(self, method, url, timeout=None, params=None, json=None):
        import time
        if "/drive/v3/files/" in url:
            body = {"mimeType": "application/vnd.google-apps.spreadsheet", "owners": [{"emailAddress": "owner@example.test"}]}
        elif url.endswith("/values:batchGet"):
            self.events.append("read")
            body = {"valueRanges": [{"values": fixture_daily()}, {"values": [["Open day"]]}]}
        else:
            delay = self.delay
            self.events.append("write-start")
            time.sleep(delay)
            self.events.append("write-end")
            body = {"updatedRange": json["range"], "updatedCells": 1}

        class Response:
            status_code = 200

            def json(self):
                return body
        return Response()


async def test_m1_a_timed_out_write_keeps_the_sheet_locked_until_its_thread_ends():
    import asyncio
    google, store, sheet = GoogleSheets(timeout=0.05), MemoryLinkStore(), simulated_id("owner")
    google._session = session = SheetSession(delay=0.3)
    await store.link("owner", sheet, "owner@example.test", "2026-12-01T00:00:00Z")
    tracker = Tracker(google, store, "lifebuckets-chat@demo.iam.gserviceaccount.com")
    with pytest.raises(TrackerError) as raised:
        await tracker.set_color("owner", "owner@example.test", "A1", "status", "blue", "red")
    status, body = raised.value.body(tracker.share_with)
    assert status == 502 and body["code"] == "unconfirmed" and "may not have been saved" in body["error"]
    assert tracker.lock(sheet).locked() and session.events == ["read", "write-start"]
    session.delay = 0
    await asyncio.wait_for(tracker.set_color("owner", "owner@example.test", "A1", "status", "blue", "green"), 2)
    # The second request read the sheet only after the first write's thread had ended.
    assert session.events == ["read", "write-start", "write-end", "read", "write-start", "write-end"]
    assert not tracker.lock(sheet).locked() and not google.inflight


async def test_m1_a_timed_out_close_day_is_unconfirmed(env):
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-01")

    async def late(sheet_id, cell):
        raise GoogleError(None, timed_out=True)
    env.google.clear_cell = late
    response = await env.call("POST", "/api/tracker/day/close", body={"openDay": "2026-12-01"})
    assert response.status_code == 502 and response.json()["code"] == "unconfirmed"


@pytest.mark.parametrize("error,code", [(GoogleError(None, timed_out=True), "unconfirmed"), (GoogleError(403), "not_editor"),
    (GoogleError(403, "userRateLimitExceeded"), "google_unavailable"), (GoogleError(500), "google_unavailable"),
    (GoogleError(None), "google_unavailable")])
def test_write_failures(error, code):
    from server.tracker import write_failure
    assert write_failure(error) == code


@pytest.mark.parametrize("reason,code,kept", [("userRateLimitExceeded", "google_unavailable", True),
    ("rateLimitExceeded", "google_unavailable", True), ("insufficientFilePermissions", "link_ended", False), (None, "link_ended", False)])
async def test_l1_a_throttled_permission_check_keeps_the_link(env, reason, code, kept):
    env.google.files[simulated_id("owner")]["ownerVisible"] = False

    async def refused(sheet_id):
        raise GoogleError(403, reason)
    env.google.owner_permissions = refused
    response = await env.call("GET", "/api/tracker")
    assert response.json()["code"] == code and (await env.store.get("owner") is not None) == kept


async def test_l1_a_throttled_permission_check_at_link_is_not_a_refusal(env):
    async def throttled(sheet_id):
        raise GoogleError(403, "userRateLimitExceeded")
    env.google.owner_permissions = throttled
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("hidden-visible")})
    assert response.status_code == 502 and response.json()["code"] == "google_unavailable"


@pytest.mark.parametrize("body,reason", [
    ({"error": {"code": 403, "message": "SECRET detail", "errors": [{"reason": "userRateLimitExceeded", "message": "SECRET"}]}}, "userRateLimitExceeded"),
    ({"error": {"code": 429, "status": "RESOURCE_EXHAUSTED", "message": "SECRET", "details": [{"reason": "RATE_LIMIT_EXCEEDED"}]}}, "RATE_LIMIT_EXCEEDED"),
    ({"error": {"code": 403, "status": "PERMISSION_DENIED", "message": "SECRET"}}, "PERMISSION_DENIED"), ({}, None)])
async def test_l1_google_errors_keep_only_their_reason(body, reason):
    google = GoogleSheets()
    google._session = Session([(body.get("error", {}).get("code", 403), body)])
    with pytest.raises(GoogleError) as raised:
        await google.owner_permissions("sheet_id_with_20_chars")
    assert raised.value.reason == reason
    assert "SECRET" not in repr(raised.value.args) + str(vars(raised.value))


async def test_n1_each_log_line_carries_its_own_google_status(caplog):
    import asyncio

    class Slow(SimulatedTracker):
        async def read_ranges(self, sheet_id, ranges):
            found = await super().read_ranges(sheet_id, ranges)
            await asyncio.sleep(0.05)
            return found
    google, store = Slow(), MemoryLinkStore()
    for name in ("owner", "other"):
        await store.link(name, simulated_id(name), f"{name}@example.test", "2026-12-01T00:00:00Z")
    google.files[simulated_id("other")]["owner"] = None
    app = create_app(Verifier(), tracker=Tracker(google, store, google.share_with))
    caplog.set_level(logging.INFO, logger="lifebuckets.tracker")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def later():
            await asyncio.sleep(0.01)
            return await client.get("/api/tracker", headers={"Authorization": "Bearer other"})
        owner, other = await asyncio.gather(client.get("/api/tracker", headers={"Authorization": "Bearer owner"}), later())
    assert owner.status_code == 200 and other.json()["code"] == "link_ended"
    lines = [r.getMessage() for r in caplog.records if r.name == "lifebuckets.tracker"]
    assert lines == ["tracker op=read code=link_ended google=404", "tracker op=read code=ok google=200"]


def test_l3_lifebuckets_lines_reach_stderr_while_the_root_logger_stays_at_warning():
    import os
    import subprocess
    import sys
    from pathlib import Path
    root = Path(__file__).resolve().parents[2]
    env = {k: v for k, v in os.environ.items()
           if not k.startswith(("CHATKIT_", "LIFEBUCKETS_")) and "EMULATOR" not in k and k != "K_SERVICE"}
    code = ("import logging, server.app\n"
            "assert logging.getLogger().getEffectiveLevel() == logging.WARNING\n"
            "logging.getLogger('lifebuckets.tracker').info('tracker op=read code=ok google=200')\n"
            "logging.getLogger('lifebuckets.chat').info('chat request=probe duration_ms=1')\n"
            "logging.getLogger('elsewhere').info('not ours')\n")
    result = subprocess.run([sys.executable, "-c", code], cwd=root, env=env, capture_output=True, text=True, timeout=120)
    assert result.returncode == 0, result.stderr[-500:]
    assert "tracker op=read code=ok google=200\n" in result.stderr and "chat request=probe duration_ms=1\n" in result.stderr
    assert "not ours" not in result.stderr
