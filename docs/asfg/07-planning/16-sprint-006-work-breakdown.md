# Sprint 006 work breakdown

This page splits the [Sprint 006 plan](15-sprint-006-plan.md) into nine work packages, WP0 to WP8. Each one has its exact scope paths, 08's tasks, an owner and the commitment IDs it serves. It is for 09, which does the tasks.
**Status.** Draft by ASFG-07, 30 November 2026, with 08's tasks folded in. The "What" column quotes the owning stage word for word, and the IDs are the union of each package's tasks; Planning only groups and orders the work.

```mermaid
flowchart TB
    wp0["WP0 Spike<br/>outside the repository"]
    wp1["WP1 Taxonomy<br/>path fix"]
    wp2["WP2 Server<br/>Drive package"]
    wp3["WP3 Server tests,<br/>simulated Google"]
    wp4["WP4 Drive page"]
    wp5["WP5 Local runs and<br/>browser journey"]
    wp6["WP6 Packaging<br/>and release"]
    wp7["WP7 Whole-sprint<br/>check"]
    wp8["WP8 Pablo's<br/>hosted check"]
    wp0 --> wp2 & wp4
    wp2 --- wp3
    wp2 --> wp4 --> wp5
    wp2 --> wp6
    wp1 & wp3 & wp5 & wp6 --> wp7 --> wp8
```

*Figure: The packages and what each waits for. WP2 and WP3 are written together, test first. WP1 has no technical dependency, but like all code it waits for readiness.*

## Work packages

| WP | Exact scope paths | What, quoted from the owner | [Tasks](22-sprint-006-tasks.md) | IDs (S006-) | Owner |
| --- | --- | --- | --- | --- | --- |
| WP0 | None. The result page goes in `docs/asfg/06-viable-proof-of-concept/` | "P1: the Picker accepts an access token the server minted. P2: a later server token reads the file that was picked." ([06](../06-viable-proof-of-concept/07-sprint-006-poc-decision.md)) | None: outside the sprint | CONNECT, MINIMUM-SCOPE, APPROVED-ONLY, SECRETS | 06, with Pablo |
| WP1 | `e2e/app.spec.ts`, `e2e/app.spec.md`, `scripts/fixtures/seed.mjs`, `scripts/fixtures/seed.md`, `scripts/production/initialize-owner.mjs`, `scripts/production/initialize-owner.md` | "the taxonomy test and both scripts read the taxonomy from its current path" ([AC09](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md)) | T01 | REGRESSION, COMPANIONS | 09 |
| WP2 | `server/drive/`, `server/app.py`, `server/app.md`, `server/pyproject.toml`, `server/requirements.lock`, `server/auth.py`, `server/auth.md` | "State for the callback, code exchange, scope check, token refresh, the picked list, metadata reads, revocation; simulated Google and an in-memory store outside production"; "Apply the chat's 401 and 403 rule to every endpoint the browser calls" ([05](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md)) | T02 to T07 | CONNECT to READ-ONLY | 09 |
| WP3 | `server/tests/` | "Simulated Google records each consent address with its scopes, each token exchange, refresh and revocation, and each Drive request with its method and resource." ([04](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md)) | T08, T09 | CONNECT to READ-ONLY, RELEASE-BRANCH, HOSTED | 09 |
| WP4 | `app/features/drive/`, `app/routes/drive.tsx`, `app/routes/drive.md`, `app/routes.ts`, `app/routes.md`, `app/routes/home.tsx`, `app/routes/home.md`, `app/data/client.ts`, `app/data/client.md` | "Connect in a popup; open the Picker; show the status, the picked files and a read; read by link; disconnect" ([05](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md)) | T10, T11 | CONNECT, APPROVED-ONLY, OWNER-ONLY, DISCONNECT, REVOKE, SECRETS | 09 |
| WP5 | `vite.config.ts`, `vite.config.md`, `e2e/serve.mjs`, `e2e/serve.md`, `e2e/drive/`, `scripts/chatkit/run.py`, `scripts/chatkit/run.md` | "Proxy `/api/drive`; serve `/drive`; one browser journey with a fake Picker" ([05](../05-high-level-design-and-architecture/14-sprint-006-smaller-scope.md)) | T12, T13 | CONNECT to READ-ONLY, REGRESSION | 09 |
| WP6 | `server/Dockerfile`, `.dockerignore`, `.gcloudignore`, `firebase.json`, `scripts/chatkit/deploy.py`, `scripts/chatkit/deploy.md` | "Copy and upload the new package"; "Rewrites; grant secret and its IAM; client secret; Picker settings; release branch" ([05](../05-high-level-design-and-architecture/14-sprint-006-smaller-scope.md)) | T14, T15 | SECRETS, RELEASE-BRANCH, HOSTED | 09 |
| WP7 | None new | All suites (AC09), the leak scan (AC07, AC12, AC13) and the companions check | T16 | OWNER-ONLY, SECRETS, REGRESSION, COMPANIONS | 09, then the sprint review |
| WP8 | None | AC10, under 04's hosted evidence protocol | T17 | HOSTED | Pablo; 11 keeps the record |

"CONNECT to READ-ONLY" means the eight IDs from S006-CONNECT through S006-READ-ONLY in the [brief's table](13-sprint-006-alignment-brief.md#material-commitments). Together WP1 to WP6 cover all 36 scope paths exactly once; Planning checked this by script.
No task uses six paths: `server/auth.py`, `app/data/client.ts` and `scripts/chatkit/run.py`, with their companions, as 05 expected. They stay in scope unless Pablo changes it.

## Tasks from 08

08 published its 17 tasks on 30 November 2026; [page 22](22-sprint-006-tasks.md) quotes them unchanged. Every task names a commitment ID, every ID has a task, and no task touches a path outside its package; Planning checked this by script. WP0 has no task, as 06 asked.

## Boundaries

- Code changes only the 36 paths. The spike's script stays outside the repository and is deleted afterwards, as [06's plan](../06-viable-proof-of-concept/08-sprint-006-spike-plan.md) says.
- 05's [three choices](../05-high-level-design-and-architecture/14-sprint-006-smaller-scope.md#three-choices-that-keep-the-scope-at-36) keep the scope at 36: no Firestore store, no Picker settings in the build, no npm types package. Breaking one is a scope change for Pablo.
- No agent makes a Google Cloud change, deploys, or sees or types a Google credential.
