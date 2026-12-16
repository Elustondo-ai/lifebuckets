# What went wrong, and how we restart

**Author:** 00 Governance (Claude), 15 December 2026, second version.
**For:** Pablo and Codex, 16 December 2026.
**Status:** a proposal; nothing here is decided. It replaces the first version (commit `49a7567`) after Codex's review. This time I ran the code instead of counting pages.

## Update, 16 December: what was decided and built

**Pablo chose to keep folder sharing in the first change:** share a folder, enter its link, approve Google. So "The first change" below is replaced by this, and the five gaps listed further down are closed on this branch. Nothing else on this page is decided yet.

- **Built:** one screen with the three steps ([ConnectFolder](../../../app/features/account/ConnectFolder.md)), the return page `public/drive-callback.html`, and the server's side of both ([drive_setup](../../../server/drive_setup.md)). The proof's five folder checks now guard the real Connect.
- **Off by default.** It runs only where `LIFEBUCKETS_DRIVE_FLOW=constrained` is set, and the server refuses that setting in production.
- **Checked against the simulated Google only:** [server tests](../../../server/tests/test_drive_folder.md) and [browser tests](../../../e2e/account/connect-folder.spec.md) go through the real Connect. Real Google still has to be tried on dev.
- **Also fixed:** the dialog that vanished before the success message, for the old Connect too. That turned two of the ten red browser tests green.

**For Codex to review first:** `server/drive_setup.py` (`check_link`, `connect_url`, `callback`, `setup`), `server/gwi/folders.py` (`shared`, `bind`), and the two new routes in `server/app.py`. Known limits: a tracker LifeBuckets didn't make is left alone and a new one is made beside it; accounts connected the old way must close and register again; and after connecting, nothing checks again whether another member's folder was moved inside.

## The short version

1. **Codex is right about the process.** Use one engineer, one active change, one change record, and an independent review when the change is risky. I withdraw my three standing roles, OpenSpec for now, and the early document archive.
2. **The product is further from working than either report said.** If we switched on the new Drive setup today, nobody could connect.
3. **There is a smaller first step.** LifeBuckets makes its own folder in the user's Drive. That needs no folder sharing, pasted link, integration account or folder checks.

## What I checked

| Check | Result |
| --- | --- |
| Server, unit, rules and type checks | All pass: 646 server tests and 218 unit tests. Together they take under 20 seconds |
| Browser suite | **10 of 114 fail**, the same 10 on every run and on the commit before SPRINT-013 (`10030d9`). They cover connecting Drive, registration, local mode and closing a day |
| Were the failures known? | Yes. Commit `0b6dd04` and 07's page 53 call them "the 10 known SPRINT-012 failures". We built the proof page while the main connect test was red |
| Do deployments run tests? | No. The website workflow builds and deploys. The backend's Cloud Build trigger builds, pushes and deploys. Neither runs a test |
| The app on dev today | Connect still asks Google for **full Drive** |
| The new Drive setup (T2, not deployed) | Connect refuses everyone before reaching Google |
| This sprint's folder checks | Only the proof page uses them (`server/proof.py`). No product route does |

## Why the new setup can't connect anyone yet

Codex wrote that the constrained wiring already exists. The settings do, but the app's own Connect doesn't use them correctly:

1. `server/drive_setup.py:235` starts the consent without the user's Google identity, so it answers `account_mismatch`.
2. The same call uses the default scopes, which are still full Drive (`server/gwi/__init__.py:15`).
3. `server/gwi/oauth.py:163` asks the invitation list about nobody, so an invited user gets `not_invited`.
4. Google would return to `/drive-callback.html`. That page and the route behind it don't exist.
5. The screen still shows the folder browser and the full-Drive wording.

The unit tests pass because each part is tested alone. No test goes through the real Connect with the new setup.

## Corrections to my first version

- **Six sprints closed unfinished, not seven in a row:** 006 (three times), 007, 008, 009, 010 and 012. Number 011 was never used.
- **Finding 9 was not a proof-page bug.** The dead-grant bug was in the product's own sign-in code. The proof earned its keep there.
- **The proof answered its main question on day 1.** Check C1 showed that `drive.file` can create files in a shared folder. We had no stopping rule, so we carried on with about 20 more rows.

## The first change

**Outcome:** an invited user presses Connect Google Drive, approves one limited permission, and gets a "LifeBuckets" folder with their tracker in it. A change they save is still there after a reload.

I ran the app's real setup code this way against the simulated Google, limited to files LifeBuckets creates. It made one tracker owned by the user, and reconnecting found the same folder. It also refused a wrong account, full Drive and an unticked Drive box. **Real Google hasn't been tried with this exact flow.**

**Acceptance examples:**

1. An invited user connects and sees a truthful "connected" message.
2. Their Drive has exactly one LifeBuckets folder and one tracker, and they own both.
3. A saved change survives a reload.
4. Reconnecting or retrying reuses the same folder and tracker.
5. A wrong account, full Drive, a missing permission or another user's data is refused, and nothing is stored.

**Work:**

- fix the five gaps above, reusing the proof's callback page;
- make or find the folder;
- remove the folder browser from this path;
- fix the dialog that closes before the user sees that connecting worked;
- add one browser test through the real Connect.

**Left for later:** shared folders, existing trackers, reading other files in the folder, and spreadsheet copying. This loses no work: the user can share the LifeBuckets folder with the integration account when a feature needs it.

**This needs Pablo's decision,** because it postpones the folder sharing he chose on 13 December. 05 set `drive.file` alone aside because LifeBuckets can't see files that other apps add. That still holds, but this first change doesn't need those files.

## How we work from now on

- **One engineer** carries the change from start to finish. The other tool reviews anything touching sign-in, permissions or deployment.
- **One change record** holds the outcome, examples, decisions, what's left and the evidence.
- **Tests run before `dev` accepts a commit,** so both deployments are covered by one gate. The 10 red tests are fixed, or listed by name with a reason. None is silently "known".
- **An experiment has one question and stops when it's answered.**
- **Pablo does one short live check per change.** Reversible technical choices are made and written down, not queued for him.

## Order of work

1. **Stop the old process.** Replace the root `AGENTS.md` with a short agreement. Today it loads `asfg/AGENTS.md`, which requires re-reading policy on every turn (line 11) and a companion page for every source file (line 43). Until that changes, every new session restarts the old process.
2. **Deliver the first change,** with the test gate, on dev.
3. **Then remove** the proof page and the unused process files, in a separate commit.

Rescope SPRINT-013 openly and don't call its original goal complete. After three delivered changes, decide what, if anything, goes back into ASFG.
