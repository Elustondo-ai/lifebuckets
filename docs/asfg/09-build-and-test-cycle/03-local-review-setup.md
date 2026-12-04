# Local review setup

A reviewer or developer can run the whole of LifeBuckets on one computer: the web app, emulated Firebase services with synthetic accounts, and the chat server with simulated replies.
This guide combines `docs/09-build-and-test/sprint-001-setup.md` and `docs/09-engineering/sprint-004/README.md` at commit `5737a9b`, checked against `package.json` and the launch scripts at commit `5737a9b`.

> **Expect a failure today.** `npm run local` seeds data from a path that no longer exists, so it will probably stop before the app opens. See [current state and gaps](02-current-state-and-gaps.md). These steps were last carried out in September 2026.

```mermaid
flowchart TB
    browser["Browser<br/>127.0.0.1:4173"]
    app["Review server<br/>e2e/serve.mjs"]
    auth["Auth emulator<br/>127.0.0.1:9099"]
    fs["Firestore emulator<br/>127.0.0.1:8080"]
    chat["Chat server<br/>127.0.0.1:8001"]
    llm["OpenAI<br/>only with --provider openai"]
    browser --> app
    browser -->|"sign-in"| auth
    browser -->|"owner reads"| fs
    app -->|"/api/chatkit"| chat
    chat -.->|"optional, paid"| llm
```

*Figure: `npm run local` starts the review server and both emulators; `npm run chat:server` starts the chat server. Everything binds to loopback. The dashed call happens only when the real provider is chosen.*

## Install once

Use Node 22.12 or later below 25 (the records used Node 24), Java 21 for the emulators, and Python 3.12–3.14 for the chat server. The downloads need internet access.

```sh
npm ci --include=dev
PLAYWRIGHT_BROWSERS_PATH=.cache/browsers npx playwright install chromium
npx firebase setup:emulators:firestore
python3 -m venv server/.venv
server/.venv/bin/python -m pip install -r server/requirements.lock
```

## Run

1. `npm run local` builds the app, starts the emulators, seeds synthetic owners and serves the app. It prints the synthetic sign-in when ready; the accounts are defined in `scripts/fixtures/seed.mjs` and exist only in the emulator.
2. In a second terminal, `npm run chat:server` starts the chat server with simulated replies, which make no OpenAI calls.
3. Open http://127.0.0.1:4173, sign in, and choose **Remember data on this trusted device** to test offline restart.

Ctrl+C stops the services. The runner refuses to start if ports 4173, 8080 or 9099 are busy, and rerunning recreates the synthetic records. The seeded business day is 9 September 2026.

## Real GPT, optionally

`npm run chat:server -- --provider openai --model <model>` uses a real model. Only the Python process reads the key, from the Git-ignored `.env.local`. Each request is billed: Sprint 004 ran under a US$0.10 budget the owner approved for that check.
