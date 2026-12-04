# Gate steps inside the emulators

[Source: inside.mjs](inside.mjs) runs inside `firebase emulators:exec` (started by `e2e/run.mjs`), so the Auth and Firestore emulators are up and their environment variables set.

```mermaid
sequenceDiagram
    participant G as inside.mjs
    participant E as Emulators
    participant P as Python server :8001
    participant W as Playwright
    G->>E: load firestore.rules and firestore.links.rules per database
    G->>E: seed accounts and link records
    G->>P: start (simulated provider and tracker)
    G->>P: reset the simulated tracker with the taxonomy tabs
    G->>W: playwright test [file filters]
```

*Figure: The browser gate. The rules mode only runs the rules test.*

## Arguments

`node e2e/inside.mjs <mode> [playwright arguments]`, where mode is `browser` (the suites), `review` (keep the servers up for a person) or `rules`. Extra arguments go to Playwright, such as `e2e/tracker`. It exits 1 if any step or test fails.

## What it guarantees

- Port 8001 must be free; it never reuses an unknown service.
- The Python server gets `CHATKIT_FIREBASE_PROJECT=demo-lifebuckets`, the simulated provider and tracker, and the emulator hosts. Production settings, OpenAI keys and Google credentials are removed from its environment, so no live Google or OpenAI call is possible.
- firebase-tools 15.30.0 loads no rules file once `firebase.json` lists two databases, so this script loads each database's rules through the emulator's per-database endpoint.
- Every child process stops when the gate ends or is interrupted.

Collaborators: [seed.md](../scripts/fixtures/seed.md), [serve.md](serve.md), the server's [app.md](../server/app.md).
