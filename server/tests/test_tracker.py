"""Tracker routes and module against the simulated Google and an in-memory link store. No live Google call."""
import copy
import json
import logging
from datetime import date, timedelta

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.tracker import (CANARY_ROW, CANARY_TOKEN, CYCLE_LABELS, HEADER_ROW, GoogleError, GoogleSheets,
    MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, cell_at, cell_value, color, fixture_daily,
    fixture_lifebuckets, open_day, parse_lifebuckets, simulated_id, TrackerError)

TODAY = date(2026, 12, 1)
NOW = "2026-12-01T21:40:00Z"
SKIPPED = {"energy": None, "mood": None, "stress": None, "motivation": None, "note": None}
HISTORY_HEADER = ["Day", "Closed at", *HEADER_ROW, "Energy", "Mood", "Stress", "Motivation", "Note"]
BLOCK = "LifeBuckets!A1:B13"


def shown(day=None, phase="new-day", revision=0):
    """The state a device showed, sent with every move."""
    return {"openDay": day, "phase": phase, "revision": revision}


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
    moment = {"today": TODAY, "now": NOW}   # the server's UTC date and time, which a test may move
    tracker = Tracker(google, store, google.share_with, today=lambda: moment["today"], now=lambda: moment["now"])
    app = create_app(Verifier(), tracker=tracker, limiter=RateLimiter(clock))
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        client.google, client.store, client.clock, client.tracker, client.moment = google, store, clock, tracker, moment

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


async def test_dc19_link_adds_the_lifebuckets_tab_with_ten_labels_only_when_missing(env):
    response = await env.call("POST", "/api/tracker/link", "fresh", {"link": url("notab")})
    assert response.status_code == 200
    assert env.google.writes == [{"op": "addSheet", "sheet": simulated_id("notab"), "title": "LifeBuckets",
                                  "values": fixture_lifebuckets()}]
    assert [row[0] for row in tab(env.google, "notab", "LifeBuckets")] == list(CYCLE_LABELS)
    assert tab(env.google, "notab", "LifeBuckets")[2] == ["Revision", 0]
    read = await env.call("GET", "/api/tracker", "fresh")
    assert read.status_code == 200 and read.json()["cycle"]["phase"] == "new-day" and read.json()["cycle"]["revision"] == 0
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
    assert set(body) == {"openDay", "cycle", "reflections", "outcomes", "rows", "readAt", "assistant"} and body["openDay"] is None
    assert body["reflections"] == {}
    assert body["cycle"] == {"phase": "new-day", "revision": 0, "changedAt": None, "openedAt": None,
                             "lastClosedDay": None, "closedAt": None, "checkIn": None}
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


# ---- S009: the daily cycle (UI model pages 02 to 04 and the Python DC scenarios of page 08) -----------------------------

def lifebuckets(day=None, phase=None, revision=0, opened=None, last_closed=None, closed_at=None,
                energy=None, mood=None, stress=None, motivation=None, note=None, reflections=()):
    """A LifeBuckets tab in v2.1's layout: thirteen labelled rows, then (Item ID, text) reflection rows from row 14.
    None leaves a value blank."""
    values = [day, phase, revision, None, opened, last_closed, closed_at, energy, mood, stress, motivation, note, None]
    block = [[label] if value is None else [label, value] for label, value in zip(CYCLE_LABELS, values)]
    return block + [list(row) for row in reflections]


def s009_lifebuckets(day=None, phase=None, revision=0, energy=None, moods=None, note=None):
    """A dev tracker's tab in Sprint 009's ten-row layout: Energy, Moods and Note in rows 8 to 10."""
    values = [day, phase, revision, None, None, None, None, energy, moods, note]
    labels = [*CYCLE_LABELS[:7], "Energy", "Moods", "Note"]
    return [[label] if value is None else [label, value] for label, value in zip(labels, values)]


def put_cycle(env, name="owner", **cells):
    env.google.files[simulated_id(name)]["tabs"]["LifeBuckets"] = lifebuckets(**cells)


def b(env, row, name="owner"):
    """LifeBuckets B<row> as stored."""
    return cell_at(tab(env.google, name, "LifeBuckets"), row - 1, 1)


def day_cells(env, name="owner"):
    return [cell_at([r], 0, 5) for r in tab(env.google, name)[1:]]


def set_day(env, colors, name="owner"):
    """Day cells (column F) by Item ID, as numbers; None blanks one. Like a color set on another device, it leaves
    the revision alone."""
    for row in tab(env.google, name)[1:]:
        if row and row[0] in colors:
            row[5] = colors[row[0]]


def pad(row, width=20):
    return list(row) + [None] * (width - len(row))


async def move(env, event, state, token="owner", **extra):
    return await env.call("POST", "/api/tracker/cycle", token, {"event": event, "shown": state, **extra})


async def walk(env, day, state, *steps):
    """Sends moves in order, each from the state the last one answered. Returns the last shown state."""
    for event, extra in steps:
        response = await move(env, event, state, **extra)
        assert response.status_code == 200, response.json()
        cycle = response.json()["cycle"]
        state = shown(response.json()["openDay"], cycle["phase"], cycle["revision"])
    return state


async def test_dc01_a_whole_day_writes_only_the_block_until_close_day(env):
    set_day(env, {"A3": None})
    state = await walk(env, "2026-12-01", shown(), ("open", {"date": "2026-12-01"}))
    assert state == shown("2026-12-01", "feel", 1)
    assert b(env, 5) == NOW and [r[0] for r in tab(env.google, "owner", "LifeBuckets")] == list(CYCLE_LABELS)
    state = await walk(env, "2026-12-01", state, ("next", {"checkIn": SKIPPED}))
    mark = await env.call("POST", "/api/tracker/status", body=status("A2", "actionStatusDay", "white", "yellow", "2026-12-01"))
    assert mark.status_code == 200
    state = await walk(env, "2026-12-01", state, ("next", {}))
    done = await env.call("POST", "/api/tracker/status", body=status("A2", "actionStatusDay", "yellow", "blue", "2026-12-01"))
    assert done.status_code == 200
    state = await walk(env, "2026-12-01", state, ("next", {}))
    assert state == shown("2026-12-01", "close", 4)
    moves = [w for w in env.google.writes if w["range"] != "Daily!F6"]
    assert len(moves) == 4 and all(w["op"] == "update" and w["range"] == BLOCK for w in moves)
    assert [w["values"][2][1] for w in moves] == [1, 2, 3, 4]
    closed = await move(env, "close", state)
    assert closed.status_code == 200 and closed.json()["openDay"] is None and closed.json()["writtenAt"] == NOW
    assert closed.json()["cycle"] | {"checkIn": None} == {"phase": "new-day", "revision": 5, "changedAt": NOW,
        "openedAt": None, "lastClosedDay": "2026-12-01", "closedAt": NOW, "checkIn": None}
    assert env.google.writes[-1] == {"op": "batchUpdate", "sheet": simulated_id("owner"),
                                     "requests": ["addSheet", "updateCells", "updateCells", "updateCells", "updateCells"]}
    assert all(cell is None for cell in day_cells(env)) and b(env, 1) is None and b(env, 2) is None
    history = tab(env.google, "owner", "History")
    assert history[0] == HISTORY_HEADER
    assert [r[2] for r in history[1:]] == ["A", "A1", "A1a", "A1b", "A2", "A3", "B", "B1", "Check-in"]
    assert history[5][7] == 2 and all(r[0] == "2026-12-01" and r[1] == NOW for r in history[1:])


async def test_dc02_loading_with_no_day_open_writes_nothing(env):
    for token in ("owner", "owner", "twin"):
        response = await env.call("GET", "/api/tracker", token)
        if token == "owner":
            assert response.json()["openDay"] is None and response.json()["cycle"]["phase"] == "new-day"
    assert env.google.writes == []


async def test_dc04_an_older_open_day_closes_before_today_opens_and_no_gap_is_filled(env):
    env.moment["today"] = date(2026, 12, 8)
    set_day(env, {"A3": None})
    put_cycle(env, day="2026-12-05", phase="plan", revision=3, last_closed="2026-12-04")
    stale = await move(env, "open", shown(), date="2026-12-08")
    assert stale.status_code == 409 and stale.json()["code"] == "changed"
    wrong = await move(env, "open", shown("2026-12-05", "plan", 3), date="2026-12-08")
    assert wrong.status_code == 400 and wrong.json()["code"] == "invalid_request" and env.google.writes == []
    assert (await env.call("GET", "/api/tracker")).json()["cycle"]["phase"] == "plan" and env.google.writes == []
    state = await walk(env, "2026-12-05", shown("2026-12-05", "plan", 3), ("review", {}), ("close", {}))
    await walk(env, "2026-12-08", state, ("open", {"date": "2026-12-08"}))
    assert {r[0] for r in tab(env.google, "owner", "History")[1:]} == {"2026-12-05"}
    assert b(env, 1) == "2026-12-08" and b(env, 6) == "2026-12-05"


async def test_dc05_a_closed_day_is_final_and_tomorrow_opens_early_at_its_stored_phase(env):
    env.moment["today"] = date(2026, 12, 8)
    set_day(env, {"A3": None})
    put_cycle(env, day="2026-12-08", phase="close", revision=7, last_closed="2026-12-07")
    after = await walk(env, "2026-12-08", shown("2026-12-08", "close", 7), ("close", {}))
    for again in ("2026-12-08", "2026-12-07", "2026-11-20"):
        refused = await move(env, "open", after, date=again)
        assert refused.status_code == 409 and refused.json()["code"] == "already_closed"
    assert len(env.google.writes) == 1
    ahead = await walk(env, "2026-12-09", after, ("open", {"date": "2026-12-09"}), ("next", {"checkIn": SKIPPED}))
    assert ahead == shown("2026-12-09", "plan", 10)
    env.moment["today"] = date(2026, 12, 9)
    read = (await env.call("GET", "/api/tracker")).json()
    assert read["openDay"] == "2026-12-09" and read["cycle"]["phase"] == "plan"


@pytest.mark.parametrize("offset,opens", [(-2, False), (-1, True), (0, True), (1, True), (2, True), (3, False)])
async def test_dc05_open_takes_one_day_before_to_two_days_after_the_server_date(env, offset, opens):
    response = await move(env, "open", shown(), date=(TODAY + timedelta(days=offset)).isoformat())
    if opens:
        assert response.status_code == 200 and response.json()["cycle"]["phase"] == "feel"
    else:
        assert response.status_code == 400 and response.json()["code"] == "invalid_date" and env.google.writes == []


@pytest.mark.parametrize("value,code", [("2026-02-30", "invalid_date"), ("12/01/2026", "invalid_date"),
    (20261201, "invalid_request"), ("2026-12-01T00:00", "invalid_request")])
async def test_a_wrong_device_date_opens_nothing(env, value, code):
    response = await move(env, "open", shown(), date=value)
    assert response.json()["code"] == code and env.google.writes == []


@pytest.mark.parametrize("state", [shown("2026-12-01", "plan", 4), shown("2026-12-01", "do", 4),
    shown("2026-11-30", "do", 5), shown()])
async def test_dc07_a_device_showing_an_older_day_phase_or_revision_is_refused(env, state):
    put_cycle(env, day="2026-12-01", phase="do", revision=5)
    response = await move(env, "next", state)
    assert response.status_code == 409 and response.json()["code"] == "changed" and env.google.writes == []


async def test_dc08_a_repeated_move_is_refused_and_a_timeout_is_unconfirmed(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    first = await move(env, "next", shown("2026-12-01", "plan", 2))
    second = await move(env, "next", shown("2026-12-01", "plan", 2))
    assert first.status_code == 200 and second.status_code == 409 and len(env.google.writes) == 1
    await env.post("/api/tracker/simulated", json={"fail": "write_late"})
    late = await move(env, "next", shown("2026-12-01", "do", 3))
    assert late.status_code == 502 and late.json()["code"] == "unconfirmed"
    await env.post("/api/tracker/simulated", json={"fail": None})
    assert (await env.call("GET", "/api/tracker")).json()["cycle"]["phase"] == "close"
    retry = await move(env, "next", shown("2026-12-01", "do", 3))
    assert retry.status_code == 409 and len(env.google.writes) == 2


async def test_dc09_back_moves_only_the_phase_and_keeps_every_mark_and_the_check_in(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=6, energy=4, reflections=[("A1", "Kept going")])
    set_day(env, {"A1": 2, "B1": 2, "A3": None})
    before = copy.deepcopy(tab(env.google, "owner"))
    response = await move(env, "back", shown("2026-12-01", "do", 6), to="plan")
    assert response.json()["cycle"]["phase"] == "plan" and response.json()["cycle"]["checkIn"]["energy"] == 4
    assert [(w["op"], w["range"]) for w in env.google.writes] == [("update", BLOCK)]
    assert tab(env.google, "owner") == before and tab(env.google, "owner", "LifeBuckets")[13] == ["A1", "Kept going"]
    rows = {r["itemId"]: r for r in (await env.call("GET", "/api/tracker")).json()["rows"]}
    assert rows["A1"]["actionStatusDay"] == rows["B1"]["actionStatusDay"] == "blue"


async def test_dc10_back_reaches_any_earlier_phase_and_every_other_move_answers_400(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=9)
    state = shown("2026-12-01", "close", 9)
    for event, extra in [("back", {"to": "new-day"}), ("back", {"to": "close"}), ("next", {}),
                         ("open", {"date": "2026-12-01"}), ("cancel", {}), ("review", {}), ("next", {"checkIn": SKIPPED})]:
        response = await move(env, event, state, **extra)
        assert response.status_code == 400 and response.json()["code"] == "invalid_request", (event, extra)
    assert env.google.writes == []
    assert await walk(env, "2026-12-01", state, ("back", {"to": "feel"})) == shown("2026-12-01", "feel", 10)
    assert len(env.google.writes) == 1
    for event, extra, phase in [("close", {}, "do"), ("back", {"to": "feel"}, "feel"), ("next", {}, "feel"),
                                ("next", {"checkIn": SKIPPED}, "plan"), ("cancel", {}, "plan")]:
        put_cycle(env, day="2026-12-01", phase=phase, revision=1)
        response = await move(env, event, shown("2026-12-01", phase, 1), **extra)
        assert response.status_code == 400 and response.json()["code"] == "invalid_request", (event, phase)
    assert len(env.google.writes) == 1


async def test_dc11_cancel_undoes_the_opening_only_while_no_day_cell_is_colored_and_no_reflection_is_kept(env):
    put_cycle(env, day="2026-12-01", phase="feel", revision=1, opened=NOW, energy=2, mood=7, stress=1, motivation=9,
              note="Up early", reflections=[("A1", "")])
    set_day(env, {"A1": 0, "A3": None, "B1": None})
    response = await move(env, "cancel", shown("2026-12-01", "feel", 1))
    assert response.status_code == 200 and response.json()["openDay"] is None
    assert response.json()["cycle"]["phase"] == "new-day" and response.json()["cycle"]["revision"] == 2
    assert [b(env, row) for row in (1, 2, 5, 8, 9, 10, 11, 12)] == [None] * 8 and b(env, 3) == 2
    put_cycle(env, day="2026-12-01", phase="feel", revision=1)
    set_day(env, {"A2": -1})
    refused = await move(env, "cancel", shown("2026-12-01", "feel", 1))
    assert refused.status_code == 409 and refused.json()["code"] == "day_has_marks"
    assert refused.json()["error"] == "This day already has marks or reflections. Close it instead."
    set_day(env, {"A2": None})
    put_cycle(env, day="2026-12-01", phase="feel", revision=1, reflections=[("A1", "Wrote a page")])
    kept = await move(env, "cancel", shown("2026-12-01", "feel", 1))
    assert kept.status_code == 409 and kept.json()["code"] == "day_has_marks" and len(env.google.writes) == 1


async def test_dc14_an_old_tab_reads_as_new_day_and_the_first_open_ends_its_day_silently(env):
    env.moment["today"] = date(2026, 12, 9)
    env.google.files[simulated_id("owner")]["tabs"]["LifeBuckets"] = [["Open day", "2026-12-01"]]
    set_day(env, {"A1": -1, "A1a": -2, "A2": 1, "B1": 2})
    before = copy.deepcopy(tab(env.google, "owner"))
    read = (await env.call("GET", "/api/tracker")).json()
    assert read["openDay"] is None and read["cycle"]["phase"] == "new-day" and read["cycle"]["revision"] == 0
    assert env.google.writes == []
    opened = await move(env, "open", shown(), date="2026-12-09")
    assert opened.status_code == 200 and opened.json()["cycle"]["phase"] == "feel"
    assert [w["op"] for w in env.google.writes] == ["batchUpdate"]
    history = tab(env.google, "owner", "History")
    assert history[0] == HISTORY_HEADER and "Check-in" not in [r[2] for r in history]
    assert [(r[2], r[7]) for r in history[1:]] == [("A", None), ("A1", -1), ("A1a", -2), ("A1b", None), ("A2", 1),
                                                  ("A3", -2), ("B", None), ("B1", 2)]
    assert all(r[0] == "2026-12-01" for r in history[1:])
    assert all(cell is None for cell in day_cells(env))
    strip = lambda rows: [r[:5] + r[6:] for r in rows]
    assert strip(tab(env.google, "owner")) == strip(before)
    assert tab(env.google, "owner", "LifeBuckets") == [["Open day", "2026-12-09"], ["Phase", "feel"], ["Revision", 1],
        ["Changed at", NOW], ["Opened at", NOW], ["Last closed day", "2026-12-01"], ["Closed at", NOW],
        ["Energy"], ["Mood"], ["Stress"], ["Motivation"], ["Note"], ["Reflections"]]
    # The upgraded tab is never ended this way again: an open day there is only closed through Close.
    again = await move(env, "open", shown("2026-12-09", "feel", 1), date="2026-12-09")
    assert again.status_code == 400 and len(env.google.writes) == 1


async def test_dc14_an_old_day_with_the_date_being_opened_still_goes_to_history(env):
    env.moment["today"] = date(2026, 12, 9)
    env.google.files[simulated_id("owner")]["tabs"]["LifeBuckets"] = [["Open day", "2026-12-09"]]
    opened = await move(env, "open", shown(), date="2026-12-09")
    assert opened.status_code == 200 and opened.json()["openDay"] == "2026-12-09"
    assert opened.json()["cycle"]["lastClosedDay"] is None and b(env, 6) is None
    assert {r[0] for r in tab(env.google, "owner", "History")[1:]} == {"2026-12-09"}
    assert all(cell is None for cell in day_cells(env))


async def test_dc14_an_old_tab_with_no_day_open_writes_only_the_block(env):
    env.google.files[simulated_id("owner")]["tabs"]["LifeBuckets"] = [["Open day"]]
    opened = await move(env, "open", shown(), date="2026-12-01")
    assert opened.status_code == 200 and [(w["op"], w["range"]) for w in env.google.writes] == [("update", BLOCK)]
    assert "History" not in env.google.files[simulated_id("owner")]["tabs"] and day_cells(env)[1] == 1


@pytest.mark.parametrize("cells,phase", [({"day": "2026-12-01", "phase": " PLAN "}, "plan"),
    ({"day": "2026-12-01", "phase": None}, "plan"), ({"day": None, "phase": "later"}, "new-day"),
    ({"day": "2026-12-01", "phase": "Close", "revision": 4.0}, "close"), ({"day": "2026-12-01", "phase": "do", "revision": " 7 "}, "do")])
async def test_dc15_the_phase_reads_trimmed_and_without_case(env, cells, phase):
    put_cycle(env, **cells)
    response = await env.call("GET", "/api/tracker")
    assert response.status_code == 200 and response.json()["cycle"]["phase"] == phase and env.google.writes == []


@pytest.mark.parametrize("change,code", [
    (lambda t: t.__setitem__(1, ["Phase", "later"]), "bad_cycle"),
    (lambda t: t.__setitem__(2, ["Revision", "x"]), "bad_cycle"),
    (lambda t: t.__setitem__(2, ["Revision", -1]), "bad_cycle"),
    (lambda t: t.__setitem__(2, ["Revision", 2.5]), "bad_cycle"),
    (lambda t: t.__setitem__(2, ["Revision", True]), "bad_cycle"),
    (lambda t: t.__setitem__(3, ["Changed"]), "layout_changed"),
    (lambda t: t.__setitem__(8, []), "layout_changed"),
    (lambda t: t.__setitem__(0, ["Open day", "soon"]), "bad_open_day"),
])
async def test_dc15_an_unreadable_phase_revision_or_label_is_named_and_nothing_is_written(env, change, code):
    put_cycle(env, day="2026-12-01", phase="plan", revision=3)
    change(tab(env.google, "owner", "LifeBuckets"))
    for response in [await env.call("GET", "/api/tracker"), await move(env, "next", shown("2026-12-01", "plan", 3)),
                     await env.call("POST", "/api/tracker/status", body=status())]:
        assert response.status_code == 422 and response.json()["code"] == code
    assert env.google.writes == []


async def test_dc15_shown_only_cells_read_as_unknown_and_are_written_back_as_read(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=3, opened="yesterday", last_closed="soon", energy=11,
              mood=4.5, stress="calm", motivation=-1, note="x" * 300)
    tab(env.google, "owner", "LifeBuckets")[3] = ["Changed at", "noon"]
    read = (await env.call("GET", "/api/tracker")).json()["cycle"]
    assert read == {"phase": "plan", "revision": 3, "changedAt": None, "openedAt": None, "lastClosedDay": None,
                    "closedAt": None, "checkIn": SKIPPED | {"note": "x" * 300}}
    assert (await move(env, "next", shown("2026-12-01", "plan", 3))).status_code == 200
    assert [b(env, row) for row in (5, 6, 8, 9, 10, 11, 12)] == ["yesterday", "soon", 11, 4.5, "calm", -1, "x" * 300]


async def test_dc15_a_tab_without_check_in_labels_still_reads(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=2)
    del tab(env.google, "owner", "LifeBuckets")[7:]
    read = (await env.call("GET", "/api/tracker")).json()
    assert read["cycle"]["phase"] == "do" and read["cycle"]["checkIn"] == SKIPPED
    assert (await move(env, "next", shown("2026-12-01", "do", 2))).status_code == 200
    assert [r[0] for r in tab(env.google, "owner", "LifeBuckets")] == list(CYCLE_LABELS)


async def test_dc16_a_rejected_close_changes_nothing_and_the_day_stays_open(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4, energy=3)
    set_day(env, {"A3": None})
    before = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    await env.post("/api/tracker/simulated", json={"fail": "batch_rejected"})
    response = await move(env, "close", shown("2026-12-01", "close", 4))
    assert response.status_code == 502 and response.json()["code"] == "close_incomplete"
    assert response.json()["error"] == "Close day did not finish. Nothing changed, and the day is still open. Try again."
    assert env.google.files[simulated_id("owner")]["tabs"] == before and env.google.writes == []


async def test_dc16_history_rows_under_other_headings_refuse_close_day(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})
    env.google.files[simulated_id("owner")]["tabs"]["History"] = [["Date", "Item"], ["2026-11-30", "A1"]]
    before = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    response = await move(env, "close", shown("2026-12-01", "close", 4))
    assert response.status_code == 422 and response.json()["code"] == "history_layout"
    assert env.google.files[simulated_id("owner")]["tabs"] == before and env.google.writes == []


async def test_dc16_an_unconfirmed_close_never_appends_the_day_twice(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})
    await env.post("/api/tracker/simulated", json={"fail": "batch_late"})
    late = await move(env, "close", shown("2026-12-01", "close", 4))
    assert late.status_code == 502 and late.json()["code"] == "unconfirmed"
    await env.post("/api/tracker/simulated", json={"fail": None})
    assert (await env.call("GET", "/api/tracker")).json()["cycle"]["lastClosedDay"] == "2026-12-01"
    retry = await move(env, "close", shown("2026-12-01", "close", 4))
    assert retry.status_code == 409 and retry.json()["code"] == "changed"
    assert [r[2] for r in tab(env.google, "owner", "History")[1:]].count("Check-in") == 1


async def test_dc17_a_mark_for_a_day_closed_elsewhere_is_refused(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=4)
    set_day(env, {"A3": None})
    await walk(env, "2026-12-01", shown("2026-12-01", "do", 4), ("next", {}), ("close", {}))
    writes = len(env.google.writes)
    late = await env.call("POST", "/api/tracker/status", body=status("A2", "actionStatusDay", "white", "blue", "2026-12-01"))
    assert late.status_code == 409 and late.json()["code"] == "changed" and len(env.google.writes) == writes


@pytest.mark.parametrize("path,body", [("/api/tracker/day/open", {"date": "2026-12-01"}),
                                       ("/api/tracker/day/close", {"openDay": "2026-12-01"})])
async def test_dc18_the_old_day_routes_ask_for_a_reload_and_touch_nothing(env, path, body):
    response = await env.call("POST", path, body=body)
    assert response.status_code == 410 and response.json()["code"] == "reload_needed"
    assert response.json()["error"] == "LifeBuckets was updated. Reload to continue."
    assert env.google.calls == [] and env.google.writes == []


async def test_dc20_feel_next_stores_the_four_sliders_and_the_note_as_text_in_the_same_write(env, caplog):
    caplog.set_level(logging.DEBUG)
    put_cycle(env, day="2026-12-01", phase="feel", revision=1)
    answers = SKIPPED | {"energy": 4, "mood": 6, "note": "Slept badly"}
    state = await walk(env, "2026-12-01", shown("2026-12-01", "feel", 1), ("next", {"checkIn": answers}))
    assert len(env.google.writes) == 1 and env.google.writes[0]["values"][1] == ["Phase", "plan"]
    assert [b(env, row) for row in (8, 9, 10, 11, 12)] == [4, 6, None, None, "Slept badly"]
    state = await walk(env, "2026-12-01", state, ("back", {"to": "feel"}))
    for _ in ("first device", "second device"):
        check_in = (await env.call("GET", "/api/tracker")).json()["cycle"]["checkIn"]
        assert check_in == answers
    state = await walk(env, "2026-12-01", state, ("next", {"checkIn": answers | {"energy": None}}))
    assert b(env, 8) is None and b(env, 9) == 6
    state = await walk(env, "2026-12-01", state, ("back", {"to": "feel"}), ("next", {"checkIn": SKIPPED | {"note": "Words only"}}))
    assert [b(env, row) for row in (8, 9, 10, 11, 12)] == [None, None, None, None, "Words only"]
    formula = "=HYPERLINK(\"https://example.test\")"
    await walk(env, "2026-12-01", state, ("back", {"to": "feel"}), ("next", {"checkIn": SKIPPED | {"stress": 0, "note": formula}}))
    assert [b(env, row) for row in (10, 12)] == [0, formula]
    assert env.google.writes[-1]["values"][11] == ["Note", formula]
    assert "Slept badly" not in caplog.text and "HYPERLINK" not in caplog.text and "Words only" not in caplog.text


@pytest.mark.parametrize("answers", [SKIPPED | {"energy": 11}, SKIPPED | {"energy": -1}, SKIPPED | {"mood": 4.5},
    SKIPPED | {"stress": True}, SKIPPED | {"motivation": "5"}, SKIPPED | {"note": 5}, SKIPPED | {"note": "x" * 1001},
    {"energy": None, "mood": None, "stress": None, "note": None}, SKIPPED | {"sleep": 7},
    {"energy": None, "moods": [], "note": None}])
async def test_dc20_an_out_of_range_check_in_answers_400_and_writes_nothing(env, answers):
    put_cycle(env, day="2026-12-01", phase="feel", revision=1)
    response = await move(env, "next", shown("2026-12-01", "feel", 1), checkIn=answers)
    assert response.status_code == 400 and response.json()["code"] == "invalid_request" and env.google.calls == []


async def test_dc20_a_280_character_note_is_kept_and_a_new_281_character_one_is_refused(env):
    put_cycle(env, day="2026-12-01", phase="feel", revision=1)
    refused = await move(env, "next", shown("2026-12-01", "feel", 1), checkIn=SKIPPED | {"note": "n" * 281})
    assert refused.status_code == 400 and refused.json()["code"] == "invalid_request" and env.google.writes == []
    response = await move(env, "next", shown("2026-12-01", "feel", 1), checkIn=SKIPPED | {"note": "n" * 280})
    assert response.status_code == 200 and response.json()["cycle"]["checkIn"]["note"] == "n" * 280


async def test_dc21_the_first_close_creates_history_with_the_users_own_headings(env):
    tab(env.google, "owner")[0][6] = "Notes"
    set_day(env, {"A3": 2})
    put_cycle(env, day="2026-12-01", phase="close", revision=4, energy=4, mood=6, note="Good day",
              reflections=[("A1", "Read two chapters"), ("Z9", "An item no longer in Daily"), ("B1", "")])
    closed = await move(env, "close", shown("2026-12-01", "close", 4))
    assert closed.status_code == 200 and closed.json()["cycle"]["closedAt"] == NOW
    history = tab(env.google, "owner", "History")
    assert history[0] == ["Day", "Closed at", *HEADER_ROW[:6], "Notes", *HEADER_ROW[7:], "Energy", "Mood", "Stress",
                          "Motivation", "Note"]
    assert len(history) == 11
    assert pad(history[1]) == ["2026-12-01", NOW, "A", "Life", None, None, None, None, "Not read", "Not read", None, 3,
                               "https://example.test", 1, 1, None, None, None, None, None]
    assert pad(history[2])[2] == "A1" and pad(history[2])[19] == "Read two chapters"
    assert pad(history[6])[2:8] == ["A3", "Life", "We", None, "maybe", 2]
    assert pad(history[8])[2] == "B1" and pad(history[8])[19] is None
    assert pad(history[9]) == ["2026-12-01", NOW, "Z9", *[None] * 16, "An item no longer in Daily"]
    assert pad(history[-1]) == ["2026-12-01", NOW, "Check-in", *[None] * 12, 4, 6, None, None, "Good day"]
    assert all(cell is None for cell in day_cells(env)) and [b(env, row) for row in (8, 9, 10, 11, 12)] == [None] * 5
    assert all(all(blank is None for blank in row) for row in tab(env.google, "owner", "LifeBuckets")[13:])


async def test_dc21_the_precursor_header_is_replaced_and_the_next_close_appends_below(env):
    tabs = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    tabs["History"] = [["Date", *HEADER_ROW, "Note"]]
    response = await env.post("/api/tracker/simulated", json={"sheet": simulated_id("owner"), "tabs": tabs,
                                                              "grid": {"History": [1000, 15]}})
    assert response.json()["sheets"][simulated_id("owner")]["grid"]["History"] == [1000, 15]
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})
    state = await walk(env, "2026-12-01", shown("2026-12-01", "close", 4), ("close", {}))
    assert env.google.writes[-1]["requests"] == ["appendDimension", "updateCells", "appendCells", "updateCells",
                                                 "updateCells", "updateCells"]
    report = (await env.get("/api/tracker/simulated")).json()["sheets"][simulated_id("owner")]
    assert report["grid"]["History"] == [1000, 20] and report["tabs"]["History"][0] == HISTORY_HEADER
    await walk(env, "2026-12-02", state, ("open", {"date": "2026-12-02"}), ("next", {"checkIn": SKIPPED}),
               ("next", {}), ("next", {}), ("close", {}))
    history = tab(env.google, "owner", "History")
    assert len(history) == 1 + 9 + 9 and [r[0] for r in history].count("Day") == 1
    assert [r[0] for r in history[1:]] == ["2026-12-01"] * 9 + ["2026-12-02"] * 9


@pytest.mark.parametrize("existing", [[], [[None, None], [None]], [list(HISTORY_HEADER)]])
async def test_dc21_an_empty_or_matching_history_tab_takes_the_rows_below_its_header(env, existing):
    env.google.files[simulated_id("owner")]["tabs"]["History"] = copy.deepcopy(existing)
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})
    assert (await move(env, "close", shown("2026-12-01", "close", 4))).status_code == 200
    history = tab(env.google, "owner", "History")
    assert history[0] == HISTORY_HEADER and len(history) == 10 and history[1][2] == "A"


async def test_dc22_a_red_or_yellow_day_cell_blocks_close_day_and_green_does_not(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    for value in (-1, -2):
        set_day(env, {"A3": None, "A2": value})
        refused = await move(env, "close", shown("2026-12-01", "close", 4))
        assert refused.status_code == 409 and refused.json()["code"] == "still_open"
    assert env.google.writes == [] and "History" not in env.google.files[simulated_id("owner")]["tabs"]
    set_day(env, {"A2": 1})
    assert (await move(env, "close", shown("2026-12-01", "close", 4))).status_code == 200


async def test_s009_ac20_a_day_changes_no_other_tab_and_no_row_or_column_of_daily_or_lifebuckets(env):
    env.google.files[simulated_id("owner")]["tabs"]["Notes"] = [["Private", "kept"]]
    set_day(env, {"A3": None})
    rows = len(tab(env.google, "owner"))
    await walk(env, "2026-12-01", shown(), ("open", {"date": "2026-12-01"}), ("next", {"checkIn": SKIPPED}),
               ("next", {}), ("next", {}), ("close", {}))
    tabs = env.google.files[simulated_id("owner")]["tabs"]
    assert set(tabs) == {"Daily", "LifeBuckets", "History", "Notes"} and tabs["Notes"] == [["Private", "kept"]]
    assert len(tabs["Daily"]) == rows and len(tabs["LifeBuckets"]) == 13
    assert all(len(r) <= 2 for r in tabs["LifeBuckets"])
    batch = [w for w in env.google.writes if w["op"] == "batchUpdate"]
    assert len(batch) == 1 and set(batch[0]["requests"]) <= {"addSheet", "updateCells", "appendCells", "appendDimension"}
    reads = [c["op"] for c in env.google.calls if c["op"] == "values.batchGet"]
    assert len(reads) == 5


@pytest.mark.parametrize("body", [
    {"event": "open", "shown": shown(), "date": "2026-12-01", "sheet": simulated_id("other")},
    {"event": "jump", "shown": shown()}, {"event": ["open"], "shown": shown(), "date": "2026-12-01"},
    {"event": "open", "shown": {"openDay": None, "phase": "new-day"}, "date": "2026-12-01"},
    {"event": "open", "shown": shown() | {"revision": -1}, "date": "2026-12-01"},
    {"event": "open", "shown": shown() | {"revision": True}, "date": "2026-12-01"},
    {"event": "open", "shown": shown() | {"revision": "0"}, "date": "2026-12-01"},
    {"event": "open", "shown": shown() | {"phase": ["new-day"]}, "date": "2026-12-01"},
    {"event": "open", "shown": shown("2026-12-01"), "date": "2026-12-01"},
    {"event": "next", "shown": shown(None, "plan", 1)}, {"event": "next", "shown": shown("soon", "plan", 1)},
    {"event": "open", "shown": shown()}, {"event": "next", "shown": shown("2026-12-01", "plan", 1), "date": "2026-12-01"},
    {"event": "back", "shown": shown("2026-12-01", "plan", 1)}, {"event": "back", "shown": shown("2026-12-01", "plan", 1), "to": ["feel"]},
    {"event": "back", "shown": shown("2026-12-01", "plan", 1), "to": "new-day"},
    {"event": "cancel", "shown": shown("2026-12-01", "feel", 1), "checkIn": SKIPPED},
    {"event": "open", "shown": shown(), "date": "2026-12-01", "to": "feel"},
])
async def test_cycle_bodies_outside_the_shape_are_refused_before_google(env, body):
    response = await env.call("POST", "/api/tracker/cycle", body=body)
    assert response.status_code == 400 and response.json()["code"] == "invalid_request" and env.google.calls == []


def test_cell_values_keep_text_as_text():
    assert cell_value("=SUM(A1:A9)") == {"userEnteredValue": {"stringValue": "=SUM(A1:A9)"}}
    assert cell_value(3) == {"userEnteredValue": {"numberValue": 3}} and cell_value(True) == {"userEnteredValue": {"boolValue": True}}
    assert cell_value("") == {} and cell_value(None) == {}


def test_an_old_tab_parses_as_no_day_open_with_its_day_kept_for_the_switchover():
    cycle = parse_lifebuckets([["Open day", "2026-12-01"], [None, "plan"]])
    assert (cycle.day, cycle.phase, cycle.revision, cycle.legacy_day) == (None, "new-day", 0, "2026-12-01")


async def test_an_action_change_needs_the_day_still_open(env):
    tab(env.google, "owner", "LifeBuckets")[0].append("2026-12-01")
    stale = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="green", day="2026-11-30"))
    assert stale.status_code == 409 and env.google.writes == []
    fresh = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="green", day="2026-12-01"))
    assert fresh.status_code == 200 and env.google.writes[-1]["range"] == "Daily!F3"
    missing = await env.call("POST", "/api/tracker/status", body=status(field="actionStatusDay", expected="red"))
    assert missing.json()["code"] == "invalid_request"


# ---- S010: the batch route, reflections and Sprint 009's cells (UI model pages 03, 04 and 07; DC-25 to DC-31) -------

def change(item, field, old, new, day=None):
    """One queued change, as the phone sends it: a color by name, or a reflection's text."""
    return {"itemId": item, "field": field, "from": old, "to": new} | ({"openDay": day} if field != "status" else {})


async def send(env, *changes, token="owner"):
    return await env.call("POST", "/api/tracker/changes", token, {"changes": list(changes)})


def sheets_calls(env):
    return [c["op"] for c in env.google.calls if c["op"] != "drive.files.get"]


async def test_dc25_a_batch_is_one_request_one_sheets_read_and_one_write(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    first = await send(env, change("A2", "day", "white", "yellow", "2026-12-01"), change("B1", "status", "red", "yellow"))
    assert first.status_code == 200
    body = first.json()
    assert set(body) == {"results", "openDay", "cycle", "reflections", "outcomes", "rows", "readAt"}
    assert body["results"] == [{"itemId": "A2", "field": "day", "outcome": "saved", "code": None},
                               {"itemId": "B1", "field": "status", "outcome": "saved", "code": None}]
    rows = {r["itemId"]: r for r in body["rows"]}
    assert rows["A2"]["actionStatusDay"] == "yellow" and rows["B1"]["status"] == "yellow"
    assert body["cycle"]["revision"] == 2 and body["cycle"]["phase"] == "plan"
    assert tab(env.google, "owner")[5][5] == -1 and tab(env.google, "owner")[9][4] == -1
    assert [w["op"] for w in env.google.writes] == ["batchUpdate"] and env.google.writes[0]["requests"] == ["updateCells"] * 2
    # The tab IDs are read once; every later batch is one Sheets read and one write, however many taps it holds.
    env.google.calls.clear()
    taps = [change(item, "day", "white" if item != "A2" else "yellow", "green", "2026-12-01")
            for item in ("A", "A1a", "A1b", "A2", "B")]
    second = await send(env, *taps)
    assert [r["outcome"] for r in second.json()["results"]] == ["saved"] * 5
    assert sheets_calls(env) == ["values.batchGet", "batchUpdate"]
    assert b(env, 3) == 2 and [w["op"] for w in env.google.writes] == ["batchUpdate", "batchUpdate"]


async def test_dc25_twenty_five_changes_fit_one_batch_and_twenty_six_do_not(env):
    rows = [list(HEADER_ROW), ["C", "Many"]] + [[f"C{n}", "Many", f"Bucket {n}", "", None, None] for n in range(30)]
    env.google.files[simulated_id("owner")]["tabs"]["Daily"] = rows
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    batch = [change(f"C{n}", "day", "white", "yellow", "2026-12-01") for n in range(26)]
    refused = await send(env, *batch)
    assert refused.status_code == 400 and refused.json()["code"] == "invalid_request" and env.google.calls == []
    accepted = await send(env, *batch[:25])
    assert accepted.status_code == 200 and len(accepted.json()["results"]) == 25
    assert env.google.writes[-1]["requests"] == ["updateCells"] * 25


async def test_dc26_a_cell_that_changed_elsewhere_is_refused_and_the_tracker_value_wins(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    set_day(env, {"A2": 2})
    answer = (await send(env, change("A2", "day", "yellow", "green", "2026-12-01"),
                         change("A1", "day", "white", "green", "2026-12-01"),
                         change("Gone", "status", "white", "red"))).json()
    assert answer["results"] == [{"itemId": "A2", "field": "day", "outcome": "refused", "code": "changed"},
                                 {"itemId": "A1", "field": "day", "outcome": "saved", "code": None},
                                 {"itemId": "Gone", "field": "status", "outcome": "refused", "code": "changed"}]
    assert {r["itemId"]: r["actionStatusDay"] for r in answer["rows"]}["A2"] == "blue"
    # A1 already held green, so nothing was written at all.
    assert env.google.writes == [] and tab(env.google, "owner")[5][5] == 2


async def test_dc26_a_day_color_or_reflection_for_a_day_no_longer_open_is_refused(env):
    put_cycle(env, day=None, last_closed="2026-12-01")
    answer = (await send(env, change("A2", "day", "white", "blue", "2026-12-01"),
                         change("A2", "reflection", "", "Late words", "2026-12-01"),
                         change("A2", "status", "white", "green"))).json()
    assert [r["outcome"] for r in answer["results"]] == ["refused", "refused", "saved"]
    assert answer["reflections"] == {} and tab(env.google, "owner")[5][4] == 1 and tab(env.google, "owner")[5][5] is None
    put_cycle(env, day="2026-12-02", phase="do", revision=6)
    stale = (await send(env, change("A2", "day", "white", "blue", "2026-12-01"))).json()
    assert stale["results"][0]["code"] == "changed" and len(env.google.writes) == 1


async def test_dc26_a_resent_change_that_already_landed_counts_as_saved(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    await env.post("/api/tracker/simulated", json={"fail": "batch_late"})
    late = await send(env, change("A2", "day", "white", "yellow", "2026-12-01"),
                      change("A1", "reflection", "", "Started", "2026-12-01"))
    assert late.status_code == 502 and late.json()["code"] == "unconfirmed"
    await env.post("/api/tracker/simulated", json={"fail": None})
    again = await send(env, change("A2", "day", "white", "yellow", "2026-12-01"),
                       change("A1", "reflection", "", "Started", "2026-12-01"))
    assert [r["outcome"] for r in again.json()["results"]] == ["saved", "saved"] and len(env.google.writes) == 1
    assert tab(env.google, "owner", "LifeBuckets")[13] == ["A1", "Started"]


async def test_a_rejected_batch_changes_nothing_and_answers_by_how_it_failed(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    before = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    await env.post("/api/tracker/simulated", json={"fail": "batch_rejected"})
    rejected = await send(env, change("A2", "day", "white", "yellow", "2026-12-01"),
                          change("A1", "reflection", "", "Words", "2026-12-01"))
    assert rejected.status_code == 502 and rejected.json()["code"] == "google_unavailable"
    assert env.google.files[simulated_id("owner")]["tabs"] == before and env.tracker.grids == {}
    await env.post("/api/tracker/simulated", json={"fail": None})
    env.google.files[simulated_id("owner")]["editor"] = False
    view_only = await send(env, change("A2", "day", "white", "yellow", "2026-12-01"))
    assert view_only.status_code == 422 and view_only.json()["code"] == "not_editor"


async def test_dc30_a_reflection_is_its_own_change_in_lifebuckets_rows_from_14(env, caplog):
    caplog.set_level(logging.DEBUG)
    put_cycle(env, day="2026-12-01", phase="plan", revision=2, reflections=[("A9", "kept"), (None, None), ("B", "")])
    formula = "=IMPORTRANGE(\"x\")"
    first = await send(env, change("A1", "reflection", "", "  Wrote a page  ", "2026-12-01"),
                       change("A1a", "reflection", "", formula, "2026-12-01"))
    assert [r["outcome"] for r in first.json()["results"]] == ["saved", "saved"]
    lifebuckets_tab = tab(env.google, "owner", "LifeBuckets")
    assert lifebuckets_tab[14][:2] == ["A1", "Wrote a page"] and lifebuckets_tab[16][:2] == ["A1a", formula]
    assert first.json()["reflections"] == {"A9": "kept", "A1": "Wrote a page", "A1a": formula}
    # No color changed, and the revision did not move.
    assert first.json()["cycle"]["revision"] == 2 and tab(env.google, "owner")[2][4:6] == [2, 1]
    for device in ("phone", "laptop"):
        assert (await env.call("GET", "/api/tracker")).json()["reflections"]["A1"] == "Wrote a page"
    edit = await send(env, change("A1", "reflection", "Wrote a page", "Wrote two pages", "2026-12-01"))
    assert edit.json()["results"][0]["outcome"] == "saved" and tab(env.google, "owner", "LifeBuckets")[14][:2] == ["A1", "Wrote two pages"]
    stale = await send(env, change("A1", "reflection", "Wrote a page", "Other", "2026-12-01"))
    assert stale.json()["results"][0] == {"itemId": "A1", "field": "reflection", "outcome": "refused", "code": "changed"}
    cleared = await send(env, change("A1a", "reflection", formula, "", "2026-12-01"))
    assert cleared.json()["results"][0]["outcome"] == "saved" and "A1a" not in cleared.json()["reflections"]
    assert all(cell is None for cell in pad(tab(env.google, "owner", "LifeBuckets")[16], 2))
    unknown = await send(env, change("Nobody", "reflection", "", "Words", "2026-12-01"))
    assert unknown.json()["results"][0]["outcome"] == "refused"
    done = await send(env, change("A1", "day", "green", "blue", "2026-12-01"))
    assert done.json()["results"][0]["outcome"] == "saved" and tab(env.google, "owner")[2][4:6] == [2, 2]
    assert "Wrote" not in caplog.text and "IMPORTRANGE" not in caplog.text
    assert "tracker op=changes code=ok google=200 size=2" in caplog.text


async def test_dc30_a_reflection_beyond_a_short_tab_grows_it_in_the_same_request(env):
    tabs = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    tabs["LifeBuckets"] = lifebuckets(day="2026-12-01", phase="plan", revision=2)
    response = await env.post("/api/tracker/simulated", json={"sheet": simulated_id("owner"), "tabs": tabs,
                                                              "grid": {"LifeBuckets": [13, 2]}})
    assert response.status_code == 200
    saved = await send(env, change("A1", "reflection", "", "Grows", "2026-12-01"))
    assert saved.json()["results"][0]["outcome"] == "saved"
    assert env.google.writes[-1]["requests"] == ["appendDimension", "appendDimension", "updateCells"]
    report = (await env.get("/api/tracker/simulated")).json()["sheets"][simulated_id("owner")]
    assert report["grid"]["LifeBuckets"] == [14, 4] and report["tabs"]["LifeBuckets"][13][:2] == ["A1", "Grows"]



def outcome(item, old, new, square, day="2026-12-01"):
    """An outcome change (UI model page 20): between null and "not today", naming the square shown."""
    return {"itemId": item, "field": "outcome", "from": old, "to": new, "day": square, "openDay": day}


def lifebuckets_row(env, item, name="owner"):
    return next(pad(row, 4) for row in tab(env.google, name, "LifeBuckets")[13:] if row and row[0] == item)


async def test_s012_not_today_writes_white_and_keeps_the_outcome_and_the_square_before_in_c_and_d(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=3)
    set_day(env, {"A2": -2})
    saved = await send(env, outcome("A2", None, "not today", "red"))
    assert saved.json()["results"] == [{"itemId": "A2", "field": "outcome", "outcome": "saved", "code": None}]
    assert tab(env.google, "owner")[5][5] == 0 and lifebuckets_row(env, "A2") == ["A2", None, "Not today", -2]
    assert saved.json()["outcomes"] == {"A2": {"outcome": "not today", "previous": "red"}}
    assert (await env.call("GET", "/api/tracker")).json()["outcomes"] == {"A2": {"outcome": "not today", "previous": "red"}}
    assert env.google.writes[-1]["requests"] == ["updateCells", "updateCells"]   # one write for F, C and D
    assert saved.json()["cycle"]["revision"] == 3


async def test_s012_clearing_not_today_restores_red_or_yellow_and_otherwise_yellow(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=3)
    set_day(env, {"A2": -2, "B1": 2})
    await send(env, outcome("A2", None, "not today", "red"), outcome("B1", None, "not today", "blue"))
    cleared = await send(env, outcome("A2", "not today", None, "white"), outcome("B1", "not today", None, "white"))
    assert [r["outcome"] for r in cleared.json()["results"]] == ["saved", "saved"]
    rows = {r["itemId"]: r for r in cleared.json()["rows"]}
    assert rows["A2"]["actionStatusDay"] == "red" and rows["B1"]["actionStatusDay"] == "yellow"
    assert cleared.json()["outcomes"] == {}
    assert all(not row or row[0] not in ("A2", "B1") for row in tab(env.google, "owner", "LifeBuckets")[13:])


async def test_s012_any_other_day_change_clears_the_outcome_in_the_same_write(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=3, reflections=[("A2", "Kept words")])
    set_day(env, {"A2": -1})
    await send(env, outcome("A2", None, "not today", "yellow"))
    assert lifebuckets_row(env, "A2") == ["A2", "Kept words", "Not today", -1]
    done = await send(env, change("A2", "day", "white", "green", "2026-12-01"))
    assert done.json()["results"][0]["outcome"] == "saved" and done.json()["outcomes"] == {}
    assert lifebuckets_row(env, "A2") == ["A2", "Kept words", None, None]   # the reflection stays


async def test_s012_done_not_today_done_on_one_item_is_three_changes_in_queue_order(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=3)
    set_day(env, {"A2": -1})
    body = await send(env, change("A2", "day", "yellow", "blue", "2026-12-01"), outcome("A2", None, "not today", "blue"),
                      change("A2", "day", "white", "blue", "2026-12-01"))
    assert [r["outcome"] for r in body.json()["results"]] == ["saved"] * 3
    assert tab(env.google, "owner")[5][5] == 2 and body.json()["outcomes"] == {}   # DC-50: ends blue, C and D blank
    assert all(not row or row[0] != "A2" for row in tab(env.google, "owner", "LifeBuckets")[13:])
    assert [w["op"] for w in env.google.writes] == ["batchUpdate"]


async def test_s012_a_stale_outcome_is_refused_and_a_resent_one_counts_as_saved(env):
    put_cycle(env, day="2026-12-01", phase="do", revision=3)
    set_day(env, {"A2": -1})
    moved = await send(env, outcome("A2", None, "not today", "red"))   # the square is yellow now
    assert moved.json()["results"][0] == {"itemId": "A2", "field": "outcome", "outcome": "refused", "code": "changed"}
    assert tab(env.google, "owner")[5][5] == -1
    first = await send(env, outcome("A2", None, "not today", "yellow"))
    again = await send(env, outcome("A2", None, "not today", "yellow"))
    assert first.json()["results"][0]["outcome"] == again.json()["results"][0]["outcome"] == "saved"
    old_day = await send(env, outcome("A2", "not today", None, "white", day="2026-11-30"))
    assert old_day.json()["results"][0]["outcome"] == "refused"


async def test_s012_cancel_with_a_kept_outcome_answers_day_has_marks(env):
    put_cycle(env, day="2026-12-01", phase="feel", revision=1)
    for row in tab(env.google, "owner")[1:]:
        if len(row) > 5:
            row[5] = None
    lifebuckets_tab = tab(env.google, "owner", "LifeBuckets")
    lifebuckets_tab.extend([[]] * (14 - len(lifebuckets_tab)))
    lifebuckets_tab[13] = ["A2", None, "Not today", -1]
    refused = await move(env, "cancel", shown("2026-12-01", "feel", 1))
    assert refused.status_code == 409 and refused.json()["code"] == "day_has_marks"


async def test_s012_the_close_reset_blanks_a14_to_d1012(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4, reflections=[("A1", "Words")])
    for row in tab(env.google, "owner")[1:]:
        if len(row) > 5:
            row[5] = 0
    tab(env.google, "owner", "LifeBuckets")[13] = ["A1", "Words", "Not today", -1]
    closed = await move(env, "close", shown("2026-12-01", "close", 4))
    assert closed.status_code == 200, closed.json()
    assert all(all(cell is None for cell in pad(row, 4)) for row in tab(env.google, "owner", "LifeBuckets")[13:])


@pytest.mark.parametrize("bad", [
    {"from": None, "to": None}, {"from": "not today", "to": "not today"}, {"to": "done"}, {"day": "purple"},
    {"day": None}, {"openDay": None},
])
async def test_s012_outcome_changes_outside_the_shape_are_refused_before_google(env, bad):
    response = await env.call("POST", "/api/tracker/changes", body={"changes": [outcome("A2", None, "not today", "red") | bad]})
    assert response.status_code == 400 and env.google.calls == []
    missing = {k: v for k, v in outcome("A2", None, "not today", "red").items() if k != "day"}
    response = await env.call("POST", "/api/tracker/changes", body={"changes": [missing]})
    assert response.status_code == 400

async def test_dc31_sprint_009_cells_read_and_move_into_the_v2_1_block(env):
    tabs = env.google.files[simulated_id("owner")]["tabs"]
    long_note = "n" * 290
    tabs["LifeBuckets"] = s009_lifebuckets(day="2026-12-01", phase="plan", revision=5, energy=3, moods="Calm",
                                           note="Slow start")
    read = (await env.call("GET", "/api/tracker")).json()
    assert read["cycle"]["checkIn"] == SKIPPED | {"note": "Slow start"} and env.google.writes == []
    state = await walk(env, "2026-12-01", shown("2026-12-01", "plan", 5), ("back", {"to": "feel"}))
    assert [r[0] for r in tabs["LifeBuckets"]] == list(CYCLE_LABELS)
    assert [b(env, row) for row in (8, 9, 10, 11)] == [None] * 4 and b(env, 12) == "Energy 3 of 5 · Calm · Slow start"
    tabs["LifeBuckets"][11] = ["Note", long_note]
    unchanged = await move(env, "next", state, checkIn=SKIPPED | {"note": long_note})
    assert unchanged.status_code == 200 and b(env, 12) == long_note
    state = await walk(env, "2026-12-01", shown("2026-12-01", "plan", 7), ("back", {"to": "feel"}))
    edited = await move(env, "next", state, checkIn=SKIPPED | {"note": long_note + "!"})
    assert edited.status_code == 400 and edited.json()["code"] == "invalid_request"


async def test_dc31_sprint_009_answers_reach_the_note_even_when_feel_sends_a_new_one(env):
    tabs = env.google.files[simulated_id("owner")]["tabs"]
    tabs["LifeBuckets"] = s009_lifebuckets(day="2026-12-01", phase="feel", revision=2, energy=4, moods="Tired, Calm")
    await walk(env, "2026-12-01", shown("2026-12-01", "feel", 2), ("next", {"checkIn": SKIPPED | {"mood": 5, "note": "Better now"}}))
    assert [b(env, row) for row in (8, 9, 12)] == [None, 5, "Energy 4 of 5 · Calm, Tired · Better now"]


async def test_dc31_a_sprint_009_history_with_rows_answers_history_layout_at_close(env):
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})
    old_header = ["Day", "Closed at", *HEADER_ROW, "Energy", "Moods", "Note"]
    env.google.files[simulated_id("owner")]["tabs"]["History"] = [old_header, ["2026-11-30", NOW, "A1"]]
    before = copy.deepcopy(env.google.files[simulated_id("owner")]["tabs"])
    response = await move(env, "close", shown("2026-12-01", "close", 4))
    assert response.status_code == 422 and response.json()["code"] == "history_layout"
    assert env.google.files[simulated_id("owner")]["tabs"] == before and env.google.writes == []


@pytest.mark.parametrize("changes", [
    [], "A1", [change("A1", "status", "white", "red") | {"openDay": "2026-12-01"}],
    [change("A1", "day", "white", "red") | {"openDay": None}], [{"itemId": "A1", "field": "day", "from": "white", "to": "red"}],
    [change("A1", "actionStatusDay", "white", "red", "2026-12-01")], [change("A1", "status", "white", "purple")],
    [change("A1", "status", "unknown", "red")], [change("A1", "reflection", "", "x" * 1001, "2026-12-01")],
    [change("A1", "reflection", "", 5, "2026-12-01")], [change("A1", "status", "white", "red") | {"sheet": "x"}],
    [change("", "status", "white", "red")], [change("A1", "status", "white", "red"), change("A1", "status", "red", "green")],
])
async def test_batch_bodies_outside_the_shape_are_refused_before_google(env, changes):
    response = await env.call("POST", "/api/tracker/changes", body={"changes": changes})
    assert response.status_code == 400 and response.json()["code"] == "invalid_request" and env.google.calls == []


async def test_the_batch_route_takes_16_kb_and_counts_once_against_the_limit(env):
    put_cycle(env, day="2026-12-01", phase="plan", revision=2)
    words = "w" * 990
    batch = [change(item, "reflection", "", words, "2026-12-01") for item in ("A", "A1", "A1a", "A1b", "A2", "A3", "B", "B1")]
    assert 4096 < len(json.dumps({"changes": batch})) < 16384
    assert (await send(env, *batch)).status_code == 200
    too_large = await env.call("POST", "/api/tracker/changes", body={"changes": batch * 2})
    assert too_large.status_code == 400 and too_large.json()["code"] == "invalid_request"
    for _ in range(28):
        await env.call("GET", "/api/tracker")
    limited = await send(env, change("A2", "status", "white", "green"))
    assert limited.status_code == 429 and limited.json()["code"] == "rate_limited"
    assert limited.headers["Retry-After"] == "60"


# ---- AC09: sign-in first, the stored tracker only, strict bodies ------------------------------------------------------------

ROUTES = [("GET", "/api/tracker", None), ("POST", "/api/tracker/link", {"link": url("owner")}),
          ("POST", "/api/tracker/status", status()),
          ("POST", "/api/tracker/cycle", {"event": "open", "shown": shown(), "date": "2026-12-01"})]
RETIRED = [("POST", "/api/tracker/day/open", {"date": "2026-12-01"}), ("POST", "/api/tracker/day/close", {"openDay": "2026-12-01"})]


@pytest.mark.parametrize("method,path,body", ROUTES + RETIRED)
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
    ("POST", "/api/tracker/cycle", {"event": "open", "shown": shown(), "date": "2026-12-01", "sheet": simulated_id("other")}),
    ("POST", "/api/tracker/cycle", {"event": "next", "shown": shown("2026-12-01", "plan", 1), "range": "LifeBuckets!B2"}),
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
                 await move(env, "open", shown(), date="2026-12-01"),
                 await move(env, "next", shown("2026-12-01", "feel", 1), checkIn=SKIPPED | {"energy": 2, "note": "Canary-Note-91c2"}),
                 await env.call("POST", "/api/tracker/link", "fresh", {"link": url("unshared")}),
                 await env.get("/api/tracker/simulated")]
    for response in responses:
        assert CANARY_TOKEN not in response.text and CANARY_TOKEN not in str(response.headers)
        assert "set-cookie" not in response.headers
    tracker_lines = [r.getMessage() for r in caplog.records if r.name == "lifebuckets.tracker"]
    assert tracker_lines and all(line.startswith("tracker op=") for line in tracker_lines)
    assert responses[3].status_code == 200
    for secret in [CANARY_TOKEN, CANARY_ROW, simulated_id("owner"), "owner@example.test", "Read before bed", "Canary-Note-91c2"]:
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
    for method, path, body in [ROUTES[0], ROUTES[2], ROUTES[3]]:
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
                               (200, {"updatedRange": "Daily!E3", "updatedCells": 1}),
                               (200, {"updatedRange": "LifeBuckets!A1:B10", "updatedCells": 20})])
    assert await google.read_ranges("sheet_id_with_20_chars", ["Daily!A1:M1000", "LifeBuckets!A1:B10"]) == [[["Item ID"]], []]
    await google.write_cell("sheet_id_with_20_chars", "Daily!E3", 2)
    block = [["Open day", "2026-12-01"], ["Note", "=1+1"]]
    await google.write_range("sheet_id_with_20_chars", "LifeBuckets!A1:B10", block)
    (_, read_url, read), (method, write_url, write), (_, block_url, sent) = google._session.requests
    assert read_url.endswith("/values:batchGet") and ("valueRenderOption", "UNFORMATTED_VALUE") in read["params"]
    assert method == "PUT" and write_url.endswith("/values/Daily%21E3") and write["params"] == {"valueInputOption": "RAW"}
    assert write["json"]["values"] == [[2]] and write["timeout"] == 10
    assert block_url.endswith("/values/LifeBuckets%21A1%3AB10") and sent["params"] == {"valueInputOption": "RAW"}
    assert sent["json"] == {"range": "LifeBuckets!A1:B10", "majorDimension": "ROWS", "values": block}


async def test_google_client_reads_tab_sizes_and_sends_one_batch():
    google = GoogleSheets()
    grid = {"sheets": [{"properties": {"sheetId": 7, "title": "Daily", "gridProperties": {"rowCount": 1000, "columnCount": 26}}}]}
    google._session = Session([(200, grid), (200, {"replies": [{}]})])
    assert await google.sheet_grid("sheet_id_with_20_chars") == [{"sheetId": 7, "title": "Daily", "rowCount": 1000, "columnCount": 26}]
    requests = [{"appendCells": {"sheetId": 7, "rows": [], "fields": "userEnteredValue"}}]
    await google.batch_update("sheet_id_with_20_chars", requests)
    (method, url, kwargs), (post, batch_url, batch) = google._session.requests
    assert method == "GET" and "gridProperties" in kwargs["params"]["fields"] and "values" not in kwargs["params"]["fields"]
    assert post == "POST" and batch_url.endswith(":batchUpdate") and batch["json"] == {"requests": requests}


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


@pytest.mark.parametrize("error,code", [(GoogleError(None, timed_out=True), "unconfirmed"), (GoogleError(403), "not_editor"),
                                        (GoogleError(500), "close_incomplete")])
async def test_m1_a_failed_close_day_answers_by_how_it_failed(env, error, code):
    put_cycle(env, day="2026-12-01", phase="close", revision=4)
    set_day(env, {"A3": None})

    async def failing(sheet_id, requests):
        raise error
    env.google.batch_update = failing
    response = await move(env, "close", shown("2026-12-01", "close", 4))
    assert response.status_code in (422, 502) and response.json()["code"] == code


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
