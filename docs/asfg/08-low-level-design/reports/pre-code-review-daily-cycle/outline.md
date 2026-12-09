---
project: LifeBuckets
sprint: SPRINT-009, proposed: the daily cycle
presenter: ASFG Team 001, assembled by ASFG-08
date: 9 December 2026
notes: This deck assembles what stages 01 to 08 documented for the proposed daily-cycle sprint, for Pablo's review before coding. The sprint align returned READY_FOR_09, which is technical readiness only; this review, a commit and Pablo's approval come before any code.
---

# Context

## What LifeBuckets is: one person's whole life on one map
- A personal web app: seven categories and 49 luckets
- Each lucket: a circle for condition, a square for the day's action
- The owner already keeps a Google Sheets tracker by hand
- Context names daily cycles: observe, think, act, review
![The life map, collapsed: Sprint 003 evidence with sample data, before the tracker](docs/asfg/01-context-and-domain-analysis/images/life-map-collapsed-sprint-003.png)
> LifeBuckets helps one person look after their whole life as a map of seven categories and 49 luckets.
> Each lucket keeps its condition, the circle, apart from the action for the open day, the square.
> The owner already runs a Google Sheets tracker, Drive folders and Reminders by hand, and Context records a daily cycle of observing, thinking, acting and reviewing.
> Context also warns that the system must not impose a daily completion ritual, so check that the phased day respects that.
Source: docs/asfg/01-context-and-domain-analysis/01-what-lifebuckets-is.md, docs/asfg/01-context-and-domain-analysis/04-domain-model.md, docs/asfg/01-context-and-domain-analysis/13-how-the-owner-works-today.md

## GAP: Context predates Sprint 006 and the daily cycle
- Looked for context on the tracker and the phased day
- Read at the 30 November baseline, before any Sprint 006 code
- Eight pages out of date: users, map data, writes, Google
- Glossary still lists Close day as not implemented
> Context was read before any Sprint 006 code, and its own status report names eight pages that are now out of date.
> The glossary still says Close day is not implemented, and no Context page describes the phased day.
> 01 Context has proposed a refresh, but on 2 December no Planning item selected it; Planning selects such work and Pablo decides.
> Decide whether coding can start on the later stages' records alone.
Source: docs/asfg/01-context-and-domain-analysis/README.md, docs/asfg/01-context-and-domain-analysis/05-glossary.md, docs/asfg/01-context-and-domain-analysis/reports/project-status-2026-12-02/presentation/02-actual-context-predates-sprint-006/speaker-notes.md, docs/asfg/01-context-and-domain-analysis/reports/project-status-2026-12-02/presentation/03-planned-no-context-work-selected/speaker-notes.md

# Purpose

## Why LifeBuckets exists
- Every life area on one screen, condition and action apart
- Success means useful in ordinary review, not every indicator green
- Maintaining, resting and having nothing to do are valid outcomes
- Purpose is a draft that no one has accepted
![The intended vision, not the built app; colors are illustrative](docs/asfg/02-purpose/images/lifebuckets-purpose.svg)
> Purpose names what is missing today: one place to see every life area, its actual condition, and what is being done about it on the day under review.
> The illustration is the intended vision, not a record of the built app, and its colors are illustrative.
> The purpose is still a draft, and the open decision on the GPT Assistant, D1, keeps it from being ready for acceptance.
Source: docs/asfg/02-purpose/01-purpose.md, docs/asfg/02-purpose/README.md, docs/asfg/02-purpose/03-acceptance-questions.md

## The daily cycle in the purpose: Pablo's decisions
- A day opens only when the User taps Open today
- A skippable check-in, kept with that day's record
- The whole map shows only in Plan; close is final
- Close day appends the day to History, then resets
> These are Pablo's decisions of 8 and 9 December, as Purpose recorded them; every move in the day is a tap by the User.
> They replace Purpose's 1 December record that the app opens the local date by itself, and they reverse the rule that Close day saves nothing.
> Once, at the update, the first Open today closes a day left open from before it, after appending that day to History.
> Check that this list matches what you meant, because it now drives outcomes 1, 3, 4 and 5.
Source: docs/asfg/02-purpose/09-daily-cycle-purpose.md, docs/asfg/02-purpose/02-outcomes-and-boundaries.md

## What Purpose checked before coding
- Recheck verdict ALIGNED on 9 December
- A-DCY1 applied: Status circles keep their condition meaning
- Check-in answers unscored, kept from the Assistant while D1 is open
- Purpose pages 01 and 04 not yet updated
> Purpose rechecked the sprint after Pablo's answers and found it aligned; 08 applied the one amendment, so only Action squares are ever planned or done.
> The check-in is for noticing energy and mood so the plan fits the day, and LifeBuckets does not score, chart or interpret the answers.
> Still undecided: the Assistant, Reminders and other Drive writes, and any use of check-in answers beyond their day.
Source: docs/asfg/02-purpose/08-daily-cycle-align-first-pass.md, docs/asfg/02-purpose/09-daily-cycle-purpose.md, docs/asfg/02-purpose/02-outcomes-and-boundaries.md

# Use cases

## Who does what today
- One user, the owner, on a phone or desktop browser
- Seven use cases built, including UC-11 from Sprint 006
- UC-11: the map reads and writes the user's own tracker
- A color write is refused if the cell changed meanwhile
![Concept mockup drawn for UC-11, not a screenshot; sample names](docs/asfg/03-system-model-and-use-cases/images/tracker-map-mockup.svg)
> Use cases start from one person and a tracker they own: any signed-in Google user can link one, and the map and the sheet show the same thing.
> A color is written to the tracker cell, and refused if that cell changed since the map loaded.
> The picture is a concept mockup drawn for UC-11, not a screenshot; under the daily cycle, its Close day button moves to the Close phase.
Source: docs/asfg/03-system-model-and-use-cases/README.md, docs/asfg/03-system-model-and-use-cases/02-use-cases.md, docs/asfg/03-system-model-and-use-cases/16-tracker-sheet-life-map.md

## Daily cycle: new and changed use cases
- New: UC-12 Start the day, UC-13 Check in
- New: UC-14 Work the plan, UC-15 Go back a phase
- Changed: UC-02 map only in Plan, UC-03 tap to step, UC-08 Close
- Retired: UC-07 first open day, UC-09 send local changes
> The daily cycle places the use cases on its phases: New day, Feel, Plan, Do and Close.
> Nothing opens by itself, an older open day must be closed first, and Back moves only the phase without changing any Daily cell.
> UC-14 and UC-15 are specified only by 08's pages and DC scenarios, with no Use Cases scenario yet.
Source: docs/asfg/03-system-model-and-use-cases/02-use-cases.md, docs/asfg/03-system-model-and-use-cases/17-daily-cycle-alignment-review.md

## What Use cases leaves open
- Verdict ALIGNED after Pablo's answers of 8 and 9 December
- No read-only map: after Close, open tomorrow to see it
- Still open: old Day colors of a day open at the update
- A day closed by mistake cannot be reopened
![Use-case diagram as drawn before Sprint 006; the redraw is still pending](docs/asfg/03-system-model-and-use-cases/images/use-case-model.svg)
> Use Cases found that the phased day holds together, and Pablo's answers settled its three questions.
> Two consequences deserve a conscious yes: in the evening after Close day, seeing the map means opening tomorrow, and a closed day cannot be reopened.
> Page 17 still lists the old Day colors of a day open at the update as open; check it against the switchover on Purpose page 09.
> The diagram shown predates Sprint 006 and still needs redrawing.
Source: docs/asfg/03-system-model-and-use-cases/17-daily-cycle-alignment-review.md, docs/asfg/03-system-model-and-use-cases/01-system-model.md, docs/asfg/02-purpose/09-daily-cycle-purpose.md

# Evaluation

## How LifeBuckets is evaluated
- Three questions: valid checks, specified behavior, help to the owner
- Evidence ladder from unit tests to hosted checks and ordinary use
- No simple score such as the share of green luckets
- Only the owner can judge usefulness; no record exists yet
> Evaluation asks three separate questions and rules out simple scores, because maintenance and rest are valid outcomes.
> Each rung of the evidence ladder proves something the rung below cannot, and simulated edges are always declared.
> Usefulness can only be judged by the owner in real use, and no measure of it exists yet.
Source: docs/asfg/04-benchmarks-and-eval-strategy/01-evaluation-approach.md, docs/asfg/04-benchmarks-and-eval-strategy/README.md

## Daily-cycle criteria: S009-AC01 to AC20
- Twenty criteria, each with an evidence method
- AC01: loading writes nothing; only Open today opens a day
- AC16 check-in; AC17 History and reset in one request
- AC14 Pablo's day on dev; AC15 main only after that
> These are Evaluation's criteria for the daily cycle, built from Planning's draft, 04's eight amendments and Pablo's answers.
> They replace S006-AC06 and AC07, which Pablo reversed: no day opens by itself, and Close day now keeps the day in History.
> S009 is a placeholder prefix, the list is not yet approved, and Pablo approves it at the sprint start; agent runs never count for AC14.
Source: docs/asfg/04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md

## What Evaluation still needs before coding
- First pass CHANGE_REQUIRED; correction round ALIGNED on 9 December
- AC12: a day open at the update ends silently, once
- 05 is still confirming the History header rewrite rule
- AC15 needs production push-to-deploy, carried from SPRINT-008
> All eight of Evaluation's amendments are applied, and no product decision is open for 04.
> Two conditions remain: 05 confirms the header rule, and Planning copies page 16 word for word into its page 25.
> AC12 ends an old open day with no checks, even with red or yellow cells, so confirm that is what you want.
Source: docs/asfg/04-benchmarks-and-eval-strategy/15-daily-cycle-align-first-pass.md, docs/asfg/04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md

# Architecture

## Where the code runs
- React single-page app; Python chat service on Cloud Run
- Sprint 006 design: the server reads and writes each tracker
- The verified uid picks the sheet; browsers send no sheet ID
- Link store: its own Firestore database, closed to browsers
> This is the foundation the daily cycle builds on: the chat service reads and writes each user's own tracker through its runtime identity, with no user OAuth.
> The verified sign-in chooses the sheet, so the browser never names a sheet, tab or range after linking.
> The folder's README and page 01 still describe the map reading Cloud Firestore, from the 30 November baseline, so check which pages to trust.
Source: docs/asfg/05-high-level-design-and-architecture/README.md, docs/asfg/05-high-level-design-and-architecture/01-architecture-at-a-glance.md, docs/asfg/05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md

## Daily cycle: one cycle route and one atomic Close
- One guarded route for every move: POST /api/tracker/cycle
- Stale day, phase or revision answers 409; nothing merges
- Close day: one all-or-nothing request appends History, then resets
- Close refused while any Day cell is red or yellow
> Every phase move goes through one route that compares the device's shown day, phase and revision under a per-sheet lock.
> Close day is one spreadsheets batchUpdate, which Google documents as applied together atomically, so the reset never happens without the History rows.
> 05 added one server guard, still_open, and the old day routes answer 410, which stops old pages opening a day by themselves.
Source: docs/asfg/05-high-level-design-and-architecture/18-daily-cycle-alignment-review.md, docs/asfg/05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md

## What Architecture hands on before coding
- Check-in in LifeBuckets rows 8 to 10, as plain text
- No new scope, grant or file; the tracker stays the store
- History: 18 columns, about 560,000 cells a year
- Deploy the backend before Hosting
> 05's final verdict is aligned, and it hands four feasibility risks to 06: one edit in version history, the header rewrite on the dev copy, a note starting with an equals sign, and lock time.
> Page 17 is updated only after acceptance, and page 19 still says rows 1 to 7 where page 20 uses rows 1 to 10.
> Dev uses its own copy of the tracker, which resolves the mixed-environment risk.
Source: docs/asfg/05-high-level-design-and-architecture/18-daily-cycle-alignment-review.md, docs/asfg/05-high-level-design-and-architecture/19-daily-cycle-alignment-coverage.md, docs/asfg/05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md

# Proof of concept

## One proof so far: the ChatKit Assistant
- Sprint 004: could GPT chat join the static Firebase app?
- Five hypotheses supported; two checks never made
- Its code went on to become the production Assistant
- The Sprint 006 Drive spike never ran; superseded
> A proof of concept settles one important uncertainty with a small experiment, and success supports a decision rather than making code production-ready.
> LifeBuckets has run one proof, the ChatKit Assistant in Sprint 004, which left six risks open.
> The rescoped Sprint 006 used its hosted walk-through as its proof instead of a spike.
Source: docs/asfg/06-viable-proof-of-concept/README.md

## Daily cycle: no separate proof for Close day
- Google documents the batch as atomic; not an experiment
- Real Google shows the batch at the first dev close
- If it fails, 09 rebuilds the request; the design stays
- Open risk: History grows about 31,000 rows a year
> 06 decided that the one-request Close day needs no proof of concept, and Pablo's dev walk-through checks it.
> 06 asks Pablo to settle his existing History header before that walk-through, while Purpose and Evaluation record that he already chose to adopt and fix it; confirm which holds.
> History is revisited at 100,000 rows, and archiving old rows would need your decision.
Source: docs/asfg/06-viable-proof-of-concept/12-daily-cycle-close-poc-decision.md, docs/asfg/02-purpose/09-daily-cycle-purpose.md, docs/asfg/04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md

## What Pablo's dev walk-through must show
- O1 All or nothing: History rows and the reset together
- O2 Only LifeBuckets rows 1 to 10, Day cells, History change
- O3 Rows follow History's last row; count and time recorded
- O4 A note starting with an equals sign stays text
> These are the four checks 06 asks the AC14 walk-through to record, on the dev copy only.
> If O1 or O2 fails, stop, restore the dev copy from version history, and send the design back to 05.
> Stop at once if a close changes the production tracker or any value appears in a log; 06 records the results after AC14.
Source: docs/asfg/06-viable-proof-of-concept/12-daily-cycle-close-poc-decision.md

# Sprint plan

## Proposed sprint: the daily cycle
- A day opens with a tap and moves through five phases
- Stored in your own tracker, with no new store or scope
- 20 criteria, S009-AC01 to AC20, owned by 04
- 58 files: 38 that exist and 20 new
> This is Planning's proposed sprint, numbered SPRINT-009 for now and cut from dev. It follows SPRINT-008, push-to-deploy, which stays active.
> Check that the objective matches what you asked for, and that the 20 criteria are the results you would accept. You approve page 24 and 04's page 16 at the sprint start.
Source: docs/asfg/07-planning/24-daily-cycle-sprint-proposal.md, docs/asfg/04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md, docs/asfg/08-low-level-design/30-daily-cycle-task-table.md

## Order of work, and what readiness means
- T1 server, T2 browser data, T3 screens, T4 browser journeys
- Then review, merge into dev, your full day on dev
- Production waits for production push-to-deploy, S008-AC04
- Align result: READY_FOR_09, technical readiness only
> The server comes first, because every screen only sends a request and shows the tracker's answer. After the four build tasks, 10 reviews, 11 merges into dev with you, and you run a full day on dev over two calendar days.
> Ready for 09 is not approval. Before coding: your review of this deck, a commit of the pages, and your approval of the scope and criteria.
Source: docs/asfg/07-planning/35-daily-cycle-plan.md, docs/asfg/07-planning/31-daily-cycle-align-report.md

# Detailed design

## The daily cycle in eight screens
- New day, Feel, Plan, Do, Close, then back to New day
- A day opens only when you tap Open today
- Only Plan shows the whole map
- Close is final; the day is saved to History
![The eight storyboard screens side by side](docs/asfg/08-low-level-design/images/daily-cycle-storyboard/overview.png)
> These are 08's storyboard mockups, drawn from your description and updated with every answer you gave on 8 and 9 December. Cards marked LATER, the Assistant and commitments, wait for a later sprint.
> Check that the flow and what each screen shows match how you want to live a day.
Source: docs/asfg/08-low-level-design/28-daily-cycle-storyboard.md, docs/asfg/08-low-level-design/29-daily-cycle-phases-and-rules.md

## UI model: the day's state lives in your tracker
- LifeBuckets rows 1 to 7: open day, phase, revision
- Rows 8 to 10: the check-in's energy, moods and note
- A stale device gets 409 and writes nothing
- Close day: History append, reset and day's end in one request
> The UI model is the state machine behind the screens. Every move is one event that the server checks and writes, and the screens change only after the tracker answers.
> At the switchover, a day left open from before the update shows as New day, and your first Open today closes it silently into History. Check that this matches what you decided.
Source: docs/asfg/08-low-level-design/ui-model/02-transitions-and-back.md, docs/asfg/08-low-level-design/ui-model/03-tracker-layout.md, docs/asfg/08-low-level-design/ui-model/07-api-proposal.md, docs/asfg/08-low-level-design/ui-model/06-what-opens-on-load.md

## GUI specs: one page per screen
- A tap moves a square white, yellow, green, then blue
- Blue is done; circles keep their own meaning
- A mark keeps its color, with a busy ring, until saved
- Every mark has a 44 by 44 px tap area
![Plan: the whole map with the planned count](docs/asfg/08-low-level-design/gui-specs/images/07-plan.png)
> GUI Specs wrote one page per screen, with its text, states and errors, following the UI model's names. The Assistant bar and cards are deferred to a later sprint.
> Check the colors and the tap order, and look at Plan, Do and Close in the GUI specs folder.
Source: docs/asfg/08-low-level-design/gui-specs/02-shared-layout-and-states.md, docs/asfg/08-low-level-design/gui-specs/07-plan.md, docs/asfg/08-low-level-design/gui-specs/13-map-row-layout.md, docs/asfg/08-low-level-design/gui-specs/12-assistant-bar.md

## What 09 builds from, and how it is tested
- Task table: every file per task, 58 in all
- Server scenarios DC-01 to DC-22
- Browser scenarios GS-01 to GS-14 for the screen criteria
- Independently reviewed on 9 December; fixes made
![Close: the review before Close day](docs/asfg/08-low-level-design/gui-specs/images/09-close.png)
> 09 builds from the task table and tests against two sets of scenarios: DC for the server and the cycle, GS for what the screens show. The align found every commitment covered.
> An independent agent review found one blocking test-date issue and twelve minor ones, all fixed in the owners' pages and recorded on 08's page 31. Your review here is the human check the align asks for before coding.
Source: docs/asfg/08-low-level-design/30-daily-cycle-task-table.md, docs/asfg/08-low-level-design/31-daily-cycle-spec-review.md, docs/asfg/08-low-level-design/ui-model/08-test-scenarios.md, docs/asfg/08-low-level-design/gui-specs/14-browser-scenarios.md, docs/asfg/07-planning/33-daily-cycle-align-coverage-06-08.md
