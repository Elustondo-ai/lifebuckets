"""ChatKit endpoint: authenticate before protocol dispatch or provider work."""
import asyncio
import base64
import binascii
import logging
import json
import os
import re
import time
import uuid
from collections import deque
from contextlib import aclosing
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response, StreamingResponse
from pydantic import TypeAdapter, ValidationError
from chatkit.errors import CustomStreamError
from chatkit.server import ChatKitServer, StreamingResult
from chatkit.store import NotFoundError
from chatkit.types import (ChatKitReq, AudioInput, TranscriptionResult, AssistantMessageItem, AssistantMessageContent,
    ThreadItemAddedEvent, ThreadItemUpdatedEvent, ThreadItemDoneEvent,
    AssistantMessageContentPartTextDelta, ErrorEvent, UserMessageItem)

from server.auth import FirebaseVerifier, AuthenticationError
from server.provider import OpenAIProvider, SimulatedProvider, ProviderUnavailable
from server.store import MemoryStore, OwnershipError, CapacityError
from server.tracker import (COLOR_NUMBERS, FIELD_COLUMNS, GOOGLE_STATUS, MAX_NOTE, MOODS, PHASES, SIMULATED_SHARE_WITH,
    FirestoreLinkStore, GoogleSheets, MemoryLinkStore, RateLimiter, SimulatedTracker, Tracker, TrackerError, real_day)

LOG = logging.getLogger("lifebuckets.chat")
TRACKER_LOG = logging.getLogger("lifebuckets.tracker")


def configure_logging():
    """uvicorn leaves the root logger at WARNING, which would drop the chat and `tracker op=` lines that 11 needs
    from Cloud Run. The lifebuckets loggers log at INFO to stderr, message only; they never carry user data."""
    logger = logging.getLogger("lifebuckets")
    logger.setLevel(logging.INFO)
    if not any(getattr(handler, "lifebuckets", False) for handler in logger.handlers):
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter("%(message)s"))
        handler.lifebuckets = True
        logger.addHandler(handler)


configure_logging()
HEADERS = {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}
GENERATE = {"threads.create", "threads.add_user_message"}
TRANSCRIBE = "input.transcribe"
ALLOWED = GENERATE | {TRANSCRIBE, "threads.get_by_id", "threads.list", "items.list", "threads.delete"}
SUPPORTED_AUDIO = {"audio/webm", "audio/ogg", "audio/mp4"}
MAX_AUDIO_BYTES = 1_000_000
MAX_REQUEST_BYTES = 1_400_000
MAX_TRACKER_BYTES = 4096


class AssistantServer(ChatKitServer[str]):
    def __init__(self, store, provider):
        super().__init__(store)
        self.provider = provider

    async def transcribe(self, audio_input: AudioInput, context: str) -> TranscriptionResult:
        try:
            text = await self.provider.transcribe(audio_input.data, audio_input.mime_type)
            return TranscriptionResult(text=text)
        except asyncio.CancelledError:
            raise
        except ProviderUnavailable:
            raise
        except Exception:
            raise ProviderUnavailable("Dictation is unavailable. Please type instead.") from None

    async def respond(self, thread, input, context):
        page = await self.store.load_thread_items(thread.id, None, 20, "desc", context)
        messages = []
        for item in reversed(page.data):
            if isinstance(item, (UserMessageItem, AssistantMessageItem)):
                messages.append({"role": "user" if isinstance(item, UserMessageItem) else "assistant",
                                 "content": "".join(part.text for part in item.content)})
        item = AssistantMessageItem(id=self.store.generate_item_id("message", thread, context),
            thread_id=thread.id, created_at=datetime.now(timezone.utc), content=[AssistantMessageContent(text="")])
        yield ThreadItemAddedEvent(item=item)
        text = ""
        try:
            async with asyncio.timeout(30), aclosing(self.provider.reply(messages)) as stream:
                async for delta in stream:
                    text += delta
                    yield ThreadItemUpdatedEvent(item_id=item.id,
                        update=AssistantMessageContentPartTextDelta(content_index=0, delta=delta))
        except asyncio.CancelledError:
            raise
        except (ProviderUnavailable, TimeoutError):
            raise CustomStreamError("The reply could not finish. Please try again.", allow_retry=False) from None
        except Exception:
            # Do not let the SDK log provider exception bodies or messages.
            raise CustomStreamError("Assistant is unavailable. Please try again.", allow_retry=False) from None
        if not text.strip():
            raise CustomStreamError("No reply received. Please try again.", allow_retry=False)
        item.content = [AssistantMessageContent(text=text)]
        yield ThreadItemDoneEvent(item=item)


def verified_email(claims, accept_password=False):
    """Page 26: a verified email from Google sign-in; local runs also accept emulator password accounts."""
    email, provider = claims.get("email"), claims.get("provider")
    if claims.get("email_verified") is not True or not isinstance(email, str) or not email.strip():
        return None
    return email if provider == "google.com" or (accept_password and provider == "password") else None


def may_use_assistant(uid, allowed_owner):
    """The one owner rule (page 27): the chat route and the tracker's yes-or-no answer both ask it, so they agree.
    With no owner configured (local runs), every signed-in user may."""
    return allowed_owner is None or uid == allowed_owner


def tracker_body(raw, required, optional=()):
    """A JSON object with exactly the listed fields, or None. Any other field, such as a sheet ID or a range, fails."""
    try:
        body = json.loads(raw)
    except ValueError:
        return None
    if not isinstance(body, dict) or not set(required) <= set(body) <= set(required) | set(optional):
        return None
    return body


def valid_status(body):
    item, field = body.get("itemId"), body.get("field")
    if not isinstance(item, str) or not 0 < len(item) <= 1000 or field not in FIELD_COLUMNS:
        return False
    if body.get("expected") not in COLOR_NUMBERS or body.get("color") not in COLOR_NUMBERS:
        return False
    return field != "actionStatusDay" or real_day(body.get("openDay")) is not None


CYCLE_EVENTS = ("open", "next", "back", "cancel", "review", "close")


def whole(value, low, high=None):
    return isinstance(value, int) and not isinstance(value, bool) and value >= low and (high is None or value <= high)


def valid_check_in(answers):
    """UI model page 07: energy 1 to 5 or null, distinct moods from the six labels, a note of up to 280 characters."""
    if not isinstance(answers, dict) or set(answers) != {"energy", "moods", "note"}:
        return False
    energy, moods, note = answers["energy"], answers["moods"], answers["note"]
    return (energy is None or whole(energy, 1, 5)) and isinstance(moods, list) and \
        all(isinstance(m, str) and m in MOODS for m in moods) and len(set(moods)) == len(moods) and \
        (note is None or (isinstance(note, str) and len(note) <= MAX_NOTE))


def valid_cycle(body):
    """The shape of a transition request. Whether the event fits the stored phase is the tracker's check."""
    event, shown = body.get("event"), body.get("shown")
    if not isinstance(event, str) or event not in CYCLE_EVENTS or not isinstance(shown, dict) or \
            set(shown) != {"openDay", "phase", "revision"}:
        return False
    day, phase = shown["openDay"], shown["phase"]
    if not isinstance(phase, str) or phase not in ("new-day", *PHASES) or not whole(shown["revision"], 0):
        return False
    if (day is None) != (phase == "new-day") or (day is not None and real_day(day) is None):
        return False
    if ("date" in body) != (event == "open") or ("to" in body) != (event == "back") or ("checkIn" in body and event != "next"):
        return False
    if event == "open" and (not isinstance(body["date"], str) or len(body["date"]) > 10):
        return False
    if event == "back" and (not isinstance(body["to"], str) or body["to"] not in PHASES):
        return False
    return "checkIn" not in body or valid_check_in(body["checkIn"])


def add_tracker_routes(app, verifier, tracker, limiter, accept_password, allowed_owner=None):
    def answer(op, status, body):
        TRACKER_LOG.info("tracker op=%s code=%s google=%s", op, body.get("code", "ok"), GOOGLE_STATUS.get() or "-")
        return JSONResponse(body, status_code=status, headers=HEADERS)

    def fail(op, code, rows=()):
        return answer(op, *TrackerError(code, rows).body(tracker.share_with if tracker else ""))

    async def call(request, op, work, required=None, optional=(), linking=False):
        # Check order (page 23): setup, sign-in, verified email, limit, body; no Google call before all pass.
        if tracker is None or verifier is None:
            return fail(op, "not_configured")
        GOOGLE_STATUS.set(None)
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer ") or len(authorization) > 8192:
            return fail(op, "signed_out")
        try:
            claims = await verifier.claims(authorization[7:])
        except AuthenticationError:
            return fail(op, "signed_out")
        email = verified_email(claims, accept_password)
        if not email:
            return fail(op, "email_unverified")
        if not limiter.allow(claims["uid"], linking):
            return fail(op, "rate_limited")
        body = None
        if request.query_params:
            return fail(op, "invalid_request")
        if required is not None:
            raw = bytearray()
            async for chunk in request.stream():
                raw.extend(chunk)
                if len(raw) > MAX_TRACKER_BYTES:
                    return fail(op, "invalid_request")
            body = tracker_body(bytes(raw), required, optional)
            if body is None:
                return fail(op, "invalid_request")
        try:
            return answer(op, 200, await work(claims["uid"], email, body))
        except TrackerError as error:
            return fail(op, error.code, error.rows)
        except Exception:
            return fail(op, "google_unavailable")

    @app.get("/api/tracker")
    async def tracker_read(request: Request):
        async def work(uid, email, body):
            # Only yes or no for this caller: the owner's identity never leaves the server.
            return {**await tracker.load(uid, email), "assistant": may_use_assistant(uid, allowed_owner)}
        return await call(request, "read", work)

    @app.post("/api/tracker/link")
    async def tracker_link(request: Request):
        async def work(uid, email, body):
            if not isinstance(body["link"], str) or len(body["link"]) > 2048:
                raise TrackerError("invalid_link")
            return await tracker.link(uid, email, body["link"])
        return await call(request, "link", work, {"link"}, linking=True)

    @app.post("/api/tracker/status")
    async def tracker_status(request: Request):
        async def work(uid, email, body):
            if not valid_status(body):
                raise TrackerError("invalid_request")
            return await tracker.set_color(uid, email, body["itemId"], body["field"], body["expected"], body["color"],
                                           body.get("openDay"))
        return await call(request, "status", work, {"itemId", "field", "expected", "color"}, {"openDay"})

    @app.post("/api/tracker/cycle")
    async def tracker_cycle(request: Request):
        async def work(uid, email, body):
            if not valid_cycle(body):
                raise TrackerError("invalid_request")
            return await tracker.cycle(uid, email, body["event"], body["shown"], body.get("date"), body.get("to"),
                                       body.get("checkIn"))
        return await call(request, "cycle", work, {"event", "shown"}, {"date", "to", "checkIn"})

    async def retired(uid, email, body):
        # S009-AC12: a page from before the daily cycle would open a day by itself, so it is asked to reload.
        raise TrackerError("reload_needed")

    @app.post("/api/tracker/day/open")
    async def tracker_open(request: Request):
        return await call(request, "day.open", retired)

    @app.post("/api/tracker/day/close")
    async def tracker_close(request: Request):
        return await call(request, "day.close", retired)

    if tracker is not None and isinstance(tracker.google, SimulatedTracker):
        # Test-only routes: they exist only with the simulated tracker, which production refuses.
        @app.get("/api/tracker/simulated")
        async def simulated_report():
            return JSONResponse(tracker.google.report(), headers=HEADERS)

        @app.post("/api/tracker/simulated")
        async def simulated_control(request: Request):
            try:
                body = await request.json()
                if not isinstance(body, dict):
                    raise TrackerError("invalid_request")
                answer = tracker.google.control(body)
                if body == {"reset": True}:
                    # A fresh simulated world also starts the in-memory limits again, so a test suite can run.
                    limiter.requests.clear()
                    limiter.links.clear()
                return JSONResponse(answer, headers=HEADERS)
            except (TrackerError, ValueError):
                return fail("simulated", "invalid_request")


def create_app(verifier=None, provider=None, store=None, allowed_owner=None, tracker=None, accept_password=False,
               limiter=None):
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    store = store or MemoryStore()
    server = AssistantServer(store, provider or SimulatedProvider())
    active: set[str] = set()
    requests: dict[str, deque] = {}
    app.state.store, app.state.server, app.state.active = store, server, active

    def error(status, message):
        return JSONResponse({"error": message}, status_code=status, headers=HEADERS)

    @app.get("/api/chatkit/health")
    async def health():
        return JSONResponse({"provider": server.provider.mode, "history": "temporary"}, headers=HEADERS)

    @app.post("/api/chatkit")
    async def chat(request: Request):
        started, request_id = time.monotonic(), uuid.uuid4().hex
        authorization = request.headers.get("authorization", "")
        if not verifier:
            return error(503, "Assistant is not configured.")
        if not authorization.startswith("Bearer ") or len(authorization) > 8192:
            return error(401, "Sign in to use Assistant.")
        try:
            owner = await verifier.verify(authorization[7:])
        except AuthenticationError:
            return error(401, "Sign in again to use Assistant.")
        if not may_use_assistant(owner, allowed_owner):
            return error(403, "Assistant is available only to the personal owner.")
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > MAX_REQUEST_BYTES:
                return error(413, "Request is too large.")
        try:
            parsed = TypeAdapter(ChatKitReq).validate_json(bytes(body))
        except (ValidationError, ValueError):
            return error(400, "Invalid chat request.")
        if parsed.type not in ALLOWED:
            return error(400, "This feature is not available in this proof of concept.")
        params = parsed.params
        thread_id = getattr(params, "thread_id", None)
        try:
            if parsed.type == TRANSCRIBE:
                media_type = params.mime_type.split(";", 1)[0].lower()
                try:
                    audio = base64.b64decode(params.audio_base64, validate=True)
                except (binascii.Error, ValueError):
                    return error(400, "Invalid audio input.")
                if media_type not in SUPPORTED_AUDIO or not audio or len(audio) > MAX_AUDIO_BYTES:
                    return error(400, "Use a supported recording up to 1 MB.")
            if thread_id:
                record = store.record(thread_id, owner)
                if parsed.type in GENERATE and len(record.items) >= 98:
                    return error(429, "This conversation is full. Start a new chat.")
            if parsed.type in GENERATE:
                message = params.input
                if message.attachments or message.quoted_text or any(p.type != "input_text" for p in message.content):
                    return error(400, "Only typed text is supported.")
                text = "".join(p.text for p in message.content)
                if not text.strip() or len(text) > 2000:
                    return error(400, "Send between 1 and 2000 characters.")
                # A browser-selected model/tool must not override server configuration.
                if message.inference_options.model or message.inference_options.tool_choice:
                    return error(400, "Model and tools are configured on the server.")
            if owner in active:
                return error(429, "Wait for the current reply to finish.")
            now = time.monotonic()
            for uid in list(requests):
                while requests[uid] and requests[uid][0] <= now - 60:
                    requests[uid].popleft()
                if not requests[uid]:
                    del requests[uid]
            if parsed.type in GENERATE | {TRANSCRIBE}:
                recent = requests.setdefault(owner, deque())
                if len(recent) >= 10:
                    return error(429, "Please wait a minute before sending more messages.")
                store.purge()
                if parsed.type == "threads.create" and (len(store.records) >= 200 or sum(r.owner == owner for r in store.records.values()) >= 10):
                    return error(429, "Too many conversations. Wait for older chats to expire.")
                recent.append(now)
            active.add(owner)
            try:
                result = await server.process(bytes(body), owner)
            except BaseException:
                active.discard(owner)
                raise
            if isinstance(result, StreamingResult):
                async def stream():
                    try:
                        async for event in result:
                            yield event
                    except asyncio.CancelledError:
                        raise
                    except Exception:
                        event = ErrorEvent(code="custom", message="Conversation unavailable. Start a new chat.", allow_retry=False)
                        yield b"data: " + event.model_dump_json().encode() + b"\n\n"
                    finally:
                        active.discard(owner)
                        LOG.info("chat request=%s duration_ms=%d", request_id, (time.monotonic()-started)*1000)
                return StreamingResponse(stream(), media_type="text/event-stream",
                    headers={**HEADERS, "X-Accel-Buffering": "no", "X-Request-ID": request_id})
            active.discard(owner)
            return Response(content=result.json, media_type="application/json", headers=HEADERS)
        except OwnershipError:
            return error(403, "Conversation unavailable.")
        except NotFoundError:
            return error(404, "Conversation expired. Start a new chat.")
        except CapacityError:
            return error(429, "Conversation limit reached. Start a new chat later.")
        except Exception:
            LOG.info("chat request=%s error=internal", request_id)
            return error(503, "Assistant is unavailable. Please try again.")

    app.state.tracker = tracker
    add_tracker_routes(app, verifier, tracker, limiter or RateLimiter(), accept_password, allowed_owner)
    return app


# The two approved hosted projects: production and dev (S007-AC03). Any other declared project is refused.
APPROVED_PROJECTS = ("lifebuckets-bd43d", "lifebuckets-dev")


def configured_app():
    project = os.environ.get("CHATKIT_FIREBASE_PROJECT")
    production = os.environ.get("CHATKIT_ENV") == "production" or bool(os.environ.get("K_SERVICE"))
    # A declared non-demo project must satisfy the production contract, even outside Cloud Run.
    production = production or bool(project and not project.startswith("demo-"))
    owner = os.environ.get("CHATKIT_OWNER_UID", "").strip()
    if production:
        if project not in APPROVED_PROJECTS:
            raise ValueError("Production requires a declared LifeBuckets project")
        if any(value for key, value in os.environ.items() if "EMULATOR" in key):
            raise ValueError("Production refuses emulator configuration")
        if os.environ.get("CHATKIT_PROVIDER") != "openai" or os.environ.get("CHATKIT_MODEL") != "gpt-4.1-mini":
            raise ValueError("Production requires the approved provider and model")
        if not owner or len(owner) > 128 or not os.environ.get("OPENAI_API_KEY", "").strip():
            raise ValueError("Production requires owner UID and server credential")
    tracker_mode = os.environ.get("LIFEBUCKETS_TRACKER", "").strip() or ("" if production else "simulated")
    share_with = os.environ.get("LIFEBUCKETS_TRACKER_SHARE_WITH", "").strip()
    if production:
        # Production calls Sheets and Drive only as the runtime identity; it refuses every simulation.
        if tracker_mode != "google":
            raise ValueError("Production requires the Google tracker")
        if not re.fullmatch(r"[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com", share_with):
            raise ValueError("Production requires the runtime identity's address")
    elif tracker_mode != "simulated":
        raise ValueError("Only production may call real Google")
    if not project:
        return create_app()  # Fails closed until launched with an explicit environment.
    mode = os.environ.get("CHATKIT_PROVIDER", "simulated")
    if mode not in {"simulated", "openai"}:
        raise ValueError("Unknown provider")
    provider = SimulatedProvider() if mode == "simulated" else OpenAIProvider(
        os.environ.get("OPENAI_API_KEY", ""), os.environ.get("CHATKIT_MODEL", ""))
    if production:
        tracker = Tracker(GoogleSheets(), FirestoreLinkStore(project), share_with)
    else:
        # Local runs keep links in the Firestore emulator's database of the same name, or in memory without it.
        links = FirestoreLinkStore(project) if os.environ.get("FIRESTORE_EMULATOR_HOST") == "127.0.0.1:8080" \
            else MemoryLinkStore()
        tracker = Tracker(SimulatedTracker(share_with or SIMULATED_SHARE_WITH), links, share_with or SIMULATED_SHARE_WITH)
    return create_app(FirebaseVerifier(project), provider, allowed_owner=owner if production else None,
                      tracker=tracker, accept_password=not production)


app = configured_app()
