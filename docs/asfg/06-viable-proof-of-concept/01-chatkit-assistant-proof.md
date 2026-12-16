# The ChatKit Assistant proof

In September 2026, Sprint 004 tested whether LifeBuckets could add a chat page backed by GPT without changing how the application is built or hosted. Until then LifeBuckets was a static React app on Firebase Hosting, with no server code of its own and no AI features.
The person this was for is Pablo, the owner and only user. Pablo wanted to open an Assistant page, ask GPT to say hello and send a follow-up, while the life map kept working as before.

![Phone screenshot of the Assistant page. The LifeBuckets header and a Life map back link sit above an Assistant title with a New chat button. GPT's two-sentence answer about San Martín fills the middle, with the composer and a note that chats are temporary at the bottom.](../../09-engineering/sprint-004/assistant-live-phone.png)

*Figure 1: The Assistant during the live GPT check on 12 September 2026, at 390 px phone width, after a real follow-up question. Synthetic local account, local Firebase emulators. [`live-check.mjs`](../../../e2e/chatkit/live-check.mjs) writes this file, so it stays in its test folder. Rerunning the check overwrites it; the September capture is kept at commit `5737a9b`. Today's page differs: it has a microphone button and different wording at the bottom (see [proof versus code](03-proof-versus-code-today.md)).*

## The questions it had to answer

The Sprint 004 plan (`docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md` at commit `5737a9b`) states one goal, "prove one authenticated conversation … to GPT and back", plus acceptance checks. The five hypotheses below restate that goal and those checks; the restatement is ours.

| | Hypothesis |
| --- | --- |
| H1 | OpenAI's Python ChatKit server can sit beside the static app and stream replies to the React ChatKit widget, with no backend rewrite. |
| H2 | The existing Firebase sign-in can authenticate chat on the server: the owner comes from a verified token, and nobody can reach another owner's threads. |
| H3 | The permanent OpenAI key stays on the server, out of bundles, browser storage, responses and logs. |
| H4 | A real GPT model replies to a greeting and a follow-up that depends on context, within a budget of US$0.10. |
| H5 | The Assistant leaves the life map alone: going back keeps unsent color edits, and no life-map data reaches GPT. |

## How the experiment was set up

```mermaid
flowchart TB
    W["React ChatKit widget<br/>/assistant page"] -->|"POST /api/chatkit<br/>with Firebase ID token"| P["Local review server<br/>port 4173, piped proxy"]
    P --> S["Python ChatKit server<br/>FastAPI, port 8001"]
    S -->|"verify token"| E["Auth emulator<br/>synthetic accounts"]
    S --> M["Threads in memory<br/>per owner, 30 min"]
    S -->|"default"| SIM["Simulated provider<br/>no network"]
    S -.->|"opt-in live run"| O["OpenAI<br/>gpt-4.1-mini"]
```

*Figure 2: The local proof. Solid lines ran in every test; the dotted line ran only in the paid live check. The proxy is in [`e2e/serve.mjs`](../../../e2e/serve.mjs) and the launcher in [`scripts/chatkit/run.py`](../../../scripts/chatkit/run.py).*

- **Runtime choice.** Pablo chose a small Python service because OpenAI's documented ChatKit server SDK is Python (the integration design and readiness decisions, `02-integration-design.md` and `03-readiness-decisions.md` in the same sprint folder). The browser stayed React and TypeScript.
- **Bounded on purpose.** Excluded: dictation, attachments, voice, tools, life-map context, saved chat history and any cloud resource. Proposed limits were 2,000 characters a message, 256 output tokens, one reply at a time, 10 requests a minute and 30 seconds per reply.
- **Two kinds of evidence.** A simulated provider ran through the real SDK and widget for every test. A separate live check spent real money with Pablo's explicit approval.

## Reproducing it

- **Setup.** Create `server/.venv` with Python 3.12 to 3.14 and install `server/requirements.lock`. The emulators need Java 21.
- **Simulated run.** Run `npm run local` and `npm run chat:server` in two terminals. Open `http://127.0.0.1:4173`, sign in with a synthetic account from [`seed.mjs`](../../../scripts/fixtures/seed.mjs), choose Assistant, then Say hello.
- **Live run.** Paid, and only with authorization: `npm run chat:server -- --provider openai --model gpt-4.1-mini`, with the key in the ignored `.env.local`. The browser check is [`live-check.mjs`](../../../e2e/chatkit/live-check.mjs).
- **Known obstacle.** At `5737a9b` the seed script reads a taxonomy path that no longer exists ([Context finding 1](../01-context-and-domain-analysis/10-repository-drift.md)), so `npm run local` may stop while seeding. Not tried here.

Results are in [what the proof showed](02-chatkit-proof-results.md).
