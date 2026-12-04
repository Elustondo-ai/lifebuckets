# Sprint 006 implementation tasks

These are ASFG-08's tasks for SPRINT-006, for 07 Planning to copy unchanged under its [work packages](../07-planning/16-sprint-006-work-breakdown.md) and for 09 Build and Test to do. Each task is linked to its commitment IDs, its exact scope paths and the scenarios that show it is done.
Only 08 changes what a task is; 09 raises issues and blockers on a task here. No task authorizes code before readiness, a Google change or a deployment.

```mermaid
flowchart TB
    spike["Spike: P1 and P2"]
    t234["T02 Settings,<br/>T03 Google interface,<br/>T04 Stores and states"]
    t05["T05 Endpoints"]
    t06["T06 Picker token, picked"]
    t10["T10 Page"]
    t11["T11 Picker"]
    t08["T08 Server tests"]
    t13["T13 Journey, after T12"]
    t09["T09 Deploy tests, after T14"]
    t16["T16 Whole sprint,<br/>also after T01, T07, T15"]
    t17["T17 Hosted check"]
    t234 --> t05 --> t06 & t10
    spike -.-> t06 & t11
    t06 & t10 --> t11
    t06 --> t08
    t11 --> t13
    t08 & t13 & t09 --> t16 --> t17
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class spike,t06,t11 wait
```

*Figure: What each task waits for. Amber tasks wait for the spike's P1 and P2; the rest can start without them.*

| ID | Task, done when | WP | IDs (S006-) | Scope paths | Waits for |
| --- | --- | --- | --- | --- | --- |
| T01 | The three taxonomy readers use the file's current path, each with its companion ([page 19](19-sprint-006-taxonomy-and-release.md)); D29 | WP1 | REGRESSION, COMPANIONS | `e2e/app.spec.ts`, `e2e/app.spec.md`, `scripts/fixtures/seed.mjs`, `scripts/fixtures/seed.md`, `scripts/production/initialize-owner.mjs`, `scripts/production/initialize-owner.md` | None |
| T02 | Drive settings are read and refused as on [page 17](17-drive-simulated-google-and-settings.md); with Drive off, chat is unchanged; D25, D26 | WP2 | SECRETS, READ-ONLY | `server/app.py`, `server/app.md`, `server/drive/` | None |
| T03 | The Google interface, `GoogleOAuth` and `SimulatedGoogle` with canaries, switches and a call record (page 17) | WP2 | MINIMUM-SCOPE, APPROVED-ONLY, READ-ONLY, SECRETS | `server/drive/` | None |
| T04 | Both grant stores and the state values ([page 16](16-drive-grant-states-and-storage.md)); D36, D37 | WP2 | CONNECT, DISCONNECT, SECRETS | `server/drive/` | None |
| T05 | The shared rules, status, connect, callback, read and disconnect ([pages 12](12-drive-endpoint-rules.md) to [14](14-drive-endpoints-files.md)), mounted in `create_app` | WP2 | CONNECT, MINIMUM-SCOPE, APPROVED-ONLY, OWNER-ONLY, DISCONNECT, REVOKE | `server/drive/`, `server/app.py`, `server/app.md` | T02 to T04 |
| T06 | picker-token and picked (page 14) | WP2 | APPROVED-ONLY, OWNER-ONLY, SECRETS | `server/drive/` | T05; P1, P2 |
| T07 | `httpx` and `google-auth` are declared as direct dependencies; the lock changes only if a library is added | WP2 | SECRETS | `server/pyproject.toml`, `server/requirements.lock` | None |
| T08 | Every Py scenario on [pages 20](20-sprint-006-scenarios-ac01-ac06.md) and [21](21-sprint-006-scenarios-ac07-ac13.md) except D31 and D32 passes | WP3 | CONNECT to READ-ONLY, OWNER-ONLY, SECRETS | `server/tests/` | T05, T06 |
| T09 | D31 and D32 pass | WP3 | RELEASE-BRANCH, HOSTED | `server/tests/` | T14 |
| T10 | The Drive page without the Picker: route, map link, states, connect and fallback, read, read by link, disconnect ([pages 15](15-drive-connect-and-picker-flow.md), [18](18-drive-page-states.md)) | WP4 | CONNECT, APPROVED-ONLY, OWNER-ONLY, DISCONNECT, REVOKE | `app/features/drive/`, `app/routes/drive.tsx`, `app/routes/drive.md`, `app/routes.ts`, `app/routes.md`, `app/routes/home.tsx`, `app/routes/home.md` | T05 |
| T11 | Picker loading and the token handoff (page 15) | WP4 | APPROVED-ONLY, SECRETS | `app/features/drive/` | T06, T10; P1 |
| T12 | The Vite proxy and preview server pass `/api/drive` to the Python server and serve `/drive` | WP5 | REGRESSION | `vite.config.ts`, `vite.config.md`, `e2e/serve.mjs`, `e2e/serve.md` | None |
| T13 | Every Web scenario passes, with the Picker stand-in and the storage scan | WP5 | CONNECT to READ-ONLY, OWNER-ONLY | `e2e/drive/` | T10 to T12 |
| T14 | `RELEASE_BRANCH` and the Drive release steps (page 19) | WP6 | RELEASE-BRANCH, HOSTED, SECRETS | `scripts/chatkit/deploy.py`, `scripts/chatkit/deploy.md` | Branch name (R1) |
| T15 | The container and upload allowlists include `server/drive/*.py`; Hosting sends `/api/drive` and `/api/drive/**` to the service | WP6 | HOSTED | `server/Dockerfile`, `.dockerignore`, `.gcloudignore`, `firebase.json` | None |
| T16 | D29 passes, the leak scan holds, skipped tests are listed, and companions are listed from the diff and read | WP7 | REGRESSION, SECRETS, OWNER-ONLY, COMPANIONS | None | All above |
| T17 | D30, under 04's hosted protocol | WP8 | HOSTED | None | T16, B5, B9 |

"CONNECT to READ-ONLY" is 07's shorthand for the eight IDs from S006-CONNECT through S006-READ-ONLY.
No task uses `server/auth.py`, `app/data/client.ts`, `scripts/chatkit/run.py` or their companions: these specs need no change there, as 05 expected. 09 raises a blocker here if implementation finds otherwise.
