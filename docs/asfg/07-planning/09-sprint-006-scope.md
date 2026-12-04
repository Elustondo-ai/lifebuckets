# Sprint 006 scope: the files implementation would touch

Sprint scope limits which files implementation may change; it does not decide the design.
Planning chose these paths by reading the code at commit `170a0fe`. The browser already reaches the Python chat server through a same-origin Hosting rewrite of `/api/chatkit`, checked with the owner's Firebase ID token.
The list assumes Drive endpoints join that server under `/api/drive` in the same way. 05 Architecture must confirm or replace this assumption ([blocker B3](11-sprint-006-blockers.md)).

```mermaid
flowchart LR
    ui["Browser<br/>app/features/drive/<br/>app/routes/drive.tsx"]
    host["Hosting rewrite<br/>/api/drive<br/>firebase.json"]
    srv["Python server<br/>server/app.py<br/>server/drive/"]
    auth["Owner check<br/>server/auth.py"]
    google["Google OAuth<br/>and Drive API"]
    sec["Secret Manager<br/>scripts/chatkit/deploy.py"]
    ui --> host --> srv
    srv --> auth
    srv --> google
    sec -.->|"OAuth client secret"| srv
```

*Figure: The path a Drive request would take, labelled with the files in scope. Google and Secret Manager are outside the repository.*

## Proposed scope: 30 entries

| Component | Exact paths | Why |
| --- | --- | --- |
| Server endpoints | `server/app.py`, `server/app.md`, `server/auth.py`, `server/auth.md`, `server/drive/` | Mount connect, callback, approve, read and disconnect endpoints and their production checks. Reuse the owner check. A new package holds the OAuth flow, the approved-resource check, a read-only Drive adapter and a simulated Google provider. |
| Server build | `server/pyproject.toml`, `server/requirements.lock`, `server/Dockerfile`, `.dockerignore`, `.gcloudignore` | A locked Google client dependency; the container and upload allowlists currently admit only `server/*.py`. |
| Server tests | `server/tests/` | Drive tests and the production-configuration refusal tests. |
| Browser | `app/features/drive/`, `app/routes/drive.tsx`, `app/routes/drive.md`, `app/routes.ts`, `app/routes.md`, `app/routes/home.tsx`, `app/routes/home.md`, `app/data/client.ts`, `app/data/client.md` | A Drive page to connect, approve, see status, read a file by link and disconnect; its route; a link from the map; the current ID token for Drive requests. |
| Local runs and browser tests | `vite.config.ts`, `vite.config.md`, `e2e/serve.mjs`, `e2e/serve.md`, `e2e/drive/`, `scripts/chatkit/run.py`, `scripts/chatkit/run.md` | Proxy `/api/drive` and serve `/drive` locally; browser tests against simulated Google, plus an opt-in hosted check. |
| Release | `firebase.json`, `scripts/chatkit/deploy.py`, `scripts/chatkit/deploy.md` | Rewrites before the app fallback; bind the OAuth client secret; remove the release script's hard-coded Sprint 004 branch. |

Each `.md` path is the source companion that ASFG requires beside every maintained source file. Directory entries hold their own companions.

## Conditional additions

- **If 05 stores credentials or approvals in Firestore:** `tests/rules/ownership.test.mjs` and `tests/rules/ownership.test.md`, to prove browsers can neither read nor write them. `firestore.rules` already denies unknown paths; add it only if 05 requires a rule change.
- **If Pablo repairs the regression gate inside this sprint ([B6](11-sprint-006-blockers.md)):** `e2e/app.spec.ts`, `e2e/app.spec.md`, `scripts/fixtures/seed.mjs`, `scripts/fixtures/seed.md`, `scripts/production/initialize-owner.mjs` and `scripts/production/initialize-owner.md`.

## Deliberately left out

`app/shell/` and `e2e/build-shell.mjs`: the offline shell already passes all `/api/` traffic to the network.
`scripts/check-production.mjs`: it already rejects alternate API endpoints in hosted builds.
The life map, local colors, Assistant chat and its provider stay untouched, and so does anything for Sheets (Sprint 007).
All 30 entries and both conditional groups pass the sprint CLI's own path validator; that check changed no state.
