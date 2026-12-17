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
from fastapi.responses import JSONResponse, RedirectResponse, Response, StreamingResponse
from pydantic import TypeAdapter, ValidationError
from chatkit.errors import CustomStreamError
from chatkit.server import ChatKitServer, StreamingResult
from chatkit.store import NotFoundError
from chatkit.types import (ChatKitReq, AudioInput, TranscriptionResult, AssistantMessageItem, AssistantMessageContent,
    ThreadItemAddedEvent, ThreadItemUpdatedEvent, ThreadItemDoneEvent,
    AssistantMessageContentPartTextDelta, ErrorEvent, UserMessageItem)

from server.auth import FirebaseVerifier, AuthenticationError
from server.membership import CURRENT_MEMBER, MEMBERS, REG_HEADER, FirestoreDocs, MemberError, Membership, migrate
from server.drive_setup import DriveSetup, SetupError, starter
from server.gwi import GwiError, GoogleError
from server.commands import check, item_of, refused, valid_controls
from server.provider import OpenAIProvider, SimulatedProvider, ProviderUnavailable
from server.store import MemoryStore, OwnershipError, CapacityError
from server.tracker import (NOT_TODAY, CHANGE_FIELDS, COLOR_NUMBERS, FIELD_COLUMNS, GOOGLE_STATUS, MAX_CELL, MAX_CHANGES,
    MEASURE_HIGH, MEASURES, PHASES, SIMULATED_SHARE_WITH, FirestoreLinkStore, GoogleSheets, MemoryLinkStore,
    RateLimiter, SimulatedTracker, Tracker, TrackerError, real_day)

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
MAX_CHANGES_BYTES = 16_384   # the batch route's limit (05's page 21); the phone ends a batch early rather than pass it
MAX_ASK_BYTES = 8192         # the ask route's limit (05's page 23)
MAX_COMMAND_BYTES = 24_576   # the command route's, sized on the seed's tree with every row open (SPRINT-015, C2)
ASK_PER_MINUTE = 10          # questions a minute per user, apart from the tracker's 30 requests
SCREEN_NAME = re.compile(r"[a-z][a-z0-9-]{0,39}")
# Beyond each lucket's name, place, circle and square, what a screen also shows, so the help is sent nothing more
# (10's R1, M3): Current Focus on every row of Do (GUI page 08); on the workspace, Current Focus and the reflection of
# its own item only, the body's `item`, since its child rows show neither (page 20); on a detailed-thinking step, the
# reflection of that step's item only, and nothing on the list (page 21); the check-in only on Feel.
FOCUS_ON_EVERY_ROW = {"do"}
OWN_FOCUS = {"workspace"}
OWN_REFLECTION = {"workspace", "thinking"}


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
    """UI model page 07 in v2.1: energy, mood, stress and motivation each a whole number from 0 to 10 or null, and a
    note or null. The note's 280-character limit is the tracker's check, because a longer note passes only when it
    equals the stored B12, compared under the lock; here it is only held to a cell's 1,000 characters."""
    if not isinstance(answers, dict) or set(answers) != {*MEASURES, "note"}:
        return False
    note = answers["note"]
    return all(answers[name] is None or whole(answers[name], 0, MEASURE_HIGH) for name in MEASURES) and \
        (note is None or (isinstance(note, str) and len(note) <= MAX_CELL))


def valid_changes(body):
    """POST /api/tracker/changes (UI model pages 07 and 20): 1 to 25 changes, each an Item ID, a field, the value shown
    and the value chosen, with the open day for a Day color, a reflection or an outcome, and never for a Status color.
    An `outcome` change also names the square shown, `day`, and goes between null and "not today". Changes run in
    queue order; two in a row for the same item and field are refused, because the phone merges those into one, but
    Done, Not today and Done again on one item are three changes (S012-AC09)."""
    changes = body.get("changes")
    if not isinstance(changes, list) or not 0 < len(changes) <= MAX_CHANGES:
        return False
    last = {}
    for change in changes:
        if not isinstance(change, dict):
            return False
        kind, item = change.get("field"), change.get("itemId")
        if kind not in CHANGE_FIELDS or not isinstance(item, str) or not 0 < len(item) <= 1000:
            return False
        fields = {"itemId", "field", "from", "to"} | ({"openDay"} if kind != "status" else set()) | \
            ({"day"} if kind == "outcome" else set())
        if set(change) != fields:
            return False
        if kind != "status" and real_day(change["openDay"]) is None:
            return False
        if kind == "reflection":
            if not all(isinstance(change[k], str) and len(change[k]) <= MAX_CELL for k in ("from", "to")):
                return False
        elif kind == "outcome":
            if change["from"] not in (None, NOT_TODAY) or change["to"] not in (None, NOT_TODAY) or \
                    change["from"] == change["to"] or change["day"] not in COLOR_NUMBERS:
                return False
        elif change["from"] not in COLOR_NUMBERS or change["to"] not in COLOR_NUMBERS:
            return False
        if last.get(item) == kind:
            return False
        last[item] = kind
    return True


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


def valid_ask(body):
    """POST /api/chatkit/ask (05's page 23): the question, the screen's name and step, the Item IDs it shows, the one
    `item` whose page or step this is, among them, and on Feel only the check-in not yet sent, in the cycle route's
    shape."""
    question, screen, step, items = body.get("question"), body.get("screen"), body.get("step"), body.get("itemIds")
    if not isinstance(question, str) or not question.strip() or len(question) > 2000:
        return False
    if not isinstance(screen, str) or not SCREEN_NAME.fullmatch(screen):
        return False
    if step is not None and (not isinstance(step, str) or not SCREEN_NAME.fullmatch(step)):
        return False
    if not isinstance(items, list) or not all(isinstance(i, str) and 0 < len(i) <= 1000 for i in items) or \
            len(set(items)) != len(items):
        return False
    if "item" in body and (not isinstance(body["item"], str) or body["item"] not in items):
        return False
    return "checkIn" not in body or (screen == "feel" and valid_check_in(body["checkIn"]))


def screen_context(body, state):
    """What the screen shows, read from the tracker by the server itself: the phase, and for each Item ID shown its
    name, place, circle and square, with Current Focus and a reflection only for the rows that show them, and the
    check-in on Feel. An Item ID the tracker does not hold is left out, and no other row is sent."""
    rows = {row["itemId"]: row for row in state.rows}
    screen, own = body["screen"], body.get("item")
    reflections = state.cycle.kept_reflections()
    items = []
    for item in body["itemIds"]:
        row = rows.get(item)
        if row is None:
            continue
        entry = {"itemId": item, "name": row["name"], "circle": row["status"], "square": row["actionStatusDay"],
                 "place": " › ".join(part for part in (row["category"], row["bucket"], row["subBucket"]) if part)}
        if row["currentFocus"] and (screen in FOCUS_ON_EVERY_ROW or (screen in OWN_FOCUS and item == own)):
            entry["currentFocus"] = row["currentFocus"]
        if reflections.get(item) and screen in OWN_REFLECTION and item == own:
            entry["reflection"] = reflections[item]
        items.append(entry)
    context = {"screen": body["screen"], "step": body["step"], "phase": state.cycle.phase,
               "openDay": state.cycle.day, "items": items}
    if "checkIn" in body:
        context["checkIn"] = body["checkIn"]
    return context


def add_ask_route(app, verifier, tracker, provider, allowed_owner, accept_password, membership=None):
    """The assistant's read-only help (05's page 23) and SPRINT-014's voice commands, which share its checks and its
    per-minute limit. Both call only the tracker read and hold no write path: a command's steps go back to the page,
    which runs them as taps. Neither keeps anything, and both log codes only, never the words or the answer."""
    asked: dict[str, deque] = {}
    app.state.asked = asked  # the simulated tracker's reset clears it, as it clears the tracker's limits

    def done(op, started, status, body, code):
        LOG.info("%s code=%s duration_ms=%d", op, code, (time.monotonic() - started) * 1000)
        headers = {**HEADERS, "Retry-After": "60"} if status == 429 else HEADERS
        return JSONResponse(body, status_code=status, headers=headers)

    @app.post("/api/chatkit/ask")
    async def ask(request: Request):
        return await handle(request, "ask")

    @app.post("/api/chatkit/command")
    async def command(request: Request):
        return await handle(request, "command")

    async def handle(request: Request, op: str):
        started = time.monotonic()
        if not verifier or tracker is None:
            return done(op, started, 503, {"error": "Assistant is not configured."}, "not_configured")
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer ") or len(authorization) > 8192:
            return done(op, started, 401, {"error": "Sign in to use Assistant."}, "signed_out")
        try:
            claims = await verifier.claims(authorization[7:])
        except AuthenticationError:
            return done(op, started, 401, {"error": "Sign in again to use Assistant."}, "signed_out")
        email = verified_email(claims, accept_password)
        if not email:
            return done(op, started, 403, {"error": "Sign in with your Google account to use Assistant."}, "email_unverified")
        uid = claims["uid"]
        if not may_use_assistant(uid, allowed_owner):
            return done(op, started, 403, {"error": "Assistant is available only to the personal owner."}, "not_owner")
        if membership is not None:
            # A member only, and never in local mode: AI stays off while the tracker lives in the browser (D8).
            try:
                member = await membership.member(uid, request.headers.get(REG_HEADER))
                if member["state"] == "local":
                    raise MemberError("local_mode")
            except MemberError as error:
                status, answer = error.body()
                return done(op, started, status, answer, error.code)
            CURRENT_MEMBER.set(member)
        raw, limit = bytearray(), MAX_COMMAND_BYTES if op == "command" else MAX_ASK_BYTES
        async for chunk in request.stream():
            raw.extend(chunk)
            if len(raw) > limit:
                return done(op, started, 413, {"error": "Request is too large."}, "too_large")
        # A command also sends the controls shown and enabled on the screen (C2); a question never does.
        required = {"question", "screen", "step", "itemIds"} | ({"controls"} if op == "command" else set())
        body = tracker_body(bytes(raw), required, {"item", "checkIn"})
        if body is None or not valid_ask(body) or (op == "command" and not valid_controls(body)):
            return done(op, started, 400, {"error": "Invalid question."}, "invalid_request")
        now = time.monotonic()
        for key in list(asked):
            while asked[key] and asked[key][0] <= now - 60:
                asked[key].popleft()
            if not asked[key]:
                del asked[key]
        recent = asked.setdefault(uid, deque())
        if len(recent) >= ASK_PER_MINUTE:
            return done(op, started, 429, {"error": "Please wait a minute before asking again."}, "rate_limited")
        recent.append(now)
        try:
            # A linked member's question reads their own tracker under their grant, as the tracker routes do.
            state = await tracker.read(await tracker.resolve(uid, email))
        except TrackerError as error:
            status, answer = error.body(tracker.share_with)
            return done(op, started, status, answer, error.code)
        except GwiError as error:
            code = "grant_ended" if error.code == "grant_ended" else "google_unavailable"
            extra = {"reason": error.reason or "ended"} if code == "grant_ended" else {}
            status, answer = TrackerError(code, **extra).body(tracker.share_with)
            return done(op, started, status, answer, code)
        except Exception:
            return done(op, started, 503, {"error": "Your tracker is unavailable right now. Try again later."}, "google_unavailable")
        context = screen_context(body, state)
        if op == "command":
            # A row's control names an Item ID the server read itself, or the whole command is refused (C2).
            read = {item["itemId"] for item in context["items"]}
            if any(item_of(c["name"]) is not None and item_of(c["name"]) not in read for c in body["controls"]):
                return done(op, started, 400, {"error": "Invalid question."}, "invalid_request")
            context["controls"] = body["controls"]
        try:
            if op == "command":
                # One model call, no retries, 15 seconds (page 55, C9); the server checks every step (C2 to C4, C7).
                async with asyncio.timeout(15):
                    result = await provider.command(body["question"], context)
                steps, said = check(result, context, body["question"])
                # Logs: codes, the step count and control names only, never words, values or text (C9).
                LOG.info("command steps=%d controls=%s", len(steps), ",".join(step["control"] for step in steps) or "-")
                answer = {"steps": steps, "answer": said, **({"refused": True} if refused(steps, said, body["screen"]) else {})}
                return done(op, started, 200, answer, "ok" if steps else "refused" if "refused" in answer else "answered")
            async with asyncio.timeout(30):
                text = await provider.answer(body["question"], context)
        except asyncio.CancelledError:
            raise
        except ProviderUnavailable as error:
            return done(op, started, 503, {"error": str(error)}, "provider_unavailable")
        except Exception:
            return done(op, started, 503, {"error": "The assistant is unavailable right now. Please try again."}, "provider_unavailable")
        return done(op, started, 200, {"answer": text}, "ok")


def add_tracker_routes(app, verifier, tracker, limiter, accept_password, allowed_owner=None, membership=None):
    def answer(op, status, body, size=None):
        # The batch route's line also carries its size; no line carries a check-in answer or a reflection.
        TRACKER_LOG.info("tracker op=%s code=%s google=%s%s", op, body.get("code", "ok"), GOOGLE_STATUS.get() or "-",
                         "" if size is None else f" size={size}")
        # A 429 states its wait, which the phone's queue follows (05's page 21).
        headers = {**HEADERS, "Retry-After": "60"} if status == 429 else HEADERS
        return JSONResponse(body, status_code=status, headers=headers)

    def fail(op, code, rows=(), size=None):
        return answer(op, *TrackerError(code, rows).body(tracker.share_with if tracker else ""), size)

    async def call(request, op, work, required=None, optional=(), linking=False, limit=MAX_TRACKER_BYTES):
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
        CURRENT_MEMBER.set(None)
        if membership is not None:
            # S012-AC01: every tracker route needs a membership, and the regId the page holds must be its own.
            try:
                CURRENT_MEMBER.set(await membership.member(claims["uid"], request.headers.get(REG_HEADER)))
            except MemberError as error:
                return answer(op, *error.body())
        body = None
        if request.query_params:
            return fail(op, "invalid_request")
        if required is not None:
            raw = bytearray()
            async for chunk in request.stream():
                raw.extend(chunk)
                if len(raw) > limit:
                    return fail(op, "invalid_request")
            body = tracker_body(bytes(raw), required, optional)
            if body is None:
                return fail(op, "invalid_request")
        size = len(body["changes"]) if op == "changes" and isinstance(body.get("changes"), list) else None
        try:
            return answer(op, 200, await work(claims["uid"], email, body), size)
        except TrackerError as error:
            return answer(op, *error.body(tracker.share_with), size)
        except MemberError as error:
            return answer(op, *error.body(), size)
        except GwiError as error:
            # A linked member's own grant refused or ended (05's pages 24 and 30).
            member = CURRENT_MEMBER.get() or {}
            if error.code == "grant_ended":
                reason = error.reason or ("disconnected" if member.get("disconnected") else "ended")
                return answer(op, *TrackerError("grant_ended", reason=reason).body(tracker.share_with), size)
            code = error.code if error.code in ("outside_root", "operation_not_allowed") else "google_unavailable"
            return fail(op, code, size=size)
        except Exception:
            return fail(op, "google_unavailable", size=size)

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

    @app.post("/api/tracker/changes")
    async def tracker_changes(request: Request):
        async def work(uid, email, body):
            if not valid_changes(body):
                raise TrackerError("invalid_request")
            return await tracker.changes(uid, email, body["changes"])
        return await call(request, "changes", work, {"changes"}, limit=MAX_CHANGES_BYTES)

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
                    getattr(request.app.state, "asked", {}).clear()
                return JSONResponse(answer, headers=HEADERS)
            except (TrackerError, ValueError):
                return fail("simulated", "invalid_request")


def add_account_routes(app, verifier, membership, limiter, accept_password, credentials=None, link_store=None,
                       describe=lambda answer: answer):
    """Registration and Close account (05's page 25; UI model pages 14, 19 and 22). Sign-in, the verified email and
    the limit come first, as on the tracker routes; Register and the registration read need no membership, and Close
    account's two steps need the page's regId."""
    ACCOUNT_LOG = logging.getLogger("lifebuckets.account")

    def reply(op, status, body):
        ACCOUNT_LOG.info("account op=%s code=%s", op, body.get("code", "ok"))
        headers = {**HEADERS, "Retry-After": "60"} if status == 429 else HEADERS
        return JSONResponse(body, status_code=status, headers=headers)

    async def call(request, op, work, required=None, optional=()):
        if membership is None or verifier is None:
            return reply(op, 503, {"error": "LifeBuckets is unavailable right now. Try again later.", "code": "not_configured"})
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer ") or len(authorization) > 8192:
            return reply(op, 401, {"error": "Sign in again to use LifeBuckets.", "code": "signed_out"})
        try:
            claims = await verifier.claims(authorization[7:])
        except AuthenticationError:
            return reply(op, 401, {"error": "Sign in again to use LifeBuckets.", "code": "signed_out"})
        email = verified_email(claims, accept_password)
        if not email:
            return reply(op, 403, {"error": "Sign in with your Google account to use LifeBuckets.", "code": "email_unverified"})
        if not limiter.allow(claims["uid"]):
            return reply(op, 429, {"error": "Too many requests. Wait a minute and try again.", "code": "rate_limited"})
        await sweep_states_quietly(membership, claims["uid"])
        body = None
        if required is not None:
            raw = bytearray()
            async for chunk in request.stream():
                raw.extend(chunk)
                if len(raw) > MAX_TRACKER_BYTES:
                    return reply(op, 400, {"error": "Something went wrong. Reload and try again.", "code": "invalid_request"})
            body = tracker_body(bytes(raw), required, optional)
            if body is None:
                return reply(op, 400, {"error": "Something went wrong. Reload and try again.", "code": "invalid_request"})
        try:
            return reply(op, 200, await work(claims, email, request.headers.get(REG_HEADER), body))
        except MemberError as error:
            return reply(op, *error.body())
        except Exception:
            return reply(op, 503, {"error": "LifeBuckets is unavailable right now. Try again later.", "code": "store_unavailable"})

    @app.get("/api/registration")
    async def registration(request: Request):
        async def work(claims, email, reg_id, body):
            return describe(await membership.registration(claims["uid"], email))
        return await call(request, "registration", work)

    @app.post("/api/register")
    async def register(request: Request):
        async def work(claims, email, reg_id, body):
            return describe(await membership.register(claims["uid"], email, body["requestKey"]))
        return await call(request, "register", work, {"requestKey"})

    @app.get("/api/registration/starter")
    async def starter_tracker(request: Request):
        """The starter's Daily rows and LifeBuckets block, which seed a member's local store at its first start
        (UI model page 15). It holds no personal data: the approved, sanitized starter."""
        async def work(claims, email, reg_id, body):
            await membership.member(claims["uid"], reg_id)
            return starter()
        return await call(request, "starter", work)

    @app.post("/api/registration/local")
    async def local_facts(request: Request):
        """The best-effort, content-free call after a local close: the first local date, the latest snapshot's day and
        the count, so a browser that no longer holds the local data is noticed (05's page 25)."""
        async def work(claims, email, reg_id, body):
            return await membership.record_local(claims["uid"], reg_id, body.get("started"), body.get("snapshotDay"),
                                                 body.get("snapshots"))
        return await call(request, "local", work, set(), {"started", "snapshotDay", "snapshots"})

    @app.post("/api/account/close/start")
    async def close_start(request: Request):
        async def work(claims, email, reg_id, body):
            return await membership.close_start(claims["uid"], reg_id, claims.get("auth_time"))
        return await call(request, "close.start", work, set())

    @app.post("/api/account/close/confirm")
    async def close_confirm(request: Request):
        async def work(claims, email, reg_id, body):
            return await membership.close_confirm(claims["uid"], reg_id, body["challenge"], body["text"], credentials,
                                                  link_store)
        return await call(request, "close.confirm", work, {"challenge", "text"})


async def sweep_states_quietly(membership, uid):
    """A member's expired consent states go at their next account or Drive request (05's page 43). A store error
    only defers that to the request after; it never refuses this one."""
    try:
        await membership.sweep_states(uid)
    except Exception:
        pass


async def _clear_firestore(docs):
    """Empties the emulator's membership collections between test runs. Only the simulated, local app calls it."""
    def work():
        client = docs.client()
        for col in ("members", "credentials", "allowlist", "former_links", "close_challenges", "close_records",
                    "audit", "oauth_states", "folders"):
            for snapshot in client.collection(col).stream():
                snapshot.reference.delete()
    await asyncio.to_thread(work)


MAX_SETUP_BYTES = 300_000   # a local tracker of up to 256 KB, with JSON's overhead (05's page 26)


def add_drive_routes(app, verifier, membership, setup, limiter, accept_password):
    """Connect Google Drive, the folder browser, setup, snapshots and Disconnect Google (05's pages 26 and 29; UI model
    pages 16, 22 and 23). Google's callback carries no Firebase token: the state names the member."""
    DRIVE_LOG = logging.getLogger("lifebuckets.drive")

    def reply(op, status, body):
        DRIVE_LOG.info("drive op=%s code=%s google=%s", op, body.get("code", "ok"), GOOGLE_STATUS.get() or "-")
        headers = {**HEADERS, "Retry-After": "60"} if status == 429 else HEADERS
        return JSONResponse(body, status_code=status, headers=headers)

    async def call(request, op, work, required=None, optional=(), limit=MAX_TRACKER_BYTES):
        if membership is None or verifier is None:
            return reply(op, 503, {"error": "LifeBuckets is unavailable right now. Try again later.", "code": "not_configured"})
        if setup is None:
            return reply(op, 503, {"error": "Google Drive isn't set up on this server yet.", "code": "drive_not_configured"})
        GOOGLE_STATUS.set(None)
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer ") or len(authorization) > 8192:
            return reply(op, 401, {"error": "Sign in again to use LifeBuckets.", "code": "signed_out"})
        try:
            claims = await verifier.claims(authorization[7:])
        except AuthenticationError:
            return reply(op, 401, {"error": "Sign in again to use LifeBuckets.", "code": "signed_out"})
        email = verified_email(claims, accept_password)
        if not email:
            return reply(op, 403, {"error": "Sign in with your Google account to use LifeBuckets.", "code": "email_unverified"})
        if not limiter.allow(claims["uid"]):
            return reply(op, 429, {"error": "Too many requests. Wait a minute and try again.", "code": "rate_limited"})
        request.state.google = claims.get("google")   # the sign-in's Google account, which the approval must match
        await sweep_states_quietly(membership, claims["uid"])
        body = None
        if required is not None:
            raw = bytearray()
            async for chunk in request.stream():
                raw.extend(chunk)
                if len(raw) > limit:
                    return reply(op, 400, {"error": "Something went wrong. Reload and try again.", "code": "invalid_request"})
            body = tracker_body(bytes(raw), required, optional)
            if body is None:
                return reply(op, 400, {"error": "Something went wrong. Reload and try again.", "code": "invalid_request"})
        member = None
        try:
            member = await membership.member(claims["uid"], request.headers.get(REG_HEADER))
            return reply(op, 200, await work(member, email, body))
        except MemberError as error:
            return reply(op, *error.body())
        except SetupError as error:
            return reply(op, *error.body())
        except GwiError as error:
            reason = error.reason or ("disconnected" if member and member.get("disconnected") else "ended")
            code = error.code if error.code in ("grant_ended", "outside_root", "operation_not_allowed", "not_invited") else "google_unavailable"
            return reply(op, *SetupError(code, **({"reason": reason} if code == "grant_ended" else {})).body())
        except GoogleError as error:
            return reply(op, *SetupError("unconfirmed" if error.timed_out else "google_unavailable").body())
        except Exception:
            return reply(op, 503, {"error": "LifeBuckets is unavailable right now. Try again later.", "code": "store_unavailable"})

    @app.post("/api/drive/connect")
    async def drive_connect(request: Request):
        async def work(member, email, body):
            return await setup.connect_url(member, email, body["purpose"], google=request.state.google)
        return await call(request, "connect", work, {"purpose"})

    @app.post("/api/drive/folder")
    async def drive_folder(request: Request):
        """SPRINT-013: does the pasted link name a folder shared with LifeBuckets as an Editor?"""
        async def work(member, email, body):
            return await setup.check_link(member, email, body["link"])
        return await call(request, "folder", work, {"link"})

    @app.post("/api/drive/callback")
    async def drive_callback_page(request: Request):
        """ADR-15: Google returns to the static page /drive-callback.html, which sends the code here in a body, so it
        never reaches a request log. As on the redirect below, only the outcome's name comes back."""
        raw = bytearray()
        async for chunk in request.stream():
            raw.extend(chunk)
            if len(raw) > MAX_TRACKER_BYTES:
                break
        body = tracker_body(bytes(raw), {"state"}, {"code", "error"}) if len(raw) <= MAX_TRACKER_BYTES else None
        if body is None or not all(isinstance(v, str) for v in body.values()):
            return reply("callback", 400, {"error": "Something went wrong. Reload and try again.", "code": "invalid_request"})
        outcome = "drive_not_configured" if setup is None else await setup.callback(
            body.get("code"), body["state"], body.get("error"))
        DRIVE_LOG.info("drive op=callback code=%s", outcome)
        return JSONResponse({"outcome": outcome}, headers=HEADERS)

    @app.get("/api/drive/callback")
    async def drive_callback(request: Request):
        """Google's redirect: the outcome goes back to the page, which reads it from the address. Nothing in the
        answer names the account, the code or the state."""
        params = request.query_params
        outcome = "drive_not_configured" if setup is None else await setup.callback(
            params.get("code"), params.get("state"), params.get("error"))
        DRIVE_LOG.info("drive op=callback code=%s", outcome)
        return RedirectResponse(f"/?drive={outcome}", status_code=302, headers=HEADERS)

    @app.get("/api/drive/folders")
    async def drive_folders(request: Request):
        parent = request.query_params.get("parent")

        async def work(member, email, body):
            return await setup.folders(member, email, parent)
        return await call(request, "folders", work)

    @app.post("/api/drive/setup")
    async def drive_setup(request: Request):
        async def work(member, email, body):
            return await setup.setup(member, email, body.get("folderId"), body.get("choice"), body.get("tracker"),
                                     link=body.get("folderLink"))
        return await call(request, "setup", work, set(), {"folderId", "folderLink", "choice", "tracker"}, limit=MAX_SETUP_BYTES)

    @app.post("/api/drive/snapshots")
    async def drive_snapshots(request: Request):
        async def work(member, email, body):
            return await setup.snapshot(member, email, body)
        return await call(request, "snapshots", work, {"snapshotId", "day", "closedAt", "tracker"}, limit=MAX_SETUP_BYTES)

    @app.post("/api/drive/disconnect")
    async def drive_disconnect(request: Request):
        async def work(member, email, body):
            return await setup.disconnect(member)
        return await call(request, "disconnect", work, set())

    google = getattr(getattr(setup, "gwi", None), "google", None)
    if google is not None and hasattr(google, "issue_code"):
        # Test-only routes, with the simulated Google only: a stand-in for Google's consent page, which answers as
        # the account the page names (or another, to test account_mismatch), and a reset of the links database.
        @app.get("/api/drive/simulated/consent")
        async def simulated_consent(request: Request):
            from urllib.parse import urlencode
            params = request.query_params
            state = params.get("state", "")
            back = (STATIC_CALLBACK if setup.shares_folder else "/api/drive/callback") + "?"
            if params.get("deny"):
                return RedirectResponse(back + urlencode({"error": "access_denied", "state": state}), status_code=302)
            scopes = params.get("scopes", params.get("scope", "")).split()
            code = google.issue_code(params.get("account") or params.get("login_hint") or setup.gwi.last_email, scopes,
                                     refresh=params.get("norefresh") is None)
            return RedirectResponse(back + urlencode({"code": code, "state": state}), status_code=302)

        def drive_report():
            files = {k: {"name": v["name"], "mimeType": v["mimeType"], "parents": v["parents"],
                         "appProperties": v.get("appProperties", {})} for k, v in google.files.items()}
            return JSONResponse({"files": files, "calls": google.calls}, headers=HEADERS)

        @app.get("/api/drive/simulated")
        async def simulated_drive_report():
            return drive_report()

        @app.post("/api/drive/simulated")
        async def simulated_drive(request: Request):
            body = await request.json()
            docs = membership.docs
            if body == {"reset": True}:
                google.reset()
                setup.gwi.use_flow("legacy")
                setup.gwi.credentials._cache.clear()
                setup.uploads.clear()
                if hasattr(docs, "data"):
                    docs.data.clear()
                else:
                    await _clear_firestore(docs)
            elif isinstance(body, dict) and set(body) == {"allowlist"} and isinstance(body["allowlist"], list):
                for email in body["allowlist"]:
                    await docs.put("allowlist", str(email).casefold(), {"addedAt": time.time(), "by": "test"})
            elif isinstance(body, dict) and set(body) == {"fail"} and isinstance(body["fail"], list):
                google.fail = set(body["fail"])
            elif isinstance(body, dict) and set(body) == {"flow"} and body["flow"] in ("legacy", "constrained"):
                setup.gwi.use_flow(body["flow"])
            elif isinstance(body, dict) and set(body) == {"share", "role"} and body["share"] in google.files:
                google.owner_shares(body["share"], role=body["role"])   # what the member does by hand in Google Drive
            elif isinstance(body, dict) and set(body) == {"folders"} and isinstance(body["folders"], list):
                # Folders in an account's simulated My Drive, for the folder browser: [{email, name, parent?}].
                made = [google.add_folder(f["email"].casefold(), f["name"], *([f["parent"]] if f.get("parent") else []))
                        for f in body["folders"]]
                return JSONResponse({"folders": made}, headers=HEADERS)
            elif isinstance(body, dict) and set(body) == {"trackers"} and isinstance(body["trackers"], list):
                # Tracker-shaped Sheets, made from the starter, in an account's folder: [{email, name, parent}].
                made = []
                for t in body["trackers"]:
                    cells = starter()
                    made.append(google.add_sheet(t["email"].casefold(), t["name"], t["parent"],
                                                 tabs={"Daily": cells["daily"], "LifeBuckets": cells["lifebuckets"]}))
                return JSONResponse({"trackers": made}, headers=HEADERS)
            elif isinstance(body, dict) and set(body) == {"members"} and isinstance(body["members"], list):
                # The browser suites' linked accounts (T8): each is migrated as a member linked before folders,
                # keeping its link; with "folder" it then takes the real folder step, consent and setup, so its
                # tracker stays where it is as the D3 exception and its closes copy into History.
                for entry in body["members"]:
                    uid, email, sheet = entry["uid"], entry["email"].casefold(), entry["sheet"]
                    await setup.link_store.link(uid, sheet, email, "2026-12-01T00:00:00Z")
                    await migrate(docs, {uid: {"sheetId": sheet}}, {uid: email}, now=time.time())
                    if entry.get("folder", True):
                        reg_id = (await docs.get(MEMBERS, uid))["regId"]
                        await setup.gwi.connect(uid, reg_id, email)
                        root = google.add_folder(email, "LifeBuckets")
                        await setup.setup(await membership.member(uid, reg_id), email, root)
            else:
                return JSONResponse({"error": "Unknown control.", "code": "invalid_request"}, status_code=400, headers=HEADERS)
            return drive_report()


def create_app(verifier=None, provider=None, store=None, allowed_owner=None, tracker=None, accept_password=False,
               limiter=None, membership=None, credentials=None, setup=None):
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

    app.state.tracker, app.state.membership = tracker, membership
    limiter = limiter or RateLimiter()
    add_ask_route(app, verifier, tracker, server.provider, allowed_owner, accept_password, membership)
    add_account_routes(app, verifier, membership, limiter, accept_password, credentials,
                       tracker.store if tracker is not None else None,
                       **({"describe": setup.describe} if setup is not None else {}))
    add_drive_routes(app, verifier, membership, setup, limiter, accept_password)
    app.state.setup = setup
    add_tracker_routes(app, verifier, tracker, limiter, accept_password, allowed_owner, membership)
    return app


# The two approved hosted projects: production and dev (S007-AC03). Any other declared project is refused.
APPROVED_PROJECTS = ("lifebuckets-bd43d", "lifebuckets-dev")
# SPRINT-013's constrained Drive flow starts only in a project listed here (05's page 41, 32bc918c8178). Pablo's release
# adds lifebuckets-bd43d in one reviewed commit to main: no setting lifts it. scripts/chatkit/deploy.py keeps the same list.
CONSTRAINED_RELEASED_PROJECTS = ("lifebuckets-dev",)
# SPRINT-014: on dev, LIFEBUCKETS_ASSISTANT_EVERYONE=on gives every signed-in account the assistant and its command bar,
# so any test account can try it (Pablo, 17 December). Any other project refuses to start with it; production keeps
# its one owner. The owner UID stays required either way.
ASSISTANT_EVERYONE_PROJECTS = ("lifebuckets-dev",)


def configured_app():
    project = os.environ.get("CHATKIT_FIREBASE_PROJECT")
    production = os.environ.get("CHATKIT_ENV") == "production" or bool(os.environ.get("K_SERVICE"))
    # A declared non-demo project must satisfy the production contract, even outside Cloud Run.
    production = production or bool(project and not project.startswith("demo-"))
    owner = os.environ.get("CHATKIT_OWNER_UID", "").strip()
    everyone = os.environ.get("LIFEBUCKETS_ASSISTANT_EVERYONE", "").strip() == "on"
    if everyone and project not in ASSISTANT_EVERYONE_PROJECTS:
        raise ValueError("The assistant for every account is allowed only on dev")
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
        docs = FirestoreDocs(project)
        tracker = Tracker(GoogleSheets(), FirestoreLinkStore(project), share_with)
        gwi = google_component(docs, project)
    else:
        # Local runs keep links and members in the Firestore emulator's database of the same name, or in memory.
        emulated = os.environ.get("FIRESTORE_EMULATOR_HOST") == "127.0.0.1:8080"
        from server.gwi.simulated import MemoryDocs, SimulatedComponent
        docs = FirestoreDocs(project) if emulated else MemoryDocs()
        links = FirestoreLinkStore(project) if emulated else MemoryLinkStore()
        tracker = Tracker(SimulatedTracker(share_with or SIMULATED_SHARE_WITH), links, share_with or SIMULATED_SHARE_WITH)
        # The simulated Google shares the tracker's spreadsheets; its consent is a local stand-in for Google's page.
        gwi = SimulatedComponent(tracker.google, project=project, docs=docs,
                                 redirect_uri=os.environ.get("LIFEBUCKETS_OAUTH_REDIRECT_URI") or
                                 "http://127.0.0.1:4173/api/drive/callback",
                                 authorize_url="/api/drive/simulated/consent",
                                 flow="constrained" if os.environ.get(FLOW_SETTING) == "constrained" else "legacy")
    membership = Membership(docs)
    setup = DriveSetup(membership, gwi, tracker.store) if gwi is not None else None
    tracker.attach(membership, gwi)
    verifier = FirebaseVerifier(project)
    # SPRINT-013 phase 1's experiment endpoint (server/proof.py): only with LIFEBUCKETS_PROOF=on, which it refuses
    # anywhere but lifebuckets-dev and local runs, so a production start with the flag fails instead of serving it.
    # Without the flag the module isn't even imported, so its Drive client, which can create, never runs (05's page 41).
    proof = simulated_google = None
    if os.environ.get("LIFEBUCKETS_PROOF", "").strip() == "on":
        from server.proof import add_proof_routes, proof_component
        simulated_google = None if production else gwi.google
        proof = proof_component(os.environ, docs, project, simulated_google=simulated_google,
                                recorded=getattr(verifier, "google_subject", None))
    app = create_app(verifier, provider, allowed_owner=owner if production and not everyone else None,
                     tracker=tracker, accept_password=not production, membership=membership,
                     credentials=gwi.credentials if gwi is not None else None, setup=setup)
    if proof is not None:
        add_proof_routes(app, verifier, proof, simulated_google=simulated_google)
    return app


# The four settings Connect Google Drive needs in production (05's pages 24 and 29). With none of them, Drive stays off
# and its routes answer 503 drive_not_configured, so the rest of the app runs; with only some, the server refuses
# to start, since that is a misconfiguration.
DRIVE_SETTINGS = ("LIFEBUCKETS_OAUTH_CLIENT_ID", "LIFEBUCKETS_OAUTH_CLIENT_SECRET", "LIFEBUCKETS_OAUTH_REDIRECT_URI",
                  "LIFEBUCKETS_KMS_KEY")
FLOW_SETTING = "LIFEBUCKETS_DRIVE_FLOW"   # "constrained" (SPRINT-013), else SPRINT-012's legacy Connect
INTEGRATION_SETTING = "LIFEBUCKETS_INTEGRATION_ACCOUNT"
STATIC_CALLBACK = "/drive-callback.html"   # ADR-15: Google returns to a static page, which POSTs the code


def runtime_project():
    """The project the runtime's own credentials report (the metadata server on Cloud Run), or None."""
    try:
        import google.auth
        return google.auth.default()[1]
    except Exception:
        return None


def google_component(docs, project, environ=None, reported=runtime_project):
    """The integration component against real Google, from the environment, or None while Drive isn't configured."""
    environ = os.environ if environ is None else environ
    values = {key: environ.get(key, "").strip() for key in DRIVE_SETTINGS}
    if not any(values.values()):
        return None
    if not all(values.values()):
        raise ValueError("Connect Google Drive needs all of " + ", ".join(DRIVE_SETTINGS))
    flow = environ.get(FLOW_SETTING, "").strip() or "legacy"
    if flow not in ("legacy", "constrained"):
        raise ValueError(f"{FLOW_SETTING} must be constrained or unset")
    ending = STATIC_CALLBACK if flow == "constrained" else "/api/drive/callback"
    if not values["LIFEBUCKETS_OAUTH_REDIRECT_URI"].startswith("https://") or \
            not values["LIFEBUCKETS_OAUTH_REDIRECT_URI"].endswith(ending):
        raise ValueError(f"The OAuth redirect must be https://<hosting>{ending}")
    address = environ.get(INTEGRATION_SETTING, "").strip()
    if flow == "constrained":
        # A refused start, like the proof flag in production: the previous revision keeps serving (05's page 41).
        runtime = reported()
        if project not in CONSTRAINED_RELEASED_PROJECTS or (runtime is not None and runtime != project):
            raise ValueError("The constrained Drive flow isn't released for this project")
        if not address:
            raise ValueError(f"The constrained flow needs {INTEGRATION_SETTING}")
        if not address.endswith(f"@{project}.iam.gserviceaccount.com"):
            raise ValueError("The integration account must belong to this project (ADR-11)")
    from types import SimpleNamespace
    from server.gwi import HttpClient
    from server.gwi.audit import AuditManager
    from server.gwi.credentials import CredentialManager, GoogleTokens, KmsCipher
    from server.gwi.docs import GoogleDocsApi
    from server.gwi.drive import GoogleDriveApi
    from server.gwi.oauth import OAuthManager
    from server.gwi.sheets import GoogleSheetsApi
    http = HttpClient()
    tokens = GoogleTokens(http, values["LIFEBUCKETS_OAUTH_CLIENT_ID"], values["LIFEBUCKETS_OAUTH_CLIENT_SECRET"])
    cipher = KmsCipher(http, values["LIFEBUCKETS_KMS_KEY"])
    account = None
    if flow == "constrained":
        # SPRINT-013 (05's pages 41 and 43; S013-AC05, AC07): drive.file only, by Google subject, no merged grants, any
        # broader answer refused; the integration account reaches what members share, through IAM, with no key.
        from server.gwi import DRIVE_FILE_SCOPE, DRIVE_SCOPE
        from server.gwi.integration import IntegrationAccount
        credentials = CredentialManager(docs, cipher, tokens, project, default_scope=DRIVE_FILE_SCOPE)
        oauth = OAuthManager(docs, tokens, credentials, values["LIFEBUCKETS_OAUTH_CLIENT_ID"],
                             values["LIFEBUCKETS_OAUTH_REDIRECT_URI"], required_scope=DRIVE_FILE_SCOPE,
                             refused_scopes=(DRIVE_SCOPE,), include_granted_scopes=False, by_subject=True)
        account = IntegrationAccount(http, address).access_token
    else:
        credentials = CredentialManager(docs, cipher, tokens, project)
        oauth = OAuthManager(docs, tokens, credentials, values["LIFEBUCKETS_OAUTH_CLIENT_ID"],
                             values["LIFEBUCKETS_OAUTH_REDIRECT_URI"])
    return SimpleNamespace(credentials=credentials, oauth=oauth, audit=AuditManager(docs), drive_api=GoogleDriveApi(http),
                           sheets_api=GoogleSheetsApi(http), docs_api=GoogleDocsApi(http), flow=flow, account=account,
                           account_address=address or None)


app = configured_app()
