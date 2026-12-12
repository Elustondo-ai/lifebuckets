"""Provider boundary. The chat stays text-only: no identities, tokens, or lucket data cross it. The ask route's
answer (05's page 23) also sends what the user's current screen shows, as Pablo chose on 10 December 2026, and
nothing else: never an identity, a token or a row the screen does not show. LifeBuckets keeps nothing of it; OpenAI
keeps no stored application state (store=False) and does not train on it, though its abuse-monitoring logs may hold
the content for up to 30 days (05's page 31)."""
import asyncio
import json
from collections.abc import AsyncIterator

# The instructions for the ask route's read-only help. The screen arrives as JSON in its own input message.
ASK_INSTRUCTIONS = (
    "You are the LifeBuckets assistant. You help with the one screen described in the JSON message: its phase, "
    "and the luckets it shows with their circles and squares. A circle is the lucket's condition: blue is the best "
    "condition, then green, white, yellow and red, the worst; blue never means done. A square is the plan for today: "
    "white Not planned, red Bad if missed, yellow Warning, green Under control, blue Done. You can read this screen "
    "only, and you change nothing. If asked to change a color, a phase or anything else, answer: \"I can't change "
    "anything yet. Tap the square yourself.\" Answer briefly and plainly, in the language of the question.")


class ProviderUnavailable(Exception):
    """A safe public error. Never attach a provider response body."""


class SimulatedProvider:
    mode = "simulated"

    async def transcribe(self, data: bytes, mime_type: str) -> str:
        return "Dictated message for local testing."

    async def answer(self, question: str, screen: dict) -> str:
        """A fixed answer, so tests and local runs never call a model."""
        return "This is a simulated answer for local testing. I read this screen only and change nothing."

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
