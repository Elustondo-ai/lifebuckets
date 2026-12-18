"""Provider boundary. The chat stays text-only: no identities, tokens, or lucket data cross it. The ask route's
answer (05's page 23) also sends what the user's current screen shows, as Pablo chose on 10 December 2026, and
nothing else: never an identity, a token or a row the screen does not show. LifeBuckets keeps nothing of it; OpenAI
keeps no stored application state (store=False) and does not train on it, though its abuse-monitoring logs may hold
the content for up to 30 days (05's page 31)."""
import asyncio
import json
import logging
import re
from collections.abc import AsyncIterator
from functools import cache
from pathlib import Path

from server.commands import COMMAND_INSTRUCTIONS, COMMAND_SCHEMA, NOT_SET, SCREEN_PREFIXES, shown_name

LOG = logging.getLogger("lifebuckets.provider")

# The instructions for the ask route's read-only help. The screen arrives as JSON in its own input message.
ASK_INSTRUCTIONS = (
    "You are the LifeBuckets assistant. You help with the one screen described in the JSON message: its phase, "
    "and the luckets it shows with their circles and squares. A circle is the lucket's condition: blue is the best "
    "condition, then green, white, yellow and red, the worst; blue never means done. A square is the plan for today: "
    "white Not planned, red Bad if missed, yellow Warning, green Under control, blue Done. You can read this screen "
    "only, and you change nothing. If asked to change a color, a phase or anything else, answer: \"I can't change "
    "anything yet. Tap the square yourself.\" Answer briefly and plainly, in the language of the question.")


# The one phrase table (SPRINT-015, C11): the simulated provider answers from it, and every test uses it. It lives
# with the page; the container has only the server, and there the real provider runs.
PHRASES = Path(__file__).resolve().parent.parent / "app" / "features" / "daily-cycle" / "voice-phrases.json"
SIMULATED_ANSWER = "This is a simulated answer for local testing. I read this screen only."


def said(words):
    """Words as the phrase table compares them: lowercase, straight apostrophes, single spaces, no closing stop."""
    return " ".join(words.lower().replace("\u2019", "'").split()).strip(" .!?")


@cache
def phrase_table():
    try:
        return json.loads(PHRASES.read_text(encoding="utf-8"))
    except OSError:
        return {"screens": {}, "phrases": []}


def table_screen(name):
    """A phrase's screen as the catalog names it: a fixture's variant counts as the screen it is like, and a fixture
    as the catalog's name for its body's screen ("feel" is check-in)."""
    screen = phrase_table()["screens"].get(name)
    if screen is None:
        return name
    if "like" in screen:
        return table_screen(screen["like"])
    return SCREEN_PREFIXES.get(screen["screen"], (screen["screen"],))[0]


def table_steps(steps, screen):
    """A table row's steps as the model would answer them, for this screen: `{Name}` becomes the one shown row of that
    name, the first of several accepted values is used, and Not set is "not-set". A control the screen doesn't list
    is kept, so the server's check refuses it. Returns (steps, say)."""
    answer = []
    for step in steps:
        control, value = step["control"], step.get("value", "")
        named = re.fullmatch(r"([a-z][a-z.-]*):\{(.+)\}", control)
        if named:
            wanted = named.group(2).lower()
            rows = [item for item in screen.get("items", [])
                    if wanted in (item["name"].lower(), shown_name(item["itemId"], item["name"]).lower())]
            if len(rows) != 1:
                return [], "Which one? I see " + (str(len(rows)) if rows else "no") + " row by that name."
            control = named.group(1) + ":" + rows[0]["itemId"]
        value = value[0] if isinstance(value, list) else value
        answer.append({"control": control, "value": NOT_SET if value is None else str(value), "text": step.get("text", "")})
    return answer, "Done."


class ProviderUnavailable(Exception):
    """A safe public error. Never attach a provider response body."""


class SimulatedProvider:
    mode = "simulated"

    async def transcribe(self, data: bytes, mime_type: str) -> str:
        return "Dictated message for local testing."

    async def answer(self, question: str, screen: dict) -> str:
        """A fixed answer, so tests and local runs never call a model."""
        return "This is a simulated answer for local testing. I read this screen only and change nothing."

    async def command(self, words: str, screen: dict) -> dict:
        """The phrase table's answer, so tests and local runs never call a model (E1). It never guesses (E3): words
        the table doesn't hold for this screen, or for any screen, get a plain answer and no step. A row's control is
        answered as the table has it, so one the screen doesn't list is the server check's to refuse."""
        text, here = said(words), SCREEN_PREFIXES.get(screen.get("screen"), (screen.get("screen"),))[0]
        rows = [row for row in phrase_table()["phrases"] if said(row["words"]) == text]
        mine = [r for r in rows if table_screen(r["screen"]) == here] or [r for r in rows if r["screen"] == "any"]
        # Of this screen's rows with these words, the first whose controls the screen lists (a list and a step of
        # detailed thinking share the words "next"), else the first.
        listed = {control["name"] for control in screen.get("controls", [])}
        row = next((r for r in mine if all(s["control"] in listed for s in table_steps(r["steps"], screen)[0])), None) or \
            next(iter(mine), None)
        if row is None or not row["steps"]:
            return {"steps": [], "say": SIMULATED_ANSWER}
        steps, say = table_steps(row["steps"], screen)
        return {"steps": steps, "say": say}

    async def reply(self, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        text = ("Hi! I'm your LifeBuckets assistant. This is a simulated reply for local testing. "
                "What would you like to talk about?") if len(messages) == 1 else (
                "I'm here to listen. This simulated follow-up confirms our conversation is connected.")
        for word in text.split(' '):
            await asyncio.sleep(0.025)
            yield word + ' '


class OpenAIProvider:
    mode = "openai"

    def __init__(self, key: str, model: str):
        from openai import AsyncOpenAI
        if not key or not model:
            raise ValueError("Server key and model are required")
        self.client = AsyncOpenAI(api_key=key, max_retries=0, timeout=30)
        self.model = model

    async def transcribe(self, data: bytes, mime_type: str) -> str:
        extensions = {"audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a"}
        media_type = mime_type.split(";", 1)[0].lower()
        try:
            async with asyncio.timeout(30):
                result = await self.client.audio.transcriptions.create(
                    model="gpt-4o-mini-transcribe",
                    file=(f"dictation.{extensions[media_type]}", data, media_type),
                )
            text = result.text.strip()
            if not text or len(text) > 2000:
                raise ProviderUnavailable("No usable transcription was received.")
            return text
        except asyncio.CancelledError:
            raise
        except ProviderUnavailable:
            raise
        except Exception:
            raise ProviderUnavailable("Dictation is unavailable right now. Please type instead.") from None

    async def answer(self, question: str, screen: dict) -> str:
        """One answer about the screen: fixed model, instructions and output limit, a 30-second limit, no retries,
        and store=False, so OpenAI keeps no stored application state; its abuse-monitoring logs may still hold the
        content for up to 30 days (05's page 31). A failure never carries the provider's body."""
        try:
            async with asyncio.timeout(30):
                response = await self.client.responses.create(
                    model=self.model,
                    instructions=ASK_INSTRUCTIONS,
                    input=[{"role": "user", "content": "The screen: " + json.dumps(screen, ensure_ascii=False)},
                           {"role": "user", "content": question}],
                    max_output_tokens=256,
                    store=False,
                )
            text = (response.output_text or "").strip()
            if response.status != "completed" or not text:
                raise ProviderUnavailable("No answer was received. Please try again.")
            return text
        except asyncio.CancelledError:
            raise
        except TimeoutError:
            raise ProviderUnavailable("The answer timed out. Please try again.") from None
        except ProviderUnavailable:
            raise
        except Exception:
            raise ProviderUnavailable("The assistant is unavailable right now. Please try again.") from None

    async def command(self, words: str, screen: dict) -> dict | None:
        """One command (page 55, C9): the screen as JSON data in its own message, the words in another, structured
        output in COMMAND_SCHEMA, no retries, 15 seconds and store=False. An incomplete or unreadable answer is None,
        which the server's check treats as not understood, never as part of the steps."""
        if "controls" in screen:
            # Squares before circles: the page finds a row's circle first, and the square is a mark's usual meaning.
            screen = {**screen, "controls": sorted(screen["controls"], key=lambda c: c["name"].startswith("circle:"))}
        try:
            async with asyncio.timeout(15):
                response = await self.client.responses.create(
                    model=self.model,
                    instructions=COMMAND_INSTRUCTIONS,
                    input=[{"role": "user", "content": "The screen: " + json.dumps(screen, ensure_ascii=False)},
                           {"role": "user", "content": words}],
                    text={"format": {"type": "json_schema", "name": "lifebuckets_command", "schema": COMMAND_SCHEMA,
                                     "strict": True}},
                    max_output_tokens=600,
                    store=False,
                )
        except asyncio.CancelledError:
            raise
        except TimeoutError:
            raise ProviderUnavailable("That took too long. Nothing changed.") from None
        except Exception as error:
            # Codes only, never the words or the screen: the error's class, HTTP status, and OpenAI's code and param.
            LOG.warning("command provider_error type=%s status=%s code=%s param=%s", type(error).__name__,
                        getattr(error, "status_code", None), getattr(error, "code", None), getattr(error, "param", None))
            raise ProviderUnavailable("The assistant is unavailable right now. Nothing changed.") from None
        if response.status != "completed":
            return None
        try:
            return json.loads(response.output_text or "")
        except ValueError:
            return None

    async def reply(self, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        try:
            async with asyncio.timeout(30):
                async with self.client.responses.stream(
                    model=self.model,
                    instructions="You are the LifeBuckets assistant. Greet warmly, then respond briefly and helpfully. You have no access to the user's life map or personal data. Do not claim otherwise.",
                    input=messages,
                    max_output_tokens=256,
                    store=False,
                ) as stream:
                    async for event in stream:
                        if event.type == "response.output_text.delta":
                            yield event.delta
                    response = await stream.get_final_response()
                    if response.status != "completed":
                        raise ProviderUnavailable("The reply could not finish. Please try a shorter message.")
        except asyncio.CancelledError:
            raise
        except TimeoutError:
            raise ProviderUnavailable("The reply timed out. Please try again.") from None
        except ProviderUnavailable:
            raise
        except Exception:
            raise ProviderUnavailable("GPT is unavailable right now. Please try again.") from None
