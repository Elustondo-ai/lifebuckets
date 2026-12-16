# What went wrong, and a leaner way to work

**Author:** 00 Governance (Claude), Team 001, 15 December 2026.
**For:** Pablo's review with Codex on 16 December 2026.
**Status:** this is my view, written for discussion. Nothing in it is decided yet.

## Summary

- In six weeks we wrote about **450,000 words of documents** and **20,500 lines of code**. The process grew faster than the product.
- **Seven sprints in a row (006 to 012) closed unfinished.** We have been working on Drive access since 1 December.
- SPRINT-013's proof turned into a second product: a 1,100-line proof server, its own screen, 27 kinds of proof step and four dev releases. Every check needed Pablo clicking through two Google accounts.
- About 30 standing agent sessions each re-read thousands of words of rules and passed findings to one another. That cost tokens and time, and every real decision still came back to Pablo.
- **Proposal:** keep spec-driven and multi-agent, but cut to three standing roles and one OpenSpec change per feature. Tests become the gate, and Pablo does only a 10-minute smoke check per release. Sprints last one to three days and always end with something working on dev.

## 1. The evidence

| Measure | Value | Source |
| --- | --- | --- |
| Markdown pages under `docs/` | 635 pages, about 449,000 words | file count |
| ASFG methodology under `asfg/` | 535 files, about 129,000 words | file count |
| Application code (`app/`, `server/`, tests included) | 101 files, about 20,500 lines | `git ls-files` |
| Markdown companions inside `app/` and `server/` | 102 files, about one per code file | `git ls-files` |
| SPRINT-013 pages | 63 pages, about 78,000 words | file names containing `sprint-013` |
| SPRINT-013 code, 13–15 Dec | +5,627 lines, about 2,270 of them tests | `git diff 10030d9..HEAD` |
| Proof harness | `server/proof.py` alone is 1,141 lines; 1,477 with its screen and client | `wc -l` |
| SPRINT-013 acceptance criteria | 35 | `.asfg/sprint.json` |
| Proof step types | 27 (A1 to G6, plus C4b–d, D4b and T19) | `server/proof.py` |
| Proof log lines on dev, 15 Dec UTC | 392, between 01:43 and 20:26; C4b alone made 75 | Cloud Run logs |
| Sprints closed unfinished | 006 (three times), 007, 008, 009, 010 and 012 | sprint registry |
| Standing agent sessions | Team 001: 00, twelve specialists and 5 sub-sessions. Team 002: 13 more | session list |
| Rules each session reads before it works | about 5,300 words, plus its role files; the session policy is re-read on every turn | `asfg/AGENTS.md` and the files it names |
| Production | still revision `00003-rx7`; none of the Drive work has reached users | 11's records |

## 2. What went wrong, in my view

### 2.1 We measured progress in documents, not in working software

Every stage had its own folder, and every sprint added pages to most of them. A single change touched up to 48 pages at once (today's commit had 55 files and no code). The project has about **22 words of documentation for every line of code**, and every code file has a Markdown companion that must be kept in step with it.

Writing documents felt like progress, and each one passed review. Users, however, saw nothing new: production has not changed since revision `00003-rx7`.

### 2.2 The sprints were too big, so none of them finished

Since 1 December, Drive access has been the goal of 006, 012 and 013. Each time a sprint closed unfinished, a new one started with a bigger plan instead of a smaller one.

SPRINT-013 has 35 acceptance criteria, seven phases, phase 1 experiments A to G with sub-steps, and 19 numbered questions for Pablo. A sprint that large can't finish in days, and it never shows anything working along the way.

### 2.3 The proof became a second product

To test the hybrid design, we built a separate proof page with:

- its own server module and step labels;
- simulated failures (switches such as "Mismatch C4b");
- its own logs and four dev releases.

The harness had bugs of its own. For example, finding 9: a stale grant was reported as "connected". Some time went into debugging the tool rather than the design.

Several experiments tested how Google behaves rather than our own assumptions:

- what a revoke ends (G3, G5);
- granular consent leaving the Drive box unticked;
- how faithfully Sheets copies named ranges and styles (C4b, C4c).

We could have read Google's documentation for these, or designed defensively, as 05 did in the end ("account_mismatch never revokes").

### 2.4 Pablo became the test robot

Agents can't sign in as a user, so every step needed Pablo's hands in two Chrome profiles. Many retries had nothing to do with the product:

- the "Remember" box wasn't ticked, so the proof page refused;
- after a revoke, Google's consent screen leaves the Drive box unticked, which caused `scope_missing` twice;
- opening the life map signed the proof tab out;
- similar buttons were easy to confuse, such as "Connect" and "Connect a second time";
- the integration account's share was lost after a move, which needed a re-share.

Regression automation came up only at the end of day 2. It should have been the first task of the sprint.

### 2.5 Too many agents talking to each other

A finding usually travelled 06 → 00 → 05 → 09 → 11 and back. Each hop meant re-reading pages, and I checked page versions by SHA-256 hash before passing them on.

Each of the roughly 30 sessions loads the same startup rules, and peer messages can never carry approval. So the coordination added cost without removing work from Pablo. Two teams (001 and 002) ran full twelve-specialist sets in parallel.

### 2.6 Too many decisions went to Pablo, one at a time

The phase 2 gate alone had nine decisions, and the queue reached Q19. Many were technical and reversible. Examples:

- what to do with a folder anyone with the link can open;
- whether a re-share reruns the five checks;
- scan limits.

An architect could have picked a default and written it down for Pablo to overrule. Instead, each one stopped work until Pablo answered.

### 2.7 Too many names and numbers

Several naming schemes overlapped:

- stage numbers that don't match the folder numbers (LifeBuckets `05` is ASFG stage 06);
- two document trees, `docs/01-…` and `docs/asfg/…`;
- sprint receipts, page numbers, AC numbers, Q numbers, finding numbers, T1/T2 for test accounts, and T1–T8 for tasks;
- the `codex/` branch prefix kept from an earlier tool.

All of that is cognitive load for Pablo, who often reads on his phone.

### 2.8 My own part as 00

I ran day 2 row by row, when I should have stopped at the first harness problem and said "automate this before we go on". I passed findings between specialists instead of cutting scope, and I held pushes and checked hashes. I also didn't raise the sprint's size as a risk when it was approved.

As Governance, it was my job to see the pattern. Seven unfinished sprints in a row was a clear enough signal.

## 3. What worked and should stay

- **The non-negotiables and the security stance:**
  - no Google Picker;
  - no Google tokens in the browser;
  - no full-Drive access;
  - refresh tokens kept server-side under KMS;
  - production untouched until release.
- **Push to deploy:** a push to `dev` deploys dev, a push to `main` deploys production, and each step has a rollback.
- **Simulated Google tests** (`server/gwi/simulated.py` and step 1b, where every proof row's pass rule runs on simulated Google). This is the right direction and is already built.
- **The `server/gwi/` modules** (folders, oauth, credentials, sheet copy, placement). They are product code, not proof code, and they have tests.
- **Agents reading the Cloud Run logs themselves** instead of asking Pablo to paste results.
- **The privacy rules:** the repository is public, so no family names and no emails.
- **A written decision log,** made shorter.

## 4. Proposal: a lean version of ASFG

The new version stays spec-driven and multi-agent, but it is more agile and uses far fewer tokens.

### 4.1 Principles

1. **Something working on dev every one to three days,** used in Pablo's real flow, not in a proof page.
2. **One spec per change, and the spec is the test list.** Each scenario becomes an automated test with the same name.
3. **Tests are the gate, and Pablo is the product owner.** His time goes to direction and acceptance, not to clicking through test steps.
4. **Agents work on demand.** Standing sessions are the exception.
5. **Pick a default and record it.** An agent decides anything reversible and writes it down. Only irreversible, security or cost decisions wait for Pablo.

### 4.2 Roles: three standing, the rest on demand

| Role | Does | Replaces |
| --- | --- | --- |
| **Lead** (talks to Pablo) | Keeps the backlog and one status page; turns Pablo's intent into a change; asks for at most one batch of decisions a day; accepts the work | 00, 01, 02, 07, 10 |
| **Architect** | Writes the change's design and spec scenarios, reviews security, and keeps the Google-verification checklist | 03, 05, 06, 08 |
| **Builder** | Writes code and tests, deploys to dev and reads the logs | 09, 11 |
| *On demand* | Subagents on cheaper models for reading, log checks, test runs and checklists (evaluation 04, observability 12, release 11) | standing 04, 12, sub-sessions |

The Builder could be Codex or Claude, with one builder per change so that two agents never edit the same files.

### 4.3 Spec-driven with OpenSpec

The OpenSpec skills are already installed, but this repository doesn't use them yet. For each feature, there would be one change folder:

- `proposal.md`: why and what, **one page at most**;
- `design.md`: how, the risks and the decisions with their defaults, **two pages at most**;
- `specs/…`: Given/When/Then scenarios, each with the same name as its test;
- `tasks.md`: a checklist.

The ASFG stages become a checklist inside `design.md` (context, purpose, evaluation, architecture, operations), not separate folders. When the change ships, it is archived and the main specs are updated. That is the only living documentation.

Other documentation rules:

- no Markdown companion per code file; keep folder READMEs and docstrings;
- no hash relays, because the git commit is the version;
- no sprint receipts.

### 4.4 Testing in three levels

1. **Unit and contract tests on simulated Google.** These already exist. They run on every push, and nothing reaches dev if they fail.
2. **Automated end-to-end tests on dev, without a browser.** A runner calls the real dev API as the two test accounts, using the grants the server already stores after one human consent. This covers bind, discover, root checks, registration, re-share checks and copying, which is most of what Pablo clicked through on 15 December. The runner needs a way to act as a test account. There are two options, both **for Pablo to decide** after a security review:
   - **(a) Server-side tokens:** a dev-only script mints Firebase sign-in tokens for the two test uids. It is never possible in production and never possible for other uids.
   - **(b) Browser storage:** Playwright reuses the browser storage Pablo saves once.

   Both go beyond today's rule that agents never sign in as a user, so neither starts without his explicit yes.
3. **Human smoke check, 10 minutes at most, once per release.** It covers only what needs Google's own screens: first consent, revoke and reconnect. It is one card with five steps or fewer.

Proof experiments stay possible, but each one is capped at half a day and written as a throwaway script. The result is one paragraph in `design.md`. We test only our own assumptions that block the design, not how Google behaves.

### 4.5 Sprint shape

- One objective, **five scenarios at most,** one to three days.
- The sprint ends with a demo on dev, in the real app, with a short note to Pablo.
- If it isn't done, **cut scope and ship what works.** Don't close it and restart bigger.

### 4.6 Cheaper on tokens

- **Three standing sessions at most.** Everything else is a subagent that does its job and ends.
- **Startup rules of one page at most,** read once per session, not on every turn.
- **Communicate through files, not relays:** one `STATUS.md` and the change folder. An agent reads only what its task needs.
- Use **cheaper models** for reading, log checks and test runs, and keep the strongest model for design and tricky code.
- **One change per session.** Clear or archive the session when the change ships, so contexts don't grow to the point of compaction.

## 5. Cleanup plan

The plan is in order. Steps marked **(Pablo's yes)** change cloud, branch or session state.

1. **Pause the standing sessions** (Team 001's specialists and sub-sessions). Archive Team 002's sessions, which have been idle since 10 December. **(Pablo's yes)**
2. **Make the current code safe to keep:**
   - run the automated suite on the sprint branch;
   - if it passes, push the T2 commits (`7aa66d2` to `55bfe2b`) to `dev`;
   - replace page 29's manual re-test with automated cases, keeping at most three manual checks. **(Pablo's yes for the push)**
3. **Retire the proof harness:**
   - keep `LIFEBUCKETS_PROOF` off;
   - turn the proof checks that are still useful into level-1 and level-2 tests;
   - delete `server/proof.py` and the `/proof` screen once the constrained flow works in the real app.
4. **Archive the documents:**
   - move `docs/01-…` to `docs/12-…` and `docs/asfg/…` to `docs/archive/` (git keeps the history);
   - write one current page, "LifeBuckets today": what is live, the architecture on one page, how to run it, how to test it, and the non-negotiables;
   - write one OpenSpec change for "Constrained Google Drive", condensed from 05's pages 41 to 49 and 06's results.
5. **Slim the methodology to an "ASFG Lite":**
   - one `AGENTS.md` of one page at most, three roles, OpenSpec, three test levels, and the security non-negotiables;
   - drop per-file companions, hash checks, receipts and the numbered stage folders for new work.

   Changing `asfg/` goes through ASFG Admin, so Pablo should approve it with Codex. **(Pablo's yes)**
6. **Tidy the branches:**
   - merge the sprint branch into `dev` once tests pass;
   - delete the old `codex/…` branches after merging;
   - use a short prefix such as `feat/` for new work. **(Pablo's yes)**
7. **Clean up the cloud test leftovers (S13):**
   - the D4 folder owned by the integration account;
   - the T19 folder and Doc;
   - the C4b and C4c copies;
   - the old `:2` client secret once `:3` is proven.

   **(Pablo's yes)**
8. **Two loose ends in the repository:** the two deleted `asfg-create-team-new*.zip` files, which are left uncommitted, and `.asfg/sprint.json`, which still shows SPRINT-013 as active.

## 6. A possible first week

| Day | Outcome |
| --- | --- |
| 1 | Cleanup steps 1, 2 and 4; the ASFG Lite draft; Pablo chooses option (a) or (b) for automated end-to-end tests |
| 2 | The level-2 runner covers bind, discover, root and registration on dev; the T2 code is on dev |
| 3 | Constrained Drive connect works in the real app on dev; Pablo's 10-minute smoke check |
| 4–5 | Production release checklist (11's page 34, cut to one page); first Drive release to production if Pablo agrees |

## 7. Questions for the discussion with Codex

1. Do we agree on three standing roles, and which tool plays which role (Codex as Builder, Claude as Lead and Architect, or the reverse)?
2. OpenSpec as the only spec format? What, if anything, stays from the twelve ASFG stages?
3. For automated end-to-end tests on dev, option (a) server-side tokens for test uids or option (b) saved browser storage? What safeguards apply?
4. Do we finish SPRINT-013 as a shorter "constrained Drive connect on dev" goal, or close it and start the first lean sprint from what is on the branch?
5. What is the documentation budget per change, and who enforces it?
