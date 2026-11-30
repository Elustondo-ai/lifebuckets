# How LifeBuckets is tested

LifeBuckets has four npm test suites, a hosted-configuration check and one opt-in hosted recovery check. Together they cover the React web app, the Firestore security rules and the Python chat server.
Everything runs on one machine against local Firebase emulators and synthetic accounts; no suite touches the production project.
This page describes the test code at commit `5737a9b`. It was read, not run.

```mermaid
flowchart TB
    unit["npm run test:unit"]
    chat["npm run test:chat"]
    rules["npm run test:rules"]
    e2e["npm run test:e2e"]
    runner["e2e/run.mjs<br/>refuses live projects and busy ports"]
    build["npm run build"]
    emu["Auth and Firestore emulators<br/>project demo-lifebuckets"]
    seed["Seed synthetic owners<br/>scripts/fixtures/seed.mjs"]
    pw["Playwright in Chromium<br/>e2e/*.spec.ts"]
    rt["Rules tests<br/>tests/rules/"]
    vt["Vitest<br/>app/**/*.test.ts"]
    py["pytest<br/>server/tests/"]
    unit --> vt
    chat --> py
    rules --> runner
    e2e --> runner
    runner -->|"browser mode"| build
    build --> emu
    runner -->|"rules mode"| emu
    emu -->|"rules mode"| rt
    emu -->|"browser mode"| seed
    seed --> pw
```

*Figure: Only the rules and browser suites need the emulators. The browser suite builds the app, seeds synthetic data and then drives Chromium. Read from `package.json`, `e2e/run.mjs` and `e2e/inside.mjs`.*

## The suites

| Suite | Command | What it checks | Files |
| --- | --- | --- | --- |
| Unit | `npm run test:unit` | Data model, local color store, configuration and map helpers | 4 files in `app/` |
| Rules | `npm run test:rules` | Owners read only their own rows; every browser write is denied | `tests/rules/ownership.test.mjs` |
| Browser | `npm run test:e2e` | Map, colors, matrix, offline restart, sign-out cleanup, Assistant | `app`, `colors`, `matrix` and `chatkit/assistant` specs |
| Chat server | `npm run test:chat` | Auth, owner isolation, limits, expiry, provider errors, dictation, hosted refusals | `test_chat.py`, `test_hosted.py` |
| Hosted config | `node --test e2e/chatkit/production-config.test.mjs` | Hosted build refuses a missing domain key or a wrong target | 1 file |
| Hosted recovery | Playwright with `CHATKIT_HOSTED_CHECK=1` | Expired chat and New chat recovery against a backend on port 8002 | `e2e/chatkit/hosted.spec.ts` |

`npm run typecheck` and `npm run build` are the remaining gates. The Assistant spec skips itself unless `npm run chat:server` is running, and the hosted recovery spec skips unless opted in.
The chat suite needs the Python environment in `server/.venv`, described in [local review setup](03-local-review-setup.md).

## What the suites do not cover

Across the sprint records the same gaps recur: no Safari or Firefox run, no physical phone and no assistive-technology session.
Production behavior (Cloud Run, Hosting, live sign-in) is outside these suites. The deployment records belong to 11 Operations; see the [migration record](12-migration-record.md).
