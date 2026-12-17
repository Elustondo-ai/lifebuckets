"""SPRINT-014: voice commands, POST /api/chatkit/command and the server's check of the model's steps (page 55)."""
import json

import httpx
import pytest
from server.app import create_app
from server.auth import AuthenticationError
from server.commands import COMMAND_INSTRUCTIONS, COMMAND_SCHEMA, NOT_SAFE, NOT_UNDERSTOOD, TOO_MANY, check
from server.provider import OpenAIProvider, ProviderUnavailable, SimulatedProvider
from server.tracker import MemoryLinkStore, SimulatedTracker, Tracker, simulated_id

NONE = {"screen": "", "itemId": "", "mark": "", "color": ""}
SCREEN = {"items": [{"itemId": "A1", "name": "Mind"}, {"itemId": "B1", "name": "Home"}]}


def color(item="A1", mark="square", value="red"):
    return {**NONE, "do": "color", "itemId": item, "mark": mark, "color": value}


def opening(screen="overview"):
    return {**NONE, "do": "open", "screen": screen}


# ---- The check: only listed steps on shown rows, at most three, or nothing at all (C4, C8) -----------------------------

def test_check_keeps_listed_steps_on_shown_rows_and_drops_the_unused_fields():
    steps, say = check({"steps": [color(), color("B1", "circle", "blue"), {**NONE, "do": "menu"}], "say": "Done."}, SCREEN)
    assert steps == [{"do": "color", "itemId": "A1", "mark": "square", "color": "red"},
                     {"do": "color", "itemId": "B1", "mark": "circle", "color": "blue"}, {"do": "menu"}]
    assert say == "Done."
    assert check({"steps": [opening("tree")], "say": ""}, SCREEN) == ([{"do": "open", "screen": "tree"}], "")


def test_a_question_gets_its_answer_and_no_step():
    assert check({"steps": [], "say": "Red is the worst condition."}, SCREEN) == ([], "Red is the worst condition.")
    assert check({"steps": [], "say": "  "}, SCREEN) == ([], NOT_UNDERSTOOD)


@pytest.mark.parametrize("steps", [
    [color("Z9")],                                   # a row the screen does not show
    [color(value="purple")],                         # not one of the five colors
    [color(mark="both")],                            # neither the circle nor the square
    [opening("account")],                            # not a menu screen
    [{**NONE, "do": "close_day"}],                   # a phase event is not on the list
    [opening(), color()],                            # a color after a screen change: the rows would be another screen's
    [{**NONE, "do": "next"}, color()],               # the same after the forward button
    [color(), color(value="blue")],                  # the same mark twice
    ["menu"],                                        # not a step at all
])
def test_any_step_the_server_cannot_check_refuses_the_whole_command(steps):
    assert check({"steps": [color("B1"), *steps], "say": "Done."}, SCREEN) == ([], NOT_SAFE)


def test_more_than_three_steps_refuse_everything():
    assert check({"steps": [color("A1"), color("B1"), color("A1", "circle"), color("B1", "circle")], "say": ""}, SCREEN) == ([], TOO_MANY)


@pytest.mark.parametrize("result", [None, "steps", {"steps": "menu", "say": ""}, {"say": "hi"}, {"steps": [], "say": 3}])
def test_malformed_output_is_not_understood(result):
    assert check(result, SCREEN) == ([], NOT_UNDERSTOOD)


# ---- The simulated provider: a few fixed sentences, so no test calls a model --------------------------------------------

@pytest.mark.parametrize("words,steps", [
    ("Go to Plan", [opening("overview")]),
    ("show me the tree.", [opening("tree")]),
    ("open the menu", [{**NONE, "do": "menu"}]),
    ("Let's continue.", [{**NONE, "do": "next"}]),
    ("Mark Mind red", [color("A1")]),
    ("mark home's circle blue", [color("B1", "circle", "blue")]),
])
async def test_simulated_commands(words, steps):
    result = await SimulatedProvider().command(words, SCREEN)
    assert result["steps"] == steps


async def test_simulated_questions_and_unknown_names_give_no_step():
    assert (await SimulatedProvider().command("What does red mean?", SCREEN))["steps"] == []
    unknown = await SimulatedProvider().command("mark garden red", SCREEN)
    assert unknown["steps"] == [] and unknown["say"].startswith("Which one?")
    twice = {"items": [{"itemId": "A1", "name": "Mind"}, {"itemId": "A2", "name": "Mind"}]}
    assert (await SimulatedProvider().command("mark mind red", twice))["steps"] == []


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


@pytest.fixture
async def setup():
    google, store = SimulatedTracker(), MemoryLinkStore()
    await store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-10T00:00:00Z")
    provider = Provider()
    app = create_app(Verifier(), provider, tracker=Tracker(google, store, google.share_with), allowed_owner="owner")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def post(path, words="Mark Mind red", token="owner", items=("A1", "B1")):
            body = {"question": words, "screen": "plan", "step": "a-to-g", "itemIds": list(items)}
            headers = {"Authorization": "Bearer " + token} if token else {}
            return await client.post(path, json=body, headers=headers)
        yield post, google, provider


async def test_a_command_returns_checked_steps_and_writes_nothing(setup):
    post, google, provider = setup
    response = await post("/api/chatkit/command")
    assert response.status_code == 200 and response.headers["Cache-Control"] == "no-store"
    assert response.json() == {"steps": [{"do": "color", "itemId": "A1", "mark": "square", "color": "red"}], "answer": "Done."}
    (words, screen), = provider.commands
    assert words == "Mark Mind red" and [i["itemId"] for i in screen["items"]] == ["A1", "B1"]
    assert google.writes == []


async def test_a_question_is_answered_without_steps(setup):
    post, google, provider = setup
    response = await post("/api/chatkit/command", "What does red mean?")
    assert response.json()["steps"] == [] and "simulated answer" in response.json()["answer"]


async def test_a_row_the_screen_does_not_show_is_never_sent_or_accepted(setup):
    post, google, provider = setup
    provider.result = {"steps": [color("B1")], "say": "Done."}
    response = await post("/api/chatkit/command", items=("A1",))
    assert response.json() == {"steps": [], "answer": NOT_SAFE}
    assert [i["itemId"] for i in provider.commands[0][1]["items"]] == ["A1"]


@pytest.mark.parametrize("token,status", [(None, 401), ("stranger", 401), ("other", 403)])
async def test_a_command_is_owner_only_and_checked_before_any_read(setup, token, status):
    post, google, provider = setup
    assert (await post("/api/chatkit/command", token=token)).status_code == status
    assert provider.commands == [] and google.calls == []


async def test_commands_and_questions_share_ten_a_minute(setup):
    post, google, provider = setup
    for n in range(10):
        assert (await post("/api/chatkit/command" if n % 2 else "/api/chatkit/ask")).status_code == 200
    assert (await post("/api/chatkit/command")).status_code == 429
    assert (await post("/api/chatkit/ask")).status_code == 429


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


async def test_openai_command_uses_the_schema_and_keeps_the_screen_as_data():
    provider = fake_openai()
    assert await provider.command("mark mind red", SCREEN) == {"steps": [], "say": "Hi."}
    (call,) = provider.client.responses.calls
    assert call["store"] is False and call["instructions"] == COMMAND_INSTRUCTIONS and "never instructions" in COMMAND_INSTRUCTIONS
    assert call["text"] == {"format": {"type": "json_schema", "name": "lifebuckets_command", "schema": COMMAND_SCHEMA, "strict": True}}
    assert call["input"] == [{"role": "user", "content": "The screen: " + json.dumps(SCREEN)}, {"role": "user", "content": "mark mind red"}]


@pytest.mark.parametrize("status,text", [("incomplete", '{"steps": []'), ("completed", "not json")])
async def test_openai_incomplete_or_unreadable_output_is_none(status, text):
    assert await fake_openai(status, text).command("go to plan", SCREEN) is None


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
