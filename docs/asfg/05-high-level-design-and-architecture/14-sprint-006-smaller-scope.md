# Sprint 006 scope check: are the 36 paths enough?

Pablo kept the 36 approved paths on 30 November 2026 and did not adopt 05's earlier proposal of 23. This page checks the revised [design](11-sprint-006-drive-design.md) against those paths.
**Result:** no path is missing, provided the design keeps the three choices below. Six paths are probably unused. Scope stays at 36 unless Pablo changes it.

```mermaid
flowchart LR
    scope["36 approved paths"]
    used["30 used by<br/>the design"]
    idle["6 probably unused"]
    miss["0 missing, if the<br/>three choices hold"]
    scope --> used & idle
    scope -.-> miss
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class used,miss ok
    class idle warn
```

*Figure: How the 36 paths split. "Probably unused" means the design does not need the path; 08 or 09 may still use it.*

## Used by the design

| Paths | What changes |
| --- | --- |
| `server/app.py`, `.md` | Mount and guard the Drive endpoints; production settings; refuse simulated Google and the memory store |
| `server/drive/` | OAuth, state, the grant store, the picked list, metadata reads, simulated Google |
| `server/Dockerfile`, `.dockerignore`, `.gcloudignore` | Copy and upload the new package, because each admits only `server/*.py` today |
| `server/pyproject.toml`, `requirements.lock` | Declare `httpx` and `google-auth`, already pinned, for Google and Secret Manager calls. The lock changes only if a library is added |
| `server/tests/` | Simulated-Google tests (04's methods) |
| `app/features/drive/`, `app/routes/drive.tsx`, `.md`, `app/routes.ts`, `.md`, `app/routes/home.tsx`, `.md` | The Drive page from 03's SC-08, its route, and the link beside "Assistant ↗" |
| `vite.config.ts`, `.md`, `e2e/serve.mjs`, `.md`, `e2e/drive/` | Proxy `/api/drive`; serve `/drive`; one browser journey with a fake Picker |
| `firebase.json`, `scripts/chatkit/deploy.py`, `.md` | Rewrites; grant secret and its IAM; client secret; Picker settings; release branch |
| The six taxonomy-fix paths | AC09, as Pablo decided (B6) |

## Probably unused

- `server/auth.py` and `.md`: the `FirebaseVerifier` is reused unchanged.
- `app/data/client.ts` and `.md`: `getChatToken()` already returns a checked ID token. 08 may still want a Drive-specific helper or message here.
- `scripts/chatkit/run.py` and `.md`: outside production, Drive defaults to simulated Google with an in-memory store, as the chat provider does.

## Three choices that keep the scope at 36

| If the design instead… | It would need, for Pablo's decision |
| --- | --- |
| stored the grant in Firestore | `tests/rules/ownership.test.mjs` and `.md`, as Planning's own conditional rule says, plus project-wide Firestore access for the service |
| put the Picker key and project number in the build | `app/data/config.ts` and `.md`, and perhaps `scripts/check-production.mjs` |
| added an npm types package for the Picker | `package.json` and `package-lock.json` |

One optional path: `e2e/build-shell.mjs`, but only if 03 wants SC-08's offline message when `/drive` is reloaded offline. No criterion requires that today.
