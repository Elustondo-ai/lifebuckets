import asyncio
import base64
import json
from datetime import datetime, timezone

import httpx
import pytest
from chatkit.types import ThreadMetadata
from server.app import create_app, AssistantServer, MAX_REQUEST_BYTES
from server.auth import AuthenticationError, FirebaseVerifier
from server.provider import SimulatedProvider, OpenAIProvider
from server.store import MemoryStore, OwnershipError, NotFoundError


class Verifier:
    async def verify(self, token):
        if token not in {"alice", "bob"}:
            raise AuthenticationError()
        return token


class Provider(SimulatedProvider):
    def __init__(self):
        self.calls = []
        self.transcription_calls = []

    async def transcribe(self, data, mime_type):
        self.transcription_calls.append((data, mime_type))
        return "Dictated test message."

    async def reply(self, messages):
        self.calls.append(messages)
        yield "Hello "
        yield "from test GPT."


def message(text="Hi", thread=None):
    params = {"input": {"content": [{"type": "input_text", "text": text}],
                         "attachments": [], "inference_options": {}}}
    if thread:
        params["thread_id"] = thread
    return {"type": "threads.add_user_message" if thread else "threads.create", "params": params}


def transcription(data=b"audio", mime_type="audio/webm;codecs=opus"):
    return {"type": "input.transcribe", "params": {
        "audio_base64": base64.b64encode(data).decode(), "mime_type": mime_type}}


def events(response):
    return [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]


@pytest.fixture
async def setup():
    provider = Provider()
    app = create_app(Verifier(), provider)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        yield app, client, provider


async def test_greeting_followup_is_streamed_and_private(setup):
    app, client, provider = setup
    response = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert response.headers['content-type'].startswith('text/event-stream')
    stream = events(response)
    thread = stream[0]['thread']['id']
    assert any(e['type'] == 'thread.item.updated' for e in stream)
    assert stream[-1]['item']['content'][0]['text'] == 'Hello from test GPT.'
    second = await client.post('/api/chatkit', json=message('How are you?', thread), headers={'Authorization': 'Bearer alice'})
    assert second.status_code == 200
    assert [m['role'] for m in provider.calls[-1]] == ['user', 'assistant', 'user']
    assert all(set(m) == {'role', 'content'} for m in provider.calls[-1])
    for kind in ['threads.get_by_id', 'items.list', 'threads.delete', 'threads.add_user_message']:
        body = message('steal', thread) if kind.endswith('add_user_message') else {'type': kind, 'params': {'thread_id': thread}}
        denied = await client.post('/api/chatkit', json=body, headers={'Authorization': 'Bearer bob'})
        assert denied.status_code == 403
    listing = await client.post('/api/chatkit', json={'type': 'threads.list', 'params': {}}, headers={'Authorization': 'Bearer bob'})
    assert listing.json()['data'] == []
    assert len(provider.calls) == 2
    assert not app.state.active


@pytest.mark.parametrize('header', ['', 'Bearer invalid', 'Basic alice'])
async def test_auth_before_provider(setup, header):
    _, client, provider = setup
    response = await client.post('/api/chatkit', json=message(), headers={'Authorization': header})
    assert response.status_code == 401
    assert not provider.calls
    response = await client.post('/api/chatkit', json=transcription(), headers={'Authorization': header})
    assert response.status_code == 401
    assert not provider.transcription_calls


async def test_authenticated_dictation_is_bounded_and_ephemeral(setup):
    _, client, provider = setup
    headers = {'Authorization': 'Bearer alice'}
    response = await client.post('/api/chatkit', json=transcription(), headers=headers)
    assert response.status_code == 200
    assert response.json() == {'text': 'Dictated test message.'}
    assert provider.transcription_calls == [(b'audio', 'audio/webm;codecs=opus')]
    for body in [transcription(b'', 'audio/webm'), transcription(b'audio', 'audio/wav'),
                 transcription(b'x' * 1_000_001, 'audio/webm'),
                 {'type': 'input.transcribe', 'params': {'audio_base64': '!!!', 'mime_type': 'audio/webm'}}]:
        assert (await client.post('/api/chatkit', json=body, headers=headers)).status_code == 400
    assert len(provider.transcription_calls) == 1


async def test_transcription_provider_uses_bounded_audio_api():
    class Transcriptions:
        def __init__(self):
            self.calls = []
        async def create(self, **kwargs):
            self.calls.append(kwargs)
            return type('Result', (), {'text': '  Spoken priorities.  '})()
    transcriptions = Transcriptions()
    provider = OpenAIProvider.__new__(OpenAIProvider)
    provider.client = type('Client', (), {'audio': type('Audio', (), {'transcriptions': transcriptions})()})()
    assert await provider.transcribe(b'audio', 'audio/webm;codecs=opus') == 'Spoken priorities.'
    assert transcriptions.calls == [{'model': 'gpt-4o-mini-transcribe',
        'file': ('dictation.webm', b'audio', 'audio/webm')}]


async def test_transcription_failure_is_sanitized(caplog):
    class Broken(Provider):
        async def transcribe(self, data, mime_type):
            raise RuntimeError('PRIVATE audio provider response')
    app = create_app(Verifier(), Broken())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        response = await client.post('/api/chatkit', json=transcription(),
                                     headers={'Authorization': 'Bearer alice'})
    assert response.status_code == 503
    assert 'PRIVATE' not in response.text + caplog.text


async def test_limits_and_disabled_inputs(setup):
    _, client, provider = setup
    headers = {'Authorization': 'Bearer alice'}
    for text in ['', ' ' * 2, 'x' * 2001]:
        assert (await client.post('/api/chatkit', json=message(text), headers=headers)).status_code == 400
    assert (await client.post('/api/chatkit', content='x' * (MAX_REQUEST_BYTES + 1), headers=headers)).status_code == 413
    for field, value in [('attachments', ['file']), ('quoted_text', 'extra context'), ('inference_options', {'model': 'expensive-model'})]:
        body = message()
        body['params']['input'][field] = value
        assert (await client.post('/api/chatkit', json=body, headers=headers)).status_code == 400
    assert not provider.calls
    for _ in range(10):
        assert (await client.post('/api/chatkit', json=message(), headers=headers)).status_code == 200
    assert (await client.post('/api/chatkit', json=message(), headers=headers)).status_code == 429


async def test_expiry_and_store_ownership():
    now = [0]
    store = MemoryStore(ttl=1800, clock=lambda: now[0])
    thread = ThreadMetadata(id='thread', created_at=datetime.now(timezone.utc))
    await store.save_thread(thread, 'alice')
    with pytest.raises(OwnershipError):
        await store.save_thread(thread, 'bob')
    with pytest.raises(OwnershipError):
        await store.delete_thread('thread', 'bob')
    now[0] = 1800
    with pytest.raises(NotFoundError):
        await store.load_thread('thread', 'alice')
    assert not store.records


async def test_provider_failure_sanitized(caplog):
    class Broken(Provider):
        async def reply(self, messages):
            raise RuntimeError('PRIVATE provider payload and key')
            yield ''
    app = create_app(Verifier(), Broken())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        response = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
    assert any(e['type'] == 'error' for e in events(response))
    assert 'PRIVATE' not in response.text + caplog.text
    assert not app.state.active


async def test_one_concurrent_run_and_cancellation():
    started, closed = asyncio.Event(), asyncio.Event()
    class Slow(Provider):
        async def reply(self, messages):
            try:
                started.set()
                await asyncio.sleep(100)
                yield 'late'
            finally:
                closed.set()
    app = create_app(Verifier(), Slow())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        task = asyncio.create_task(client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'}))
        await asyncio.wait_for(started.wait(), 3)
        denied = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
        assert denied.status_code == 429
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        await asyncio.wait_for(closed.wait(), 3)
        assert not app.state.active


def test_production_refuses_emulator(monkeypatch):
    monkeypatch.setenv('FIREBASE_AUTH_EMULATOR_HOST', '127.0.0.1:9099')
    with pytest.raises(ValueError):
        FirebaseVerifier('real-project')


async def test_timeout_is_recoverable_and_releases_slot():
    class TimedOut(Provider):
        async def reply(self, messages):
            raise TimeoutError()
            yield ''
    app = create_app(Verifier(), TimedOut())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        for _ in range(2):
            response = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
            assert response.status_code == 200
            assert any(e['type'] == 'error' and 'try again' in e['message'] for e in events(response))
            assert not app.state.active


# ---- S010: the assistant's read-only help, POST /api/chatkit/ask (05's page 23, S010-AC31) ---------------------------

from server.app import MAX_ASK_BYTES
from server.provider import ASK_INSTRUCTIONS
from server.tracker import MemoryLinkStore, SimulatedTracker, Tracker, simulated_id


class AskVerifier:
    """Synthetic ID tokens with the claims the tracker's owner check needs."""
    accounts = {"owner": ("owner", "owner@example.test", True), "other": ("other", "other@example.test", True),
                "unverified": ("unverified", "unverified@example.test", False)}

    async def claims(self, token):
        if token not in self.accounts:
            raise AuthenticationError()
        uid, email, verified = self.accounts[token]
        return {"uid": uid, "email": email, "email_verified": verified, "provider": "google.com"}

    async def verify(self, token):
        return (await self.claims(token))["uid"]


class AskProvider(Provider):
    def __init__(self):
        super().__init__()
        self.asked = []

    async def answer(self, question, screen):
        self.asked.append((question, screen))
        return "A1 Mind is blue. I read this screen only and change nothing."


@pytest.fixture
async def ask_setup():
    google, store = SimulatedTracker(), MemoryLinkStore()
    await store.link("owner", simulated_id("owner"), "owner@example.test", "2026-12-10T00:00:00Z")
    await store.link("other", simulated_id("other"), "other@example.test", "2026-12-10T00:00:00Z")
    tracker = Tracker(google, store, google.share_with)
    provider = AskProvider()
    app = create_app(AskVerifier(), provider, tracker=tracker, allowed_owner="owner")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        async def ask(body, token="owner"):
            headers = {"Authorization": "Bearer " + token} if token else {}
            return await client.post("/api/chatkit/ask", json=body, headers=headers)
        yield ask, google, provider


def question(text="What is planned?", screen="plan", step="a-to-g", items=("A1", "B1"), **extra):
    return {"question": text, "screen": screen, "step": step, "itemIds": list(items), **extra}


@pytest.mark.parametrize("token,status", [(None, 401), ("stranger", 401), ("unverified", 403), ("other", 403)])
async def test_ask_is_owner_only_and_checks_sign_in_before_any_read(ask_setup, token, status):
    ask, google, provider = ask_setup
    response = await ask(question(), token)
    assert response.status_code == status and response.headers["Cache-Control"] == "no-store"
    assert google.calls == [] and provider.asked == []


async def test_ask_reads_the_tracker_itself_and_sends_only_what_the_screen_shows(ask_setup):
    ask, google, provider = ask_setup
    response = await ask(question(items=("A1", "B1", "Z9")))
    assert response.status_code == 200 and response.json() == {"answer": "A1 Mind is blue. I read this screen only and change nothing."}
    (text, screen), = provider.asked
    assert text == "What is planned?"
    assert screen == {"screen": "plan", "step": "a-to-g", "phase": "new-day", "openDay": None, "items": [
        {"itemId": "A1", "name": "Mind", "circle": "blue", "square": "green", "place": "Life › Mind"},
        {"itemId": "B1", "name": "Home", "circle": "red", "square": "white", "place": "Things › Home"}]}
    # Read-only by construction: one tracker read, no write of any kind.
    assert google.writes == [] and [c["op"] for c in google.calls if c["op"].startswith(("values", "batch"))] == ["values.batchGet"]


async def test_ask_sends_focus_reflections_and_the_check_in_only_for_the_rows_that_show_them(ask_setup):
    """10's R1, M3: a workspace's child rows and the thinking list show only names and marks, so the help gets no
    Current Focus or reflection for them; only the page's or step's own `item` carries them."""
    ask, google, provider = ask_setup
    labels = ["Open day", "Phase", "Revision", "Changed at", "Opened at", "Last closed day", "Closed at", "Energy",
              "Mood", "Stress", "Motivation", "Note", "Reflections"]
    tabs = google.files[simulated_id("owner")]["tabs"]
    tabs["LifeBuckets"] = [[labels[0], "2026-12-10"], [labels[1], "feel"], [labels[2], 1],
                           *[[label] for label in labels[3:]], ["A1", "Read two chapters"], ["A1a", "Child words"]]
    tabs["Daily"][3][8] = "Child focus"   # A1a, Morning pages, a child of A1 Mind
    check_in = {"energy": 6, "mood": None, "stress": 2, "motivation": None, "note": "Slept well"}
    family = ("A1", "A1a", "A1b")
    for body in [question(screen="feel", step="check-in", items=("A1",), checkIn=check_in),
                 question(screen="do", step=None, items=("A1", "A1a")),
                 question(screen="workspace", step=None, items=family, item="A1"),
                 question(screen="thinking", step="list", items=family),
                 question(screen="thinking", step="a1a", items=("A1a",), item="A1a")]:
        assert (await ask(body)).status_code == 200
    feel, do, workspace, listing, step = (screen for _, screen in provider.asked)
    by_id = lambda screen: {entry["itemId"]: entry for entry in screen["items"]}
    assert feel["checkIn"] == check_in and set(by_id(feel)["A1"]) == {"itemId", "name", "circle", "square", "place"}
    assert by_id(do)["A1"]["currentFocus"] == "Read before bed" and by_id(do)["A1a"]["currentFocus"] == "Child focus"
    assert "reflection" not in by_id(do)["A1"] and "checkIn" not in do
    own, child = by_id(workspace)["A1"], by_id(workspace)["A1a"]
    assert own["currentFocus"] == "Read before bed" and own["reflection"] == "Read two chapters"
    assert "currentFocus" not in child and "reflection" not in child
    assert all("reflection" not in entry and "currentFocus" not in entry for entry in listing["items"])
    assert by_id(step)["A1a"]["reflection"] == "Child words" and "currentFocus" not in by_id(step)["A1a"]


async def test_ask_refuses_an_item_that_is_not_on_the_screen(ask_setup):
    ask, google, provider = ask_setup
    for item in ("B1", 5, ""):
        response = await ask(question(screen="workspace", items=("A1",), item=item))
        assert response.status_code == 400
    assert google.calls == [] and provider.asked == []


@pytest.mark.parametrize("body", [question(text=""), question(text="   "), question(text="x" * 2001), question(screen="Plan!"),
    question(step=5), question() | {"itemIds": "A1"}, question(items=("A1", "A1")), question(items=("",)), question() | {"rows": []},
    question(checkIn={"energy": 6, "mood": None, "stress": None, "motivation": None, "note": None}),
    question(screen="feel", checkIn={"energy": 11, "mood": None, "stress": None, "motivation": None, "note": None}),
    {"question": "Hi", "screen": "plan", "itemIds": []}])
async def test_ask_refuses_any_other_body_before_reading(ask_setup, body):
    ask, google, provider = ask_setup
    response = await ask(body)
    assert response.status_code == 400 and google.calls == [] and provider.asked == []


async def test_ask_takes_8_kb_and_10_questions_a_minute(ask_setup):
    ask, google, provider = ask_setup
    too_large = await ask(question(items=[f"I{n:04d}" + "x" * 20 for n in range(400)]))
    assert too_large.status_code == 413 and MAX_ASK_BYTES == 8192 and provider.asked == []
    for _ in range(10):
        assert (await ask(question())).status_code == 200
    limited = await ask(question())
    assert limited.status_code == 429 and limited.headers["Retry-After"] == "60" and len(provider.asked) == 10


async def test_ask_logs_codes_only_and_a_provider_failure_is_sanitized(ask_setup, caplog):
    ask, google, provider = ask_setup
    caplog.set_level("DEBUG")
    assert (await ask(question(text="Canary-Question-5d1e"))).status_code == 200

    async def broken(question, screen):
        raise RuntimeError("PRIVATE provider payload")
    provider.answer = broken
    failed = await ask(question())
    assert failed.status_code == 503 and "PRIVATE" not in failed.text
    for secret in ("Canary-Question-5d1e", "A1 Mind is blue", "PRIVATE", "Read before bed", "owner@example.test"):
        assert secret not in caplog.text
    assert "ask code=ok" in caplog.text and "ask code=provider_unavailable" in caplog.text


async def test_ask_needs_the_assistant_and_the_tracker_configured():
    app = create_app(Verifier(), AskProvider())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/chatkit/ask", json=question(), headers={"Authorization": "Bearer alice"})
    assert response.status_code == 503


async def test_openai_answer_is_bounded_unstored_and_read_only():
    class Responses:
        def __init__(self):
            self.calls = []

        async def create(self, **kwargs):
            self.calls.append(kwargs)
            return type("Response", (), {"status": "completed", "output_text": "  Two luckets are planned.  "})()
    responses = Responses()
    provider = OpenAIProvider.__new__(OpenAIProvider)
    provider.model = "gpt-4.1-mini"
    provider.client = type("Client", (), {"responses": responses})()
    screen = {"screen": "plan", "items": [{"itemId": "A1", "name": "Mind"}]}
    assert await provider.answer("What is planned?", screen) == "Two luckets are planned."
    (call,) = responses.calls
    assert call["store"] is False and call["max_output_tokens"] == 256 and call["model"] == "gpt-4.1-mini"
    assert call["instructions"] == ASK_INSTRUCTIONS and "change nothing" in ASK_INSTRUCTIONS
    assert call["input"] == [{"role": "user", "content": 'The screen: {"screen": "plan", "items": [{"itemId": "A1", "name": "Mind"}]}'},
                             {"role": "user", "content": "What is planned?"}]
    assert "tools" not in call


async def test_simulated_answer_is_fixed_text():
    assert "change nothing" in await SimulatedProvider().answer("Anything?", {})
