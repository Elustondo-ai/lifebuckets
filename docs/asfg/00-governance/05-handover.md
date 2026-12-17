# Handover: 00 Governance, Team 001

**Written by** the outgoing 00 Governance chat on 17 December 2026, for the fresh one. **Why:** that chat had run since 30 November, and each call re-read about 250k tokens of history; in SPRINT-014 that was about 97% of the tokens. The fresh chat starts from this page and the sources below. This reset uses the skill `asfg-refresh-session`, which ASFG Admin added on 17 December (change record 02.4).

**Rule (Pablo, 17 December):** the 00 chat starts fresh at each new sprint. Before a reset, the outgoing chat looks for decisions made only in chat, records them, and replaces this page. Git keeps the old versions.

## Read first, in order

1. `AGENTS.md`, then `asfg/AGENTS.md` and the startup sources it requires.
2. The memory index, `MEMORY.md`, in the Claude project memory for LifeBuckets. It holds Pablo's preferences: short answers, one question at a time with a recommended option, a public repo with no family names, testing on dev only, nothing hidden on dev, and a review report before each close.
3. This page.
4. [SPRINT-014's review report](../07-planning/sprint-014-review-report.md) and its plan, [page 55](../07-planning/55-sprint-014-voice-commands.md). They describe the voice bar you are building on.

## Your first assignment: SPRINT-015, voice for every control

Pablo, 17 December: "we need to review the whole app and make commands for every single button or entry… Per screen, we need to organize per screen everything that the agent can do… describe that in a way that the human can relate and the system can understand."

The plan he agreed to:
1. **A per-screen catalog first.** One table per screen, covering every button, field and mark. Its columns: what you can say (example phrases); what it does (the control it maps to); whether it moves the day; and Undo. Pablo reads it to know what he can say. The system uses the same table as its rules. Base it on the GUI specs (`docs/asfg/08-low-level-design/gui-specs/v2/`, pages 01 to 29) and the screens' code in `app/features/daily-cycle/`. 08 Specs owns the GUI specs, so 08 checks the catalog.
2. **A generic design, not one command per button.** The bar describes the controls on the current screen to the AI, which picks a control and a value. The page checks the control is still there and enabled, then works it as a tap would. New screens are covered without new code. Buttons that move the day (Start planning, Close day) run only after a spoken "yes".
3. **Build screen by screen.** Start with Feel's check-in ("my energy is low" sets Energy, from 0 to 10), which Pablo asked for during his test.
4. Start the sprint with `asfg-sprint-start` once he says yes to the catalog and the scope. SPRINT-014's code lives on `codex/sprint-014-voice-commands`, which is ahead of `dev` by documents only. Branch SPRINT-015 from it, or from `dev` after merging it.

## Where things stand

| Item | State |
| --- | --- |
| Sprints | **None active.** SPRINT-014 closed unfinished on 17 December (receipt `.asfg/sprint-closeouts/dddfffa4-….json`): the live check on dev is incomplete. SPRINT-013 closed unfinished the same day (receipt `7133f6d9-….json`). |
| Dev | Website `8afa3b8`. Backend `lifebuckets-chat-00025-pz7`. `LIFEBUCKETS_ASSISTANT_EVERYONE=on` gives every account the assistant, and works on dev only. `LIFEBUCKETS_DRIVE_FLOW=constrained` turns on folder sharing. The OpenAI key is version 2 of `lifebuckets-chat-openai`: an ElustondoAI service-account key with a $50 monthly hard limit, **expiring around 17 March 2027**. |
| Production | Untouched: revision `00003-rx7`. No production change without Pablo's explicit yes. |
| Waiting on Pablo | Destroy secret version 1, and delete the old OpenAI key in his Personal organization (he prefers no leftovers). Optionally, the rest of page 55's live check. |

## Tests

| Suite | Last result (17 December) | Command |
| --- | --- | --- |
| Server | 704 pass | `npm run -s test:chat` |
| Unit | 229 pass | `npm run -s test:unit` |
| Types | clean | `npm run -s typecheck` |
| Browser | Voice tests 6 of 6. Full suite: 112 pass, 7 known failures that predate SPRINT-014 (local.spec DC-34/46 and DC-51, register.spec DC-33, close-copy DC-42, outcomes DC-48, DC-49 and DC-50). | Run `npm run -s build` first. Then, with Homebrew's openjdk@21 as `JAVA_HOME` and on `PATH`: `GCLOUD_PROJECT=demo-lifebuckets CI=true PLAYWRIGHT_BROWSERS_PATH=.cache/browsers node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only auth,firestore --project demo-lifebuckets "node e2e/inside.mjs browser <spec files>"`. The full suite takes about 9 minutes. |

## How we work now

- **Pablo tests on dev only,** never locally. When a sprint authorizes dev deploys, push to `dev`, check that both deploys succeeded, and tell him when it is ready.
- **Deploys:** pushing `dev` deploys the website (GitHub workflow) and the backend (Cloud Build), with no tests on the way. Pushing `codex/*` deploys nothing. Cloud Run settings survive pushes.
- **Live debugging:** the server logs codes only. A failed OpenAI call logs its error class, status, code and param (`command provider_error …`). Read them with `gcloud logging read` on project `lifebuckets-dev`.
- **Sprint files:** to add a file to a sprint, stop it and start it again with the same ID, objective and criteria, on Pablo's yes.
- **A sprint review report comes before each close** (skill `asfg-sprint-review-report`).
- **ASFG methodology files** are changed only by the [ASFG Admin](../07-planning/02.4-review-asfg-refresh-session.md) chat. Its update engine needs Pablo's yes typed in that chat; a relayed yes doesn't count.

## Decision audit before this reset

Pablo's 362 messages (30 November to 17 December) were checked against the docs, memory and git history. Of 46 durable decisions, 41 were already recorded, and the other 5 are now in memory or on this page. Decisions made after the audit, on 17 December, are recorded as follows:
- nothing hidden on dev: memory `dev-owner-account`;
- the new OpenAI key: on this page;
- "continue" as a command: page 55;
- SPRINT-015's scope: above.

## Open items carried forward

- **From SPRINT-013:**
  - the wording before Google's approval;
  - recovery messages for removed sharing and similar cases, reusing `RootGuard`;
  - moving old full-Drive accounts (AC13);
  - Codex's review of `codex/sprint-013-constrained-drive`.
- **The lean documentation plan** ([04](04-lean-documentation.md)) waits for review. Nothing is archived yet.
- **When the voice work is done:** add one-line pointers to page 55's C1 in 02's pages 10 and 02, and in UC-05 on 03's page 02.
- **DC-51:** in local mode the bar is hidden, where GUI page 27 wanted a dimmed microphone with an explanation.
