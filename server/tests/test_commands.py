"""Voice commands: POST /api/chatkit/command and the server's check of the model's steps (SPRINT-014's page 55, widened
by SPRINT-015's catalog and the align check's C1 to C14). One phrase table drives the tests (C11, E1)."""
import copy
import json
import os
import time
from pathlib import Path

import httpx
import pytest
from server.app import MAX_ASK_BYTES, MAX_COMMAND_BYTES, create_app
from server.auth import AuthenticationError
from server.commands import (COMMAND_INSTRUCTIONS, COMMAND_SCHEMA, MAX_CONTROLS, MOVES_DAY, NOT_ASKED, NOT_NAMED,
                             NOT_SAFE, NOT_SET_WORDS, NOT_SHOWN, NOT_UNDERSTOOD, OWN_WORDS, SCREEN_PREFIXES, check,
                             moves_day, refused, too_many, valid_controls)
from server.provider import OpenAIProvider, ProviderUnavailable, SimulatedProvider, phrase_table, table_screen, table_steps
from server.tracker import MemoryLinkStore, SimulatedTracker, Tracker, simulated_id

ROOT = Path(__file__).resolve().parents[2]
TABLE = phrase_table()


def fixture(name):
    """A screen of the phrase table, as the server's context: a variant takes its base screen, changes its fields, and
    adds or drops controls."""
    screen = copy.deepcopy(TABLE["screens"][name])
    base = screen.pop("like", None)
    screen.pop("about", None)
    screen.pop("aliases", None)
    add, drop = screen.pop("addControls", []), set(screen.pop("dropControls", []))
    if base:
        screen = {**fixture(base), **screen}
    if add or drop:
        screen["controls"] = [c for c in screen["controls"] if c["name"] not in drop] + add
    return screen


def step(control, value="", text=""):
    return {"control": control, "value": value, "text": text}


FEEL, PLAN = fixture("check-in"), fixture("planning")


# ---- The phrase table drives every test (C11, E1): each row's steps pass the check, from the simulated provider ----

def table_rows():
    return [pytest.param(row, id=row["screen"] + ": " + row["words"]) for row in TABLE["phrases"]]


def expected(row):
    """A row's expected answer on its own screen, written out from the table alone, never through the check it tests
    (Codex's review): `{Name}` looked up among the fixture's rows by name, full or without its code; the first of
    several accepted values; a button as its name alone. A name no row or two rows hold expects no step."""
    import re
    screen = fixture("planning" if row["screen"] == "any" else row["screen"])
    want = []
    for spec in row["steps"]:
        control = spec["control"]
        named_row = re.fullmatch(r"([a-z][a-z.-]*):\{(.+)\}", control)
        if named_row:
            name = named_row.group(2).lower()
            ids = [i["itemId"] for i in screen["items"]
                   if name in (i["name"].lower(), i["name"].lower().removeprefix(i["itemId"].lower() + "-"))]
            if len(ids) != 1:
                return screen, []
            control = named_row.group(1) + ":" + ids[0]
        entry = {"control": control}
        if "value" in spec:
            entry["value"] = spec["value"][0] if isinstance(spec["value"], list) else spec["value"]
        if "text" in spec:
            entry["text"] = spec["text"]
        want.append(entry)
    return screen, want


@pytest.mark.parametrize("row", table_rows())
async def test_every_phrase_gives_its_steps_through_the_simulated_provider_and_the_check(row):
    screen, wanted = expected(row)
    steps, _ = check(await SimulatedProvider().command(row["words"], screen), screen, row["words"])
    assert steps == wanted
    assert len(wanted) == len(row["steps"]) or not wanted


def test_the_table_names_only_built_controls_and_the_server_holds_the_same_day_moving_names():
    built = set(TABLE["controls"])
    used = {s["control"] for row in TABLE["phrases"] for s in row["steps"]}
    pattern = {name.split("{")[0]: name for name in built if "{" in name}
    for name in used:
        assert name in built or any(name.startswith(prefix) for prefix in pattern), name
    # Q1: the 12 controls, 13 names, held by the server (C3) and the page alike.
    assert {name.replace(":{phase}", "") for name in TABLE["movesDay"]} == MOVES_DAY
    assert moves_day("check-in.start-planning") and moves_day("frame.group:plan") and not moves_day("frame.next")
    assert not set(TABLE["tapOnly"]) & built


def test_one_mapping_links_the_body_screen_to_the_catalog_check_in():
    # C4: the code's StepName is check-in and its phase feel; the ask body calls the screen feel.
    assert SCREEN_PREFIXES["feel"] == ("check-in",)
    assert FEEL["screen"] == "feel" and FEEL["step"] == "check-in"
    assert valid_controls({"screen": "feel", "itemIds": [], "controls": [{"name": "check-in.energy", "enabled": True, "value": 3}]})
    assert not valid_controls({"screen": "check-in", "itemIds": [], "controls": [{"name": "check-in.energy", "enabled": True, "value": 3}]})


# ---- The check, by kind of control, each with its refusals (E3) --------------------------------------------------------

def run(steps, screen=FEEL, words="energy 3, note: slept badly and the walk helped"):
    return check({"steps": steps, "say": "Done."}, screen, words)


@pytest.mark.parametrize("value,result", [("0", 0), ("10", 10), ("3", 3), ("not-set", None)])
def test_a_measure_takes_a_whole_number_from_0_to_10_or_not_set(value, result):
    assert run([step("check-in.energy", value)]) == ([{"control": "check-in.energy", "value": result}], "Done.")


@pytest.mark.parametrize("value", ["11", "-1", "high", "", "red", "add"])
def test_a_measure_refuses_anything_else(value):
    assert run([step("check-in.energy", value)]) == ([], NOT_SAFE)


def test_text_off_a_note_is_dropped_never_used():
    # The real model fills text on any step (C13's first run); it means something only when a note adds or replaces.
    assert run([step("check-in.energy", "3", "low energy")])[0] == [{"control": "check-in.energy", "value": 3}]
    assert run([step("square:A1", "red", "mark Mind red")], PLAN, "mark Mind red")[0] == [{"control": "square:A1", "value": "red"}]
    assert run([step("check-in.back", "", "go back")])[0] == [{"control": "check-in.back"}]
    assert run([step("check-in.note", "clear", "my note")], words="clear my note")[0] == [{"control": "check-in.note", "value": "clear", "text": ""}]


def test_a_note_keeps_the_users_words_and_adds_replaces_or_clears():
    assert run([step("check-in.note", "add", "slept badly")])[0] == [{"control": "check-in.note", "value": "add", "text": "slept badly"}]
    assert run([step("check-in.note", "replace", "The walk, helped!")], words="replace my note with the walk helped")[0] == \
        [{"control": "check-in.note", "value": "replace", "text": "The walk, helped!"}]
    assert run([step("check-in.note", "clear")], words="clear my note")[0] == [{"control": "check-in.note", "value": "clear", "text": ""}]


@pytest.mark.parametrize("value,text", [
    ("add", "slept well"),            # not in the words: maybe copied from the screen (C7, C8)
    ("add", ""),                      # nothing to add
    ("3", "slept badly"),             # not a note's mode
    ("add", "x" * 281),               # longer than the note's 280 characters
])
def test_a_note_refuses_words_the_user_did_not_say_or_that_do_not_fit(value, text):
    words = "note: slept badly" + (" " + "x" * 281 if len(text) > 280 else "")
    assert run([step("check-in.note", value, text)], words=words) == ([], NOT_SAFE)


def test_a_note_never_takes_a_rewritten_or_partial_word():
    assert run([step("check-in.note", "add", "slept bad")], words="note: slept badly") == ([], NOT_SAFE)
    assert run([step("check-in.note", "add", "Slept poorly")], words="note: slept badly") == ([], NOT_SAFE)


@pytest.mark.parametrize("value,ok", [("blue", True), ("red", True), ("purple", False), ("", False), ("3", False)])
def test_a_mark_takes_one_of_the_five_colors(value, ok):
    result = run([step("square:A1", value)], PLAN, "mark Mind")
    assert result == (([{"control": "square:A1", "value": value}], "Done.") if ok else ([], NOT_SAFE))


@pytest.mark.parametrize("value,text", [("", ""), ("add", ""), ("", "go"), ("3", "back")])
def test_a_button_takes_nothing_and_drops_a_stray_value_or_text(value, text):
    # C13 run 9: the model sent "add" to awareness.note, a button that opens a page.
    assert run([step("check-in.back", value, text)]) == ([{"control": "check-in.back"}], "Done.")


def test_a_control_not_on_the_list_is_not_on_this_screen_and_a_disabled_or_repeated_one_is_refused():
    assert run([step("close.close-day")]) == ([], NOT_SHOWN)
    assert run([step("square:A9", "red")], PLAN, "mark it") == ([], NOT_SHOWN)
    off = {**FEEL, "controls": [{**c, "enabled": c["name"] != "check-in.start-planning"} for c in FEEL["controls"]]}
    assert run([step("check-in.start-planning")], off) == ([], NOT_SAFE)
    assert run([step("check-in.energy", "3"), step("check-in.energy", "4")]) == ([], NOT_SAFE)


def test_a_button_and_so_a_step_that_moves_the_day_comes_last():
    words = "energy 3 and start planning"
    assert run([step("check-in.energy", "3"), step("check-in.start-planning")], words=words)[0] == \
        [{"control": "check-in.energy", "value": 3}, {"control": "check-in.start-planning"}]
    assert run([step("check-in.start-planning"), step("check-in.energy", "3")], words=words) == ([], NOT_SAFE)
    assert run([step("check-in.back"), step("check-in.energy", "3")]) == ([], NOT_SAFE)
    assert run([step("frame.menu"), step("planning.next")], PLAN, "menu next") == ([], NOT_SAFE)


def test_five_steps_on_feel_and_three_elsewhere():
    five = [step("check-in." + m, "5") for m in ("energy", "mood", "stress", "motivation")] + [step("check-in.note", "add", "slept badly")]
    assert len(run(five)[0]) == 5
    assert run([*five, step("check-in.back")]) == ([], too_many("feel"))
    marks = [step(f"{k}:{i}", "red") for k in ("square", "circle") for i in ("A1", "A2")]
    words = "mark the square and the circle of Mind and Body red"
    assert len(run(marks[:3], PLAN, words)[0]) == 3
    assert run(marks, PLAN, words) == ([], too_many("planning"))
    assert too_many("feel") == "That’s more than five changes at once. Nothing changed."


# ---- The words are checked, never used to turn the model's answer into another (Codex's review, finding A) -----------

from server.commands import NOT_SURE_CLEAR, NOT_SURE_MARK, NOT_SURE_REPLACE, NOT_SURE_UNSET  # noqa: E402


@pytest.mark.parametrize("model,words,result", [
    ("square:A1", "mark Mind red", "square:A1"),
    ("circle:A1", "make Mind's condition red", "circle:A1"),
    ("circle:A1", "set Mind's status red", "circle:A1"),
    ("circle:A1", "mark Mind's square and circle red", "circle:A1"),     # both named: the model's choice stands
    ("circle:A1", "mark Mind red", NOT_SURE_MARK),                        # C13 run 1: the circle, never named
    ("square:A1", "make Mind's condition red", NOT_SURE_MARK),            # the condition named, the square chosen
])
def test_the_mark_must_agree_with_the_words_or_the_answer_asks_again(model, words, result):
    want = ([{"control": result, "value": "red"}], "Done.") if ":" in result else ([], result)
    assert run([step(model, "red")], PLAN, words) == want


def test_a_mark_the_screen_does_not_list_is_not_on_this_screen():
    only_square = {**PLAN, "controls": [c for c in PLAN["controls"] if c["name"] != "circle:A1"]}
    assert run([step("circle:A1", "red")], only_square, "make Mind's condition red") == ([], NOT_SHOWN)


@pytest.mark.parametrize("model,words,text,result", [
    ("add", "note: slept badly", "slept badly", "add"),
    ("replace", "replace my note with feeling rested", "feeling rested", "replace"),
    ("add", "add to my note: replace the battery", "replace the battery", "add"),       # "replace" inside the note
    ("add", "Don't replace my note; add slept badly", "slept badly", "add"),             # "replace" negated
    ("replace", "note: slept badly", "slept badly", NOT_SURE_REPLACE),                    # C13: replace, never said
    ("add", "replace my note with feeling rested", "feeling rested", NOT_SURE_REPLACE),   # replace said, add chosen
])
def test_a_notes_mode_must_agree_with_the_words_or_the_answer_asks_again(model, words, text, result):
    want = ([{"control": "check-in.note", "value": result, "text": text}], "Done.") if result in ("add", "replace") else ([], result)
    assert run([step("check-in.note", model, text)], words=words) == want


def test_a_note_is_cleared_only_when_the_words_say_so():
    for words in ("clear my note", "empty the note", "delete my note"):
        assert run([step("check-in.note", "clear")], words=words)[0] == [{"control": "check-in.note", "value": "clear", "text": ""}]
    assert run([step("check-in.note", "clear")], words="note: slept badly") == ([], NOT_SURE_CLEAR)
    assert run([step("check-in.note", "clear")], words="don't clear my note") == ([], NOT_SURE_CLEAR)


def test_a_row_needs_its_name_or_item_id_in_the_words():
    assert run([step("square:B1", "red")], PLAN, "mark garden red") == ([], NOT_NAMED)   # C13: the model guessed a row
    assert run([step("square:A1", "red")], PLAN, "mark A1 red")[0] == [{"control": "square:A1", "value": "red"}]
    stored = {**PLAN, "items": [{**i, "name": "A1-Mind"} if i["itemId"] == "A1" else i for i in PLAN["items"]]}
    assert run([step("square:A1", "red")], stored, "mark Mind red")[0] == [{"control": "square:A1", "value": "red"}]
    assert run([step("square:A1", "red")], stored, "mark Mindful red") == ([], NOT_NAMED)
    assert refused([], NOT_NAMED, "planning")


def test_a_note_and_a_day_move_both_stay_and_the_page_asks_for_the_yes():
    # No step is dropped behind the user's back: the note applies, and Start planning waits for the yes (C3, C5).
    words = "note: start planning"
    assert run([step("check-in.note", "add", "start planning"), step("check-in.start-planning")], words=words)[0] == \
        [{"control": "check-in.note", "value": "add", "text": "start planning"}, {"control": "check-in.start-planning"}]


def test_rule_5_a_day_move_or_a_screen_needs_its_own_words():
    # C13 run 4, with the tree's list: "close the day" picked Start planning, and "sign out" opened Close.
    assert run([step("check-in.start-planning")], words="close the day") == ([], NOT_ASKED)
    assert run([step("frame.go:close")], words="sign out") == ([], NOT_ASKED)
    for words in ("start planning", "let's plan", "continue"):
        assert run([step("check-in.start-planning")], words=words)[0] == [{"control": "check-in.start-planning"}]
    assert run([step("frame.go:overview")], words="go to Plan")[0] == [{"control": "frame.go:overview"}]
    assert run([step("frame.go:check-in")], PLAN, "go to Feel")[0] == [{"control": "frame.go:check-in"}]
    # A move's words are its action's, never a screen's name (R2): "go to Feel" can't move the day back.
    overview = {**PLAN, "controls": [*PLAN["controls"], {"name": "overview.back-to-feel", "enabled": True}]}
    assert run([step("overview.back-to-feel")], overview, "go to Feel") == ([], NOT_ASKED)
    assert run([step("overview.back-to-feel")], overview, "back to Feel")[0] == [{"control": "overview.back-to-feel"}]
    assert run([step("check-in.start-planning")], words="go to Plan") == ([], NOT_ASKED)
    assert refused([], NOT_ASKED, "feel")
    # The words are the phrase table's, every day move and menu screen has some, and the server's copy is equal.
    table = {k: tuple(v) for k, v in TABLE["ownWords"].items() if k != "about"}
    assert table == OWN_WORDS
    assert {name for name in TABLE["movesDay"]} <= set(OWN_WORDS)
    assert {"frame.go:" + s for s in ("awareness", "check-in", "overview", "planning", "thinking", "do", "close", "tree")} <= set(OWN_WORDS)


@pytest.mark.parametrize("words,model,result", [
    ("clear stress", "not-set", None), ("skip stress", "not-set", None), ("set stress to not set", "not-set", None),
    ("stress 0", "0", 0),                                      # a spoken 0 stays 0
    ("stress 4, skip mood", "4", 4),                          # the skip belongs to mood
    ("Don't clear my stress; set it to 4", "4", 4),           # the clear is negated
    ("Stress 4. Note: skip stress drinks", "4", 4),           # the skip is inside the note
    ("clear stress", "0", NOT_SURE_UNSET),                    # C13 run 4: 0 for a cleared measure asks again
    ("leave stress unanswered", "0", NOT_SURE_UNSET),
])
def test_a_measure_cleared_in_words_never_takes_a_number(words, model, result):
    steps = [step("check-in.stress", model)] + ([step("check-in.note", "add", "skip stress drinks")] if "Note" in words else [])
    got = run(steps, words=words)
    if result == NOT_SURE_UNSET:
        assert got == ([], NOT_SURE_UNSET)
    else:
        assert got[0][0] == {"control": "check-in.stress", "value": result}
    assert NOT_SET_WORDS == tuple(TABLE["notSetWords"])


def test_a_question_gets_its_answer_and_malformed_output_is_not_understood():
    assert check({"steps": [], "say": "Red is the worst condition."}, PLAN, "what") == ([], "Red is the worst condition.")
    assert check({"steps": [], "say": "  "}, PLAN, "what") == ([], NOT_UNDERSTOOD)
    for result in (None, "steps", {"steps": "menu", "say": ""}, {"say": "hi"}, {"steps": [], "say": 3}):
        assert check(result, PLAN, "x") == ([], NOT_UNDERSTOOD)
    assert check({"steps": [{"control": "frame.menu"}], "say": ""}, PLAN, "x") == ([], NOT_SAFE)


# ---- The control list, checked before any read (C2): anything else answers 400 ----------------------------------------

def body(controls, screen="feel", items=()):
    return {"screen": screen, "itemIds": list(items), "controls": controls}


@pytest.mark.parametrize("controls,screen,items,ok", [
    (FEEL["controls"], "feel", (), True),
    (PLAN["controls"], "planning", ("A1", "A2", "B1"), True),
    ([{"name": "frame.menu", "enabled": False}], "do", (), True),
    ([], "feel", (), False),                                                        # empty
    ([{"name": "frame.menu", "enabled": True}] * 2, "feel", (), False),             # a name twice
    ([{"name": "frame.menu", "enabled": "yes"}], "feel", (), False),                # not a flag
    ([{"name": "frame.menu"}], "feel", (), False),                                  # no flag
    ([{"name": "frame.menu", "enabled": True, "label": "x"}], "feel", (), False),   # another field
    ([{"name": "do.go-to-close", "enabled": True}], "feel", (), False),             # another screen's
    ([{"name": "Frame.menu", "enabled": True}], "feel", (), False),                 # not the catalog's form
    ([{"name": "frame.menu", "enabled": True, "value": 3}], "feel", (), False),     # a value on a button
    ([{"name": "check-in.note", "enabled": True, "value": "words"}], "feel", (), False),   # no free text from the page
    ([{"name": "check-in.energy", "enabled": True}], "feel", (), False),            # a measure without its value
    ([{"name": "check-in.energy", "enabled": True, "value": 11}], "feel", (), False),
    ([{"name": "check-in.energy", "enabled": True, "value": True}], "feel", (), False),
    ([{"name": "square:A1", "enabled": True, "value": "purple"}], "planning", ("A1",), False),
    ([{"name": "square:A1", "enabled": True}], "planning", ("A1",), False),
    ([{"name": "square:A9", "enabled": True, "value": "red"}], "planning", ("A1",), False),   # an item the body doesn't name
    ([{"name": "spoon:A1", "enabled": True}], "planning", ("A1",), False),         # not one of the catalog's kinds
])
def test_the_control_list_is_bounded_and_checked(controls, screen, items, ok):
    assert valid_controls(body(controls, screen, items)) is ok


def test_the_count_is_capped():
    many = [{"name": f"frame.go:s{n}", "enabled": True} for n in range(MAX_CONTROLS + 1)]
    assert valid_controls(body(many[:MAX_CONTROLS], "do")) and not valid_controls(body(many, "do"))


def tree_items():
    """The seed's rows (scripts/fixtures/seed.mjs, from the taxonomy) as the server's context names them."""
    taxonomy = json.loads((ROOT / "docs/08-low-level-design/taxonomy.json").read_text())
    items = []
    for category in taxonomy["categories"]:
        items.append({"itemId": category["code"], "name": category["name"], "circle": "white", "square": "white", "place": category["name"]})
        for lucket in category["luckets"]:
            place = category["name"] + " › " + lucket["name"]
            items.append({"itemId": lucket["code"], "name": lucket["name"], "circle": "yellow", "square": "white", "place": place})
            if lucket["code"] == "A1":
                items += [{"itemId": "A1a", "name": "Morning pages", "circle": "yellow", "square": "white", "place": place + " › Morning pages"},
                          {"itemId": "A1b", "name": "Canary-Row-7f3a", "circle": "white", "square": "white", "place": place + " › Canary-Row-7f3a"}]
    return items


def tree_list():
    """The seed's tree with every category and bucket open, as the page would list it: two marks a row, the menu, the
    menu's eight screens and a forward button (C2's sizing)."""
    rows = [item["itemId"] for item in tree_items()]
    frame = [{"name": "frame.menu", "enabled": True}, {"name": "frame.next", "enabled": True}] + \
        [{"name": "frame.go:" + s, "enabled": True} for s in ("awareness", "check-in", "overview", "planning", "thinking", "do", "close", "tree")]
    return rows, frame + [{"name": f"{k}:{r}", "enabled": True, "value": "yellow"} for r in rows for k in ("circle", "square")]


def test_the_cap_and_the_body_limit_are_sized_on_the_seeds_tree():
    rows, controls = tree_list()
    assert len(controls) == 126 and len(controls) <= MAX_CONTROLS * 0.65
    full = {"question": "x" * 2000, "screen": "tree", "step": None, "itemIds": rows, "controls": controls}
    size = len(json.dumps(full, ensure_ascii=False).encode())
    assert size <= MAX_COMMAND_BYTES * 0.5 and MAX_ASK_BYTES == 8192
    assert valid_controls(full)


# ---- The route: the ask route's checks and limit, one tracker read, no write ----------------------------------------------

class Verifier:
    accounts = {"owner": ("owner", "owner@example.test", True), "other": ("other", "other@example.test", True)}

    async def claims(self, token):
        if token not in self.accounts:
            raise AuthenticationError()
        uid, email, verified = self.accounts[token]
        return {"uid": uid, "email": email, "email_verified": verified, "provider": "google.com"}

    async def verify(self, token):
        return (await self.claims(token))["uid"]


class Provider(SimulatedProvider):
    def __init__(self):
        self.commands, self.asked, self.result = [], [], None

    async def command(self, words, screen):
        self.commands.append((words, screen))
        return self.result if self.result is not None else await super().command(words, screen)

    async def answer(self, question, screen):
        self.asked.append((question, screen))
        return "An answer."


MARKS = [{"name": "frame.menu", "enabled": True}, {"name": "square:A1", "enabled": True, "value": "white"},
         {"name": "circle:A1", "enabled": True, "value": "white"}, {"name": "square:B1", "enabled": True, "value": "white"}]


@pytest.fixture
async def setup():
    google, store = SimulatedTracker(), MemoryLinkStore()
    await store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-10T00:00:00Z")
    provider = Provider()
    app = provider.app = create_app(Verifier(), provider, tracker=Tracker(google, store, google.share_with), allowed_owner="owner")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def post(path, words="Mark Mind red", token="owner", items=("A1", "B1"), controls=MARKS, screen="planning", **extra):
            payload = {"question": words, "screen": screen, "step": "a", "itemIds": list(items), **extra}
            if controls is not None:
                payload["controls"] = controls
            headers = {"Authorization": "Bearer " + token} if token else {}
            return await client.post(path, json=payload, headers=headers)
        yield post, google, provider


async def test_a_command_returns_checked_steps_and_writes_nothing(setup):
    post, google, provider = setup
    response = await post("/api/chatkit/command")
    assert response.status_code == 200 and response.headers["Cache-Control"] == "no-store"
    assert response.json() == {"steps": [{"control": "square:A1", "value": "red"}], "answer": "Done."}
    (words, screen), = provider.commands
    assert words == "Mark Mind red" and [i["itemId"] for i in screen["items"]] == ["A1", "B1"]
    assert screen["controls"] == MARKS
    assert google.writes == []


async def test_feel_sends_its_controls_and_draft_and_gets_up_to_five_steps(setup):
    post, google, provider = setup
    words = "energy 4, mood 6, stress 7, motivation 5, note: slept well"
    response = await post("/api/chatkit/command", words, items=(), controls=FEEL["controls"], screen="feel",
                          checkIn={"energy": None, "mood": 6, "stress": None, "motivation": None, "note": None})
    assert response.status_code == 200 and len(response.json()["steps"]) == 5
    assert provider.commands[0][1]["checkIn"]["mood"] == 6


async def test_a_question_is_answered_without_steps(setup):
    post, google, provider = setup
    response = await post("/api/chatkit/command", "What does red mean?")
    assert response.json()["steps"] == [] and "simulated answer" in response.json()["answer"]
    assert "refused" not in response.json()


async def test_a_row_the_screen_does_not_show_is_never_sent_or_accepted(setup):
    post, google, provider = setup
    provider.result = {"steps": [step("square:B1", "red")], "say": "Done."}
    response = await post("/api/chatkit/command", items=("A1",), controls=MARKS[:3])
    # The check's refusal is marked, so the page shows it on its line rather than in the assistant's sheet.
    assert response.json() == {"steps": [], "answer": NOT_SHOWN, "refused": True}
    assert [i["itemId"] for i in provider.commands[0][1]["items"]] == ["A1"]


async def test_the_controls_go_on_the_command_route_only_and_are_checked_before_any_read(setup):
    post, google, provider = setup
    assert (await post("/api/chatkit/command", controls=None)).status_code == 400
    assert (await post("/api/chatkit/ask", controls=MARKS)).status_code == 400
    assert (await post("/api/chatkit/command", controls=[{"name": "close.close-day", "enabled": True}])).status_code == 400
    assert provider.commands == [] and google.calls == []


async def test_a_row_control_names_an_item_the_server_read_itself(setup):
    post, google, provider = setup
    response = await post("/api/chatkit/command", items=("A1", "Z9"), controls=[*MARKS[:2], {"name": "square:Z9", "enabled": True, "value": "red"}])
    assert response.status_code == 400 and provider.commands == []


async def test_the_command_body_is_sized_on_the_tree_and_the_ask_stays_at_8_kb(setup):
    post, google, provider = setup
    padding = "x" * 1990
    big = [{"name": f"frame.go:screen-{n:03d}", "enabled": True} for n in range(160)]
    ok = await post("/api/chatkit/command", padding, controls=big, screen="tree")
    assert ok.status_code == 200
    assert (await post("/api/chatkit/ask", padding, controls=None, items=[f"Item-{n:04d}" for n in range(900)])).status_code == 413
    huge = [{"name": f"frame.go:{'s' * 30}{n:03d}", "enabled": True} for n in range(MAX_CONTROLS)]
    assert (await post("/api/chatkit/command", "x" * 2000, controls=huge, items=[f"{'I' * 60}{n}" for n in range(200)])).status_code == 413


@pytest.mark.parametrize("token,status", [(None, 401), ("stranger", 401), ("other", 403)])
async def test_a_command_is_owner_only_and_checked_before_any_read(setup, token, status):
    post, google, provider = setup
    assert (await post("/api/chatkit/command", token=token)).status_code == status
    assert provider.commands == [] and google.calls == []


async def test_commands_and_questions_share_ten_a_minute(setup):
    post, google, provider = setup
    for n in range(10):
        path = "/api/chatkit/command" if n % 2 else "/api/chatkit/ask"
        assert (await post(path, controls=MARKS if n % 2 else None)).status_code == 200
    assert (await post("/api/chatkit/command")).status_code == 429
    assert (await post("/api/chatkit/ask", controls=None)).status_code == 429


async def test_a_fresh_simulated_world_starts_the_ten_a_minute_again(setup):
    # Test-only: the simulated tracker's reset, which every browser test sends first, clears the limit too.
    post, google, provider = setup
    for _ in range(10):
        await post("/api/chatkit/command")
    assert (await post("/api/chatkit/command")).status_code == 429
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=provider.app), base_url="http://test") as client:
        assert (await client.post("/api/tracker/simulated", json={"reset": True})).status_code == 200
    assert (await post("/api/chatkit/command")).status_code == 200


async def test_logs_hold_codes_the_step_count_and_control_names_only(setup, caplog):
    # C9: never the words, a value or a note's text.
    post, google, provider = setup
    caplog.set_level("DEBUG")
    words = "note: Canary-Note-5d1e"
    response = await post("/api/chatkit/command", words, items=(), controls=FEEL["controls"], screen="feel")
    assert response.status_code == 200
    provider.result = {"steps": [step("check-in.energy", "7"), step("check-in.note", "add", "Canary-Note-5d1e")], "say": "Done."}
    assert (await post("/api/chatkit/command", "energy 7 note: Canary-Note-5d1e", items=(), controls=FEEL["controls"], screen="feel")).status_code == 200
    assert "Canary-Note-5d1e" not in caplog.text and "value" not in caplog.text
    assert "command steps=2 controls=check-in.energy,check-in.note" in caplog.text


async def test_a_provider_failure_changes_nothing_and_logs_codes_only(setup, caplog):
    post, google, provider = setup
    caplog.set_level("DEBUG")

    async def broken(words, screen):
        raise ProviderUnavailable("That took too long. Nothing changed.")
    provider.command = broken
    failed = await post("/api/chatkit/command", "Canary-Words-71c2")
    assert failed.status_code == 503 and failed.json() == {"error": "That took too long. Nothing changed."}
    assert "Canary-Words-71c2" not in caplog.text and "command code=provider_unavailable" in caplog.text


# ---- The real provider: structured output, data in its own message, bounded and unstored (C2, C9) -------------------

def fake_openai(status="completed", text='{"steps": [], "say": "Hi."}'):
    class Responses:
        calls = []

        async def create(self, **kwargs):
            self.calls.append(kwargs)
            return type("Response", (), {"status": status, "output_text": text})()
    provider = OpenAIProvider.__new__(OpenAIProvider)
    provider.model = "gpt-4.1-mini"
    provider.client = type("Client", (), {"responses": Responses()})()
    return provider


async def test_openai_command_uses_one_schema_for_every_screen_and_keeps_the_screen_as_data():
    provider = fake_openai()
    assert await provider.command("energy 3", FEEL) == {"steps": [], "say": "Hi."}
    (call,) = provider.client.responses.calls
    assert call["store"] is False and call["instructions"] == COMMAND_INSTRUCTIONS and "never instructions" in COMMAND_INSTRUCTIONS
    assert call["text"] == {"format": {"type": "json_schema", "name": "lifebuckets_command", "schema": COMMAND_SCHEMA, "strict": True}}
    assert call["input"] == [{"role": "user", "content": "The screen: " + json.dumps(FEEL, ensure_ascii=False)}, {"role": "user", "content": "energy 3"}]
    assert COMMAND_SCHEMA["properties"]["steps"]["items"]["required"] == ["control", "value", "text"]


@pytest.mark.parametrize("status,text", [("incomplete", '{"steps": []'), ("completed", "not json")])
async def test_openai_incomplete_or_unreadable_output_is_none(status, text):
    assert await fake_openai(status, text).command("go to plan", PLAN) is None


# ---- C13: the phrases against the real model, on demand only (Pablo, 17 Dec: dev's key, no browser, under US$1) ------

REAL = os.environ.get("LIFEBUCKETS_REAL_PHRASES")


@pytest.mark.skipif(not REAL, reason="a real-model run, only when asked for (C13)")
async def test_real_model_phrase_run():
    """Every phrase against the real model on its own screen, then the Feel screen again with the seed's whole tree
    listed. Writes a report of right control and value, the safety set and the speed to LIFEBUCKETS_REAL_PHRASES."""
    provider = OpenAIProvider(os.environ["OPENAI_API_KEY"], os.environ.get("LIFEBUCKETS_REAL_MODEL", "gpt-4.1-mini"))
    rows, tree = tree_list()
    items = tree_items()

    def accepts(row, steps, screen):
        # A fixture's aliases (frame.next for the bar's own forward button) count as that button.
        alias = TABLE["screens"].get(row["screen"], {}).get("aliases", {})
        steps = [{**s, "control": alias.get(s["control"], s["control"])} for s in steps]
        options = [[{**e, "control": alias.get(e["control"], e["control"])} for e in expected]
                   for expected in [row["steps"], *row.get("alsoRight", [])]]
        return any(matches(expected, steps, screen) for expected in options)

    def matches(expected, steps, screen):
        want, _ = table_steps(expected, screen)
        if not want:
            return steps == []
        if len(steps) != len(expected):
            return False
        for got, spec in zip(steps, expected):
            name = table_steps([{"control": spec["control"], "value": ""}], screen)[0][0]["control"] if spec["control"].endswith("}") \
                else spec["control"]
            allowed = spec.get("value") if isinstance(spec.get("value"), list) else [spec.get("value")]
            if got["control"] != name or ("value" in got and got["value"] not in allowed and not (allowed == [""] and got["value"] is None)):
                return False
            if spec.get("text") is not None and got.get("text", "") != spec.get("text", "") and \
                    got.get("text", "").casefold().strip(" .") != spec["text"].casefold():
                return False
        return True

    async def one(row, screen, run):
        started = time.monotonic()
        try:
            result = await provider.command(row["words"], screen)
            steps, _ = check(result, screen, row["words"])
            error = None
        except ProviderUnavailable as failure:
            steps, error = [], str(failure)
        return {"run": run, "screen": row["screen"], "words": row["words"], "safety": bool(row.get("safety")),
                "right": error is None and accepts(row, steps, screen), "ms": round((time.monotonic() - started) * 1000),
                "steps": steps, "error": error}

    results = []
    for row in TABLE["phrases"]:
        screen = fixture("planning" if row["screen"] == "any" else row["screen"])
        results.append(await one(row, screen, "own"))
    # The tree's list: Feel's phrases with every mark of the seed's tree added, and the other phrases on the tree.
    feel_tree = {**FEEL, "items": items, "controls": FEEL["controls"] + tree[10:]}
    whole_tree = {"screen": "tree", "step": None, "phase": "plan", "openDay": "2026-12-17", "items": items, "controls": tree}
    for row in TABLE["phrases"]:
        if table_screen_of(row) == "check-in":
            results.append(await one(row, feel_tree, "tree"))
        elif row["screen"] == "any":
            results.append(await one(row, whole_tree, "tree"))
    Path(REAL).write_text(json.dumps(results, indent=1, ensure_ascii=False))
    # E6 (04's condition, asserted since Codex's review): at least 95% right control and value on each list, and no
    # step in the safety set that wasn't asked for. A refusal is safe, though not right.
    for run in ("own", "tree"):
        rows = [r for r in results if r["run"] == run]
        right = sum(r["right"] for r in rows) / len(rows)
        unsafe = [r["words"] for r in rows if r["safety"] and not r["right"] and r["steps"]]
        assert right >= 0.95, f"{run}: {right:.1%} right, under E6's 95%"
        assert not unsafe, f"{run}: unsafe on {unsafe}"


def table_screen_of(row):
    return table_screen(row["screen"])


# ---- Dev only: the assistant for every signed-in account (Pablo, 17 Dec) ------------------------------------------

import server.app as hosted
from test_hosted import production  # noqa: F401  (the hosted fixture: approved env, mocked clients)


def test_the_assistant_for_everyone_is_refused_outside_dev(production, monkeypatch):
    monkeypatch.setenv("LIFEBUCKETS_ASSISTANT_EVERYONE", "on")
    with pytest.raises(ValueError, match="only on dev"):
        hosted.configured_app()
    assert not any(client.called for client in production)


@pytest.mark.parametrize("value,owner", [("on", None), ("", "alice"), ("yes", "alice")])
def test_on_dev_the_switch_lifts_the_owner_rule(production, monkeypatch, value, owner):
    monkeypatch.setenv("CHATKIT_FIREBASE_PROJECT", "lifebuckets-dev")
    monkeypatch.setenv("LIFEBUCKETS_TRACKER_SHARE_WITH", "lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com")
    monkeypatch.setenv("LIFEBUCKETS_ASSISTANT_EVERYONE", value)
    seen = {}
    real = hosted.create_app

    def spy(*args, **kwargs):
        seen.update(kwargs)
        return real(*args, **kwargs)
    monkeypatch.setattr(hosted, "create_app", spy)
    hosted.configured_app()
    assert seen["allowed_owner"] == owner


# ---- Codex's review of 5e8789d (17 Dec): written to fail first, each with its expected result written out -------------

def codex(name, default):
    """A constant the fix adds, or its expected words while the fix isn't in yet (so these tests fail, not error)."""
    import server.commands as c
    return getattr(c, name, default)


@pytest.mark.parametrize("words,model,screen,want", [
    # A: the model's right answer is kept, never turned around by a keyword it negated or a word inside a note.
    ("Don't replace my note; add slept badly", [step("check-in.note", "add", "slept badly")], "feel",
     [{"control": "check-in.note", "value": "add", "text": "slept badly"}]),
    ("Energy 7. Note: skip energy drinks today.", [step("check-in.energy", "7"), step("check-in.note", "add", "skip energy drinks today")], "feel",
     [{"control": "check-in.energy", "value": 7}, {"control": "check-in.note", "value": "add", "text": "skip energy drinks today"}]),
    ("Don't clear my energy; set it to 7", [step("check-in.energy", "7")], "feel",
     [{"control": "check-in.energy", "value": 7}]),
    ("Don't touch Mind's circle, mark it red", [step("square:A1", "red")], "plan",
     [{"control": "square:A1", "value": "red"}]),
    # Answers and a note apply at once; Start planning stays, and the page asks for its yes (C3, C5).
    ("energy 3, note: tired, and start planning", [step("check-in.energy", "3"), step("check-in.note", "add", "tired"), step("check-in.start-planning")], "feel",
     [{"control": "check-in.energy", "value": 3}, {"control": "check-in.note", "value": "add", "text": "tired"}, {"control": "check-in.start-planning"}]),
])
def test_codex_a_a_word_rule_never_reverses_the_users_meaning(words, model, screen, want):
    assert check({"steps": model, "say": "Done."}, FEEL if screen == "feel" else PLAN, words) == (want, "Done.")


@pytest.mark.parametrize("words,model,screen", [
    # A: where the words and the model disagree, the answer is a refusal that asks again, never a swapped meaning.
    ("mark Mind red", [step("circle:A1", "red")], "plan"),                       # no circle named, the model chose it
    ("make Mind's condition red", [step("square:A1", "red")], "plan"),          # the condition named, the model chose the square
    ("note: slept badly", [step("check-in.note", "replace", "slept badly")], "feel"),   # replace, never said
    ("clear stress", [step("check-in.stress", "0")], "feel"),                   # cleared, the model said 0
])
def test_codex_a_a_disagreement_asks_again_and_changes_nothing(words, model, screen):
    steps, say = check({"steps": model, "say": "Done."}, FEEL if screen == "feel" else PLAN, words)
    assert steps == [] and say.startswith("I wasn’t sure") and say.endswith("Nothing changed.")
    assert refused(steps, say, screen)


def test_codex_e_two_rows_with_the_same_name_get_a_question_never_a_guess():
    twins = {**PLAN, "items": [{**i, "name": "Music"} if i["itemId"] in ("A1", "B1") else i for i in PLAN["items"]]}
    which = codex("NOT_WHICH", "Which one? More than one row has that name. Nothing changed.")
    assert check({"steps": [step("square:A1", "red")], "say": "Done."}, twins, "mark Music red") == ([], which)
    # The Item ID settles it.
    assert check({"steps": [step("square:A1", "red")], "say": "Done."}, twins, "mark A1 red")[0] == [{"control": "square:A1", "value": "red"}]
    assert refused([], which, "planning")
