# Handover: 00 Governance, Team 001

**Written by** the outgoing 00 Governance chat on 17 December 2026, for the fresh one, after SPRINT-015 closed. **Why:** Pablo's rule of 17 December is that the 00 chat starts fresh at each new sprint. Before a reset, the outgoing chat looks for decisions made only in chat, records them, and replaces this page. Git keeps the old versions. Start the fresh chat with the skill `asfg-refresh-session`.

## Read first, in order

1. `AGENTS.md`, then `asfg/AGENTS.md` and the startup sources it requires.
2. The memory index, `MEMORY.md`, in the Claude project memory for LifeBuckets. It holds Pablo's preferences: short answers, one question at a time with a recommended option, a public repo with no family names, testing on dev only, nothing hidden on dev, and a review report before each close. The memory `fluid-voice-conversation-idea` holds the background of your first assignment.
3. This page.
4. [SPRINT-015's review report](../07-planning/sprint-015-review-report.md) and its plan, [page 56](../07-planning/56-sprint-015-voice-for-every-control.md), with its conditions on [page 56.1](../07-planning/56.1-sprint-015-align-conditions-and-live-check.md). They describe the controls you are building on. 08's [voice catalog](../08-low-level-design/voice/README.md) lists every control and its stable name.

## Your first assignment: SPRINT-016, a real-time voice conversation

Pablo, 17 December, after testing Feel by voice ("it sort of work… clumsy… it will be nice to have real time conversation it feels slow"), then: "For next sprint, we are gonna refresh the session and we're gonna implement the voice real-time conversation. Now, I do not want to replace the button. I want to have both… The listening and sending… and the conversation. So 2 options." Later he added: "yes i want to see the real time conversation when posible".

What is decided ([page 56](../07-planning/56-sprint-015-voice-for-every-control.md#sprint-016-decided-not-started)):
1. **Two modes, as ChatGPT has both.** Today's bar stays (dictate or type, then send). A live conversation sits beside it: you talk, and the agent changes the screen as the conversation goes, with no tap per message. Never replace the bar.
2. **Build on SPRINT-015.** The control list and stable names (`{screen}.{control}`, `frame.*`, `{kind}:{itemId}`) become the agent's tools. The server still checks every step. The spoken "yes" before moving the day still applies.
3. **05's pre-check is done,** with the google-verification sub-session: `asfg-05-sprint-016-realtime-precheck.md` in the team's shared notes folder. It estimates about 0.9–1.5 s from end of speech to the screen changing, with no taps, against about 2.5–4 s and two taps today (unverified, since OpenAI publishes no latency). Cost is about 17¢ for a 10-minute day. No new Google scope is needed; the live-mode line says "each screen you open" and links the policy. The page must enforce SPRINT-015's server checks itself, because tool calls arrive in the browser. No 06 proof of concept: build step 1, a measured Feel slice on dev, is the go/no-go. The build is seven steps, about SPRINT-015's size.
4. **Pablo answered 05's six questions on 17 December** (`asfg-00-sprint-016-decisions.md` in the notes folder; 05 records them on page 23 when the sprint starts):
   1. Voice path: `gpt-realtime-2.1-mini` over WebRTC, with our server starting each session.
   2. It stops after 60 seconds of silence, when you leave the app or the page is hidden, and after 15 minutes at most. One tap starts a fresh session.
   3. Short spoken replies, one sentence, plus the result line.
   4. Every dev account gets it, since nothing is hidden on dev.
   5. It remembers earlier turns within a session, and nothing after.
   6. No zero data retention for now; revisit before production.

   Next: have 07 plan the sprint from 05's section 6, run `asfg-sprint-align`, and start it with `asfg-sprint-start` on Pablo's yes.
5. **Ideas carried in:** 09 suggested that when the model is unsure it asks, for example "square or circle?". The real-model misses below are worth retesting in the new mode.

## Where things stand

| Item | State |
| --- | --- |
| Sprints | **None active.** SPRINT-015 closed unfinished on 17 December (receipt `.asfg/sprint-closeouts/9496aaa9-….json`): every control is built and tested, but the live check is incomplete. SPRINT-014 and SPRINT-013 also closed unfinished. |
| Branch | `codex/sprint-015-voice-controls`, ahead of `origin/dev` by documents only (the review report and the close). Branch SPRINT-016 from it. |
| Dev | Website and backend at `3827b20`. Backend revision `lifebuckets-chat-00029-pnl`. `LIFEBUCKETS_ASSISTANT_EVERYONE=on` gives every account the assistant, and works on dev only. `LIFEBUCKETS_DRIVE_FLOW=constrained` turns on folder sharing. The OpenAI key is version 2 of `lifebuckets-chat-openai`: an ElustondoAI service-account key with a $50 monthly hard limit, **expiring around 17 March 2027**. Model: gpt-4.1-mini, Responses API, strict output. |
| Production | Untouched: revision `00003-rx7`, `main` at `d83a585`. No production change without Pablo's explicit yes. |
| Waiting on Pablo | Destroy secret version 1, and delete the old OpenAI key in his Personal organization (he prefers no leftovers). Optionally, the rest of page 56.1's live check (L4 to L10). When SPRINT-016 starts, ask whether real-model agent runs with dev's key, under US$1 a run, are allowed again: his yes covered SPRINT-015 only. |

## Tests

| Suite | Last result (17 December, at the Codex fixes) | Command |
| --- | --- | --- |
| Server | 971 pass, 1 skipped | `npm run -s test:chat` |
| Unit | 248 pass | `npm run -s test:unit` |
| Types | clean | `npm run -s typecheck` |
| Browser | Voice and help specs 46 of 46. Full suite at `e8fe65a`: 151 pass, 2 skipped, 7 known failures that predate SPRINT-014 (local.spec DC-34/46 and DC-51, register.spec DC-33, close-copy DC-42, outcomes DC-48, DC-49 and DC-50). | Run `npm run -s build` first. Then, with Homebrew's openjdk@21 as `JAVA_HOME` and on `PATH`: `GCLOUD_PROJECT=demo-lifebuckets CI=true PLAYWRIGHT_BROWSERS_PATH=.cache/browsers node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only auth,firestore --project demo-lifebuckets "node e2e/inside.mjs browser <spec files>"`. The full suite takes about 9 minutes. |
| Real model (C13) | Agent runs, not live evidence, opt-in and skipped in the normal suite. Run 16: 94.4% right on own screens, 93.1% on the tree's list, no unasked step (20/20, 8/8), median about 650 ms. The test asserts E6 (at least 95% right, 100% safe), so it fails on accuracy; Pablo accepted that for SPRINT-015 only. | See 09's evidence README, `asfg-09-sprint-015-evidence/`, in the shared notes folder. Runs cost under US$1 with dev's key. |

## How we work now

- **Pablo tests on dev only,** never locally. When a sprint authorizes dev deploys, push to `dev`, check that both deploys succeeded, and tell him when it is ready.
- **Deploys:** pushing `dev` deploys the website (GitHub workflow) and the backend (Cloud Build trigger `^dev$`), with no tests on the way. Pushing `codex/*` deploys nothing. Cloud Run settings survive pushes. **Quirk:** `git push origin <sha>:refs/heads/dev` often fails the first time with "failed to push some refs", even right after a fetch; the same command succeeds on retry.
- **Live debugging:** the server logs codes only. Read them with `gcloud logging read` on project `lifebuckets-dev`.
- **Sprint files:** to add a file to a sprint, stop it and start it again with the same ID, objective and criteria, on Pablo's yes. SPRINT-015 did this twice.
- **Shared worktree:** 09 and 00 work in the same folder and index. Commit only named paths (`git commit -m … -- <paths>`).
- **Independent review helps:** Codex's review of dev found five real defects that our tests missed. Expect to ask for one before closing SPRINT-016.
- **A sprint review report comes before each close** (skill `asfg-sprint-review-report`).
- **ASFG methodology files** are changed only by the ASFG Admin chat. Its update engine needs Pablo's yes typed in that chat; a relayed yes doesn't count.

## Decisions made in SPRINT-015, and where they are recorded

- Catalog accepted with Q1 to Q5 and D1: 08's voice catalog and page 56.
- Real-model agent runs allowed under US$1 a run: the review report.
- The privacy line on the bar and the ask sheet: C10 on page 56.1, and 02's pages. The 30 days move to a policy link once the privacy policy is published on lifebuckets.ca (05 page 33).
- "Yes, fix first" after Codex's review: the review report.
- Accept about 94–95% accuracy with 100% safety, E6 unchanged: C11 on page 56.1 and the review report.
- Close with the live check incomplete: the receipt.
- SPRINT-016, two modes: page 56 and memory.
- SPRINT-016's six answers: this page, item 4, until 05 records them on page 23.

## Decision audit before this reset

A read-only check compared Pablo's 36 messages in this chat (17 December) with the stage pages, the close receipt, the git log, memory and the notes. It read the same sources as this chat, so it is not independent. It found 21 durable decisions: all 21 recorded, none missing. It flagged two soft gaps, now handled. The full stop rule is in item 4.2. "No zero data retention for now" (item 4.6) has gone to 07 for the production backlog, so it isn't lost when this page is replaced. It also updated memory `fluid-voice-conversation-idea`, and raised the question about real-model runs under "Waiting on Pablo".

## Open items carried forward

- **From SPRINT-015:**
  - live checks L4 to L10, and a retry of L1 to L3 after the fixes;
  - recurring misses: "feeling a bit sad" gives Mood 5, "add to my note: …" does nothing, "go to A to G" and "back to Plan" pick the wrong target;
  - three limits: a jump back over several phases has no Undo; Keep mine and Discard aren't browser-tested; "go to Close" on Do may only look;
  - 08 to record the fix-round built state in the voice catalog (rule 4 removed, ask again on disagreement, "Which one?" for two rows of one name).
- **From SPRINT-013:**
  - the wording before Google's approval;
  - recovery messages for removed sharing and similar cases, reusing `RootGuard`;
  - moving old full-Drive accounts (AC13);
  - Codex's review of `codex/sprint-013-constrained-drive`.
- **The lean documentation plan** ([04](04-lean-documentation.md)) waits for review. Nothing is archived yet.
- **DC-51:** in local mode the bar is hidden, where GUI page 27 wanted a dimmed microphone with an explanation.
- **Before production:** revisit zero data retention with OpenAI for live mode.
- **Document receipts:** `asfg/00-governance/docs/documentation-authority.md` asks every role to append an AI-MODIFIED receipt to `.asfg/document-reviews.json`. Only ASFG Admin has done so; no stage role recorded one in SPRINT-014 or SPRINT-015. Ask ASFG Admin whether ordinary stage pages need them, before relying on that ledger.
