# Sprint 006 rescope: each user's life map reads and writes their own tracker

This page proposes the rescoped Sprint 006, for Pablo's decision, 00 Governance and the stages that checked it. It answers Pablo's "these data needs to come from this google spreadsheet" and replaces Planning's earlier drafts.
**Status.** Final draft by ASFG-07, 1 December 2026, after every stage reported. It starts no sprint and authorizes no code. Pages 08 to 22 in this folder are superseded history of the Drive-read sprint.

## Objective

On the hosted app, any signed-in Google user links a tracker spreadsheet they own, and their life map shows its Daily tab for the open day and writes color changes and the open day back to it, through the server's runtime identity.

```mermaid
flowchart TB
    t1["T1 tracker<br/>module"] --> t2["T2 routes and<br/>verified email"] --> t5
    t3["T3 browser data<br/>and offline copy"] --> t4["T4 screens"] --> t5["T5 test gate<br/>and suites"]
    t5 & t6["T6 release script<br/>and settings"] --> rev{"10 reviews; Pablo<br/>approves the release"} --> ac15["AC15 hosted check,<br/>then merge to main"]
```

*Figure: Task order. Code starts only after Pablo approves this definition and the sprint starts; every Google change and the release wait for his approval.*

The Cloud Run service reaches each user's sheet as its own identity, only after checking that the user owns it, and keeps each user's link in its own Firestore database, written only by the server. There is no user consent, OAuth client, secret, refresh token or Picker, and the Firestore life-map data stays untouched.

## Scope and tasks: 52 paths

09 implements all six tasks, 10 reviews, 11 releases on Pablo's approval, and Pablo runs AC15. Each task's "done when" and file list are 08's, on its [page 24](../08-low-level-design/24-sprint-006-tracker-browser-and-tasks.md#tasks-for-09); criteria are 04's final ones on its [page 14](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).

| # | Task | Criteria (S006-) | Exact paths |
| --- | --- | --- | --- |
| T1 | Tracker module | AC01, AC02, AC04 to AC07, AC09 to AC12 | `server/tracker.py`, `server/tracker.md`, `server/tests/test_tracker.py`, `server/tests/test_tracker.md` |
| T2 | Routes, check order, verified email | AC01, AC09 to AC12 | `server/app.py`, `server/app.md`, `server/auth.py`, `server/auth.md`, `server/tests/test_tracker.py` |
| T3 | Loading, nested view, day, edits, offline copy | AC02, AC03, AC05, AC06, AC08, AC12 | `app/data/client.ts`, `app/data/client.md`, `app/data/model.ts`, `app/data/model.md`, `app/data/model.test.ts`, `app/data/model.test.md`, `app/data/tracker-cache.ts`, `app/data/tracker-cache.md`, `app/data/tracker-cache.test.ts`, `app/data/tracker-cache.test.md` |
| T4 | Link form, buckets, rows, Close day, messages | AC01, AC03, AC04, AC06 to AC08, AC12 | `app/features/life-map/LifeMap.tsx`, `app/features/life-map/LifeMap.md`, `app/features/life-map/ColorPicker.tsx`, `app/features/life-map/ColorPicker.md`, `app/features/life-map/map.css`, `app/features/life-map/map.test.ts`, `app/features/life-map/map.test.md`, `app/routes/home.tsx`, `app/routes/home.md` |
| T5 | Local proxies, gate with the Python server, seed path, suites, rules test | AC13; tests for AC01 to AC10 and AC12 | `vite.config.ts`, `vite.config.md`, `e2e/serve.mjs`, `e2e/serve.md`, `e2e/inside.mjs`, `e2e/inside.md`, `scripts/fixtures/seed.mjs`, `scripts/fixtures/seed.md`, `e2e/app.spec.ts`, `e2e/app.spec.md`, `e2e/colors.spec.ts`, `e2e/colors.spec.md`, `e2e/matrix.spec.ts`, `e2e/matrix.spec.md`, `e2e/tracker/tracker.spec.ts`, `e2e/tracker/tracker.spec.md`, `tests/rules/ownership.test.mjs`, `tests/rules/ownership.test.md`, `firestore.links.rules`, `firestore.links.md`, `firebase.json` |
| T6 | Release branch, Google setup in `provision`, settings, rewrites | AC11, AC14; prepares AC15 | `scripts/chatkit/deploy.py`, `scripts/chatkit/deploy.md`, `firebase.json`, `server/tests/test_hosted.py`, `server/tests/test_hosted.md` |

Planning checked every path: 21 exist and 31 are new, 25 of them companion pages, and every changed source has its companion. `firebase.json` and `test_tracker.py` serve two tasks each. 00's count of 45 is the same set with `app/features/life-map/` and `e2e/tracker/` written as directories. Every criterion has a task, and every task names criteria.

## Deferred

- The History tab, with a snapshot when a day closes, so the cleared Day values are not kept for now; and background refresh.
- Removing the frozen Firestore copy and the spike's OAuth client and Picker key.

## Decisions

Pablo decided these on 1 December, as 00 relays them:
- **Second account, "Own tracker, self-serve":** any signed-in Google user shares their own tracker as Editor with `lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com` and pastes its link; Pablo links his the same way, and the Assistant stays owner-only. Links live in a separate Firestore database, `lifebuckets-links`, with `roles/datastore.user` conditioned on it alone; Pablo approved its small billed cost.
- **Offline, "Show last loaded, read-only":** on a trusted device, the last tracker loaded reopens offline, read-only, with its load time. Edits and the day need a connection, and sign-out deletes the copy.
- **Rows, "Collapsible per bucket" and "Current Focus" only:** colors first, so each row shows the circle, the square, the code, the name and Current Focus. Only the two colors are editable.
- **Release, "Sprint branch, then main":** 10's reviewed commit from `codex/sprint-006-tracker-sheet`, merged into `main` only after Pablo's hosted check passes.
- **Colors (OD-01):** 2 blue, 1 green, 0 white, -1 yellow, -2 red; a blank cell shows white, and picking white writes 0; any other value is unknown and read-only.
- **Open day:** the app opens the user's local date and keeps it, across days, until Close day, which ends it and blanks every Action Status - Day cell without saving the old values. The day lives in the "LifeBuckets" tab, which the server creates at link time if missing, its only structural change to a tracker.

Still for Pablo: approve this definition and commit the preserved work before the new branch. That work is the closeout receipt `.asfg/sprint-closeouts/a3078b61-72d0-4198-8f25-92213c5c0fd1.json` (SHA-256 `e4729c6bbc85`, unchanged and untracked; outcome "unfinished", all 13 criteria `UNVERIFIED`) and the Sprint 006 pages. At release he approves each Google change on 11's page 16.

## Alignment and readiness

Results as 00 forwards them, checked against each page. No page has a human review receipt, because Pablo deferred receipts.
- **02:** `ALIGNED` ([page 07](../02-purpose/07-sprint-006-rescope.md)), on three conditions: one truthful source, personal for each user, same names. Pablo knowingly chose white for blank.
- **03:** `ALIGNED` ([page 16](../03-system-model-and-use-cases/16-tracker-sheet-life-map.md)). **04:** 15 final criteria ([page 14](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md)), not yet approved by Pablo.
- **05:** confirmed, with three conditions ([page 17](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md)): prove the token scopes and the owner's email on the hosted service; links in their own database; production refuses simulation, and other runs refuse real Google.
- **06:** no spike; U1 to U6 are settled by the hosted check, with stop rules ([page 11](../06-viable-proof-of-concept/11-sprint-006-rescope-proof.md)). **08:** `READY_FOR_09`, as 00 relays it; 08's pages do not state it.
- **11:** [page 16](../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) lists four Google changes, one approval each, and the release steps.

Still open:
- **Assistant journey, for 08:** `e2e/chatkit/assistant.spec.ts` is outside the scope, but T5's gate starts the Python server, so the test now runs. It looks for a "Life" category and an `A1` row, and 08 names a row by its own label. The simulated tracker must provide them, or that test and its companion join the scope.
- **For 08 and 11:** 11 notes that a fresh release state makes `provision` add a new OpenAI key version unless `backend` may reuse the current one.
- **Hosted unknowns:** if the token scopes or the owner's email fail at AC15, every link fails closed and the design returns to 05.

**Recommendation: `NEEDS_DECISION`.** The one human choice is Pablo's approval of this definition and of the commit. With that, and 08's answer on the Assistant journey, Planning would record `READY_FOR_09` once the sprint starts with exactly these 52 paths and S006-AC01 to AC15.
