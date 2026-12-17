# Handover: 00 Governance, Team 001

**Written by** the 00 Governance chat on 17 December 2026, before it was replaced by a fresh one. **Why:** that chat had run since 30 November. Each call re-read about 220k tokens of history, and that history made up about 97% of SPRINT-014's tokens so far. A fresh chat starts from this page and the durable sources below, not from that history.

**Rule from now on (Pablo, 17 December):** the 00 chat starts fresh at each new sprint. Before a reset, the outgoing chat looks for any decision made in chat and not written down, records it, and then updates this page. Replace this page each time; git keeps the old versions.

## Read first, in order

1. `AGENTS.md`, then `asfg/AGENTS.md` and the startup sources it requires.
2. The memory index, `MEMORY.md`, in the Claude project memory for LifeBuckets. It holds Pablo's preferences: short answers, one question at a time with a recommended option, a public repo with no family names, and the dev and production rules.
3. This page.
4. The active sprint: `python3 asfg/scripts/cli.py sprint status --json`, and its one planning page, [07's page 55](../07-planning/55-sprint-014-voice-commands.md).

## Where things stand

| Item | State |
| --- | --- |
| Active sprint | **SPRINT-014, voice commands.** It has 42 files and 6 criteria, on branch `codex/sprint-014-voice-commands`. |
| Built | A voice and text command bar on every daily-cycle screen. Three commands (go to a screen, open the menu, color a row), with Undo; anything else is answered. Notes: [CommandBar](../../../app/features/daily-cycle/CommandBar.md), [server commands](../../../server/commands.md). |
| On dev | Commit `63ffc03`: the website and Cloud Run revision `lifebuckets-chat-00021-sf8`, 100% of traffic, no errors at deploy. The sprint branch is ahead by `df1ebf2`, a test-only fix that is not deployed. |
| Waiting on Pablo | **The live test on dev with the real model**: the 8 phrases in page 55's last table, with at least 7 to pass. Every test so far used the simulated provider. Then fix what fails and close SPRINT-014. |
| Session refresh | The skill `asfg-refresh-session` (ASFG Admin, change record 02.4) does this handover. The first run was done by hand on 17 December, before the skill existed. |
| Assistant on dev | Since 17 December, every signed-in dev account has the assistant and the bar: `LIFEBUCKETS_ASSISTANT_EVERYONE=on`, which works on dev only (`48d935b`). Pablo wants nothing hidden on dev. |
| Production | Untouched: revision `00003-rx7`. No production change without Pablo's explicit yes. |
| Dev settings | `LIFEBUCKETS_DRIVE_FLOW=constrained` and the `drive-callback.html` redirect are on (revision 00020 onwards). To roll back, use revision 00019-tgr or remove those two settings. Pushes keep Cloud Run's settings. |

## Tests

| Suite | Last result (17 December) | Command |
| --- | --- | --- |
| Server | 698 pass | `npm run -s test:chat` |
| Unit | 229 pass | `npm run -s test:unit` |
| Types | clean | `npm run -s typecheck` |
| Browser | 112 pass, 7 fail, 2 skipped. The 7 failures were known before SPRINT-014 (local.spec DC-34/46 and DC-51, register.spec DC-33, close-copy DC-42, outcomes DC-48, DC-49 and DC-50). The eighth, the tree test, was fixed in `df1ebf2`. | Run `npm run -s build` first. Then, with Homebrew's openjdk@21 as `JAVA_HOME` and on `PATH`, `GCLOUD_PROJECT=demo-lifebuckets CI=true PLAYWRIGHT_BROWSERS_PATH=.cache/browsers node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only auth,firestore --project demo-lifebuckets "node e2e/inside.mjs browser <spec files>"`. The whole suite takes about 9 minutes. |

## How we work (current practice)

- **Pablo tests on dev only,** never locally. When a sprint authorizes dev deploys, push to `dev`, check that both deploys succeeded, and tell him when it is ready.
- **A sprint review report comes before each close** (Pablo, 2 December; skill `asfg-sprint-review-report`). SPRINT-013 closed without one, at his choice, on 17 December.
- **Deploys:** pushing `dev` deploys the dev website (GitHub workflow) and backend (Cloud Build), with no tests on the way. Pushing `codex/*` deploys nothing. SPRINT-014 is authorized for coding and dev deploys.
- **Sprint files:** the CLI has no "add file". To add a file to the scope, stop the sprint and start it again with the same ID, objective and criteria plus the file, and only on Pablo's yes. This was done once, on 17 December, for `e2e/app.spec.ts`.
- **Sprint align** ran as four independent read-only checks (02, 03, 04 and 05), each a short subagent. Their conditions are C1 to C11 on page 55.
- **Commit attribution:** use what the session's system note says.

## Decision audit before this reset

The outgoing chat checked Pablo's 362 messages (30 November to 17 December) against the docs, memory and git history. Of 46 durable decisions, 41 were already recorded. One was missing and three were only partly recorded, and all four are now in memory:
- delete superseded secrets and OAuth clients rather than leave them disabled;
- he tests on dev only;
- a sprint review report comes before each close;
- he prunes the GitHub Project by hand.

A fifth, the temporary dev viewer role, turned out to be recorded on 11's page 33.

## Open items carried forward

- **From SPRINT-013** (receipt `.asfg/sprint-closeouts/7133f6d9-….json`):
  - wording before Google's approval screen (show the link before approval, the name only after);
  - distinct recovery messages for old-way accounts, removed sharing, a folder set to Viewer, an ended approval and a tracker moved out of the folder, reusing `RootGuard`;
  - moving old full-Drive accounts (AC13);
  - Codex's review of `codex/sprint-013-constrained-drive`.
- **The lean documentation plan** ([04](04-lean-documentation.md)) waits for review. Nothing is archived yet; the wiki needs its first page saved by Pablo.
- **At SPRINT-014's close:** add a one-line pointer to page 55's C1 in the pages it supersedes (02's pages 10 and 02, and UC-05 on 03's page 02).
- **DC-51:** in local mode, GUI page 27 wanted a dimmed microphone with an explanation, but the bar is simply hidden there. This was already failing before SPRINT-014.
