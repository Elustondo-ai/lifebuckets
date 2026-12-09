---
project: LifeBuckets
sprint: SPRINT-009, proposed: the daily cycle
presenter: Pablo
date: 9 December 2026
notes: This deck walks through what stages 01 to 08 documented for the proposed daily-cycle sprint, in lifecycle order, so Pablo can review it before any code is written. ASFG-08 assembled it from the stage documents; it adds nothing of its own, and none of those documents has been accepted yet.
---

# Context

## LifeBuckets today: one life map from your own tracker
- A personal app for looking after one's whole life, on a phone or a desktop browser
- Since Sprint 006 the map comes from the user's own Google Sheets tracker, and colors are saved there
- An open day and Close day exist; Close day blanks the Day column and keeps no copy
- The Assistant is a separate chat that only the owner can use
![The life map in September 2026, before Sprint 006](docs/asfg/01-context-and-domain-analysis/images/life-map-collapsed-sprint-003.png)
> This is where we start. LifeBuckets shows every life area as a map, and since Sprint 006 that map is the user's own tracker spreadsheet.
> The screenshot is older than Sprint 006, so its data came from Firestore, but the layout is still the one in use.
> Today a day opens by itself on first load, and Close day throws the day's colors away. The daily cycle changes both.
> Check: does this still describe the app you use every day?
Source: docs/asfg/01-context-and-domain-analysis/01-what-lifebuckets-is.md

## The domain: condition, action and the open day
- Categories, buckets and sub-buckets, called luckets, in a shallow tree
- Each lucket has two separate signals: a Status circle for its condition and an Action square for the open day
- Everything lives in the tracker: the Daily tab holds the rows, the LifeBuckets tab holds LifeBuckets' own notes
> The domain is small on purpose. Every lucket carries two independent signals: how the area actually is, the circle, and what is being done about it today, the square.
> The open day is the day those squares belong to. All of it lives in the tracker; LifeBuckets only reads and writes it.
> Check: the daily cycle keeps these two signals separate, and a circle never means done.
Source: docs/asfg/01-context-and-domain-analysis/04-domain-model.md

# Purpose

## Why LifeBuckets exists
- One place to see the whole life: every area, its condition, and what is done about it today
- A truthful map: no average or ranking that hides an area
- It names a daily cycle of observing, thinking, acting and reviewing
- It must not impose a daily completion ritual; the User reviews at their own pace
![The purpose concept: scattered tools today, one life map, what gets better](docs/asfg/02-purpose/images/lifebuckets-purpose.svg)
> Purpose says why the app exists: one place to see a whole life, truthfully.
> It already names a daily cycle as one of the rhythms to support. It also says the app must not impose a daily completion ritual.
> Check: Close day now waits until no planned lucket is red or yellow. Decide whether that is a ritual or a consistency check.
Source: docs/asfg/02-purpose/01-purpose.md

## The daily cycle: Pablo's decisions of 8 and 9 December
- A day opens only when the User taps Open today, never by itself
- The check-in is kept and always asked; its answers stay in the tracker
- Close day appends the day to one History tab, then resets it; close is close
- The whole map shows only in Plan; the Assistant waits for a later sprint
> These are your decisions, as Purpose recorded them. Every step of the day is now a tap by the User.
> The tracker holds the current day, check-in included, and Close day keeps a copy of the day in a History tab before it resets the squares.
> Check that each line matches what you meant.
Source: docs/asfg/02-purpose/09-daily-cycle-purpose.md

# Use cases

## Who does what in a phased day
- UC-02, review the life map, becomes Plan, the only phase with the whole map
- New use cases: start the day, check in, work the plan, go back to an earlier phase
- UC-09 retires: colors have been written to the tracker since Sprint 006
- UC-11's "the first visit opens today" gives way to the tap
![Today's use-case model, before the daily cycle](docs/asfg/03-system-model-and-use-cases/images/use-case-model.svg)
> Use cases places each thing the user does on a phase of the day. The picture is today's model; the daily-cycle changes are listed on the slide.
> The main change is that reviewing the whole map becomes Plan, and a few new use cases appear around it.
> Check: the use-case pages still need 03's update before the sprint starts.
Source: docs/asfg/03-system-model-and-use-cases/17-daily-cycle-alignment-review.md, docs/asfg/07-planning/26-daily-cycle-sprint-open-items.md

# Evaluation

## Twenty criteria: S009-AC01 to AC20
- AC01 to AC05: opening by tap, the stored phase, moves, stale devices, what opens on load
- AC06 to AC08 and AC18: tapping marks, Plan, Feel, Do, and the map only in Plan
- AC09, AC10, AC17 and AC19: Close's checks, History, and close is final
- AC14: your full day on dev with a dev copy of the tracker; AC15: production only after it
> These are 04's criteria, the observable results that show the daily cycle works. Each one names how it is tested.
> AC14 is yours: a real day on dev, from Open today to Close day, then checking that History holds the day and the squares are blank.
> Check: the criteria need your approval at the sprint start.
Source: docs/asfg/04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md

## How the screens and the server get tested
- 22 server scenarios, DC-01 to DC-22, in the UI model
- 14 browser scenarios, GS-01 to GS-14, for the screen criteria
- Browser tests run at 375 px with the real UTC date and a simulated Google
- Six wording gaps between 04 and the GUI specs were settled on 9 December
> Every criterion maps to concrete scenarios: the server ones in the UI model, the screen ones in the GUI specs.
> The browser tests use the real date, because the test server has no clock control, and fix the browser's clock at noon.
> Check: nothing here calls real Google; your AC14 day is the first real run.
Source: docs/asfg/08-low-level-design/gui-specs/14-browser-scenarios.md, docs/asfg/08-low-level-design/ui-model/08-test-scenarios.md

# Architecture

## Close day: one request into one History tab
- History has 18 columns: Day, Closed at, Daily's 13 columns, Energy, Moods, Note
- Each close appends one row per Daily item and one check-in row
- One batchUpdate appends to History, blanks the Day squares and the check-in, and ends the day, all or nothing
- No new Google scope: the tracker stays the only store
> Architecture designed how a day is kept. You chose one History tab instead of a tab per day.
> Close day is a single request that Google applies atomically, so the squares are never cleared without the history.
> The check-in lives in rows 8 to 10 of the LifeBuckets tab until Close day moves it to History.
> Check: your tracker's existing History tab is adopted and its header rewritten on the first close.
Source: docs/asfg/05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md

# Proof of concept

## No separate proof; four checks in your dev day
- Google documents that a batchUpdate is applied atomically; the simulated tracker checks one ordered request
- What only real Google can show is checked at your first Close day on the dev copy
- O1 all or nothing, O2 nothing else changed, O3 where the rows land, O4 a note starting with "=" stays text
> 06 decided no separate proof of concept is needed: atomicity is documented, and the tests check the request.
> The few things only real Google can show are folded into your AC14 day on the dev copy, as four checks.
> Check: if O1 or O2 fails, stop and restore the dev copy from version history.
Source: docs/asfg/06-viable-proof-of-concept/12-daily-cycle-close-poc-decision.md

# Sprint plan

## The proposed sprint: objective and order
- Open each day with a tap, move it through Feel, Plan, Do and Close, kept in your own tracker
- T1 server, T2 browser data, T3 screens, T4 journeys, all by 09
- Then R1 review, R2 merge into dev, R3 your full day on dev, R4 production
- 58 paths: 38 exist and 20 are new; the align reports READY_FOR_09, technical readiness only
> Planning's plan orders the work: the server first, because every screen only sends a request and shows what the tracker answers.
> Production waits for push-to-deploy to production, which SPRINT-008 has not finished.
> Check: readiness here is technical; your review, the commit and the sprint start still come first.
Source: docs/asfg/07-planning/24-daily-cycle-sprint-proposal.md, docs/asfg/07-planning/35-daily-cycle-plan.md, docs/asfg/07-planning/31-daily-cycle-align-report.md

## Deferred, and what happens before the start
- Deferred: the Assistant bar and cards, commitments, time-of-day groups in Do, the sensible range in Plan
- Before the start: your review, committing the uncommitted pages, approving the criteria
- Releasing needs SPRINT-008's push to dev
> These items wait for later sprints, so the screens use their "no Assistant" and "no commitments" states.
> Most of the pages in this deck are still uncommitted, and a sprint starts only from a clean tree.
> Check: what you want changed before the commit.
Source: docs/asfg/07-planning/24-daily-cycle-sprint-proposal.md, docs/asfg/07-planning/35-daily-cycle-plan.md

# Detailed design

## The day, screen by screen
- New day, Feel with the check-in, Plan, Do, Close, then Closed
- Next moves one step forward; Back and the steps bar reach earlier phases
- An older day still open must be closed before today opens
![The 8 December storyboard; the Assistant cards and commitments drawn there are now deferred](docs/asfg/08-low-level-design/images/daily-cycle-storyboard/overview.png)
> This is 08's storyboard of the day. Since it was drawn, the Assistant's message and the commitments were deferred, so New day is now just the date and Open today.
> Every phase screen has Back and Next. Moving forward is one step at a time; going back keeps every mark.
> Check: the order of the screens and what each one asks of you.
Source: docs/asfg/08-low-level-design/28-daily-cycle-storyboard.md, docs/asfg/08-low-level-design/gui-specs/01-navigation.md

## Plan: tap to step a color
- A tap goes white, yellow, green, then blue; red is set from the palette, on a long press
- Blue means done; circles share the tap order but never mean done
- A counter shows how many are planned and never blocks Next
- Every mark has a 44 by 44 px tap area on the whole map
![Plan with its counter and 44 px tap areas](docs/asfg/08-low-level-design/gui-specs/images/07-plan.png)
> Plan is the only screen with the whole map. You plan by tapping squares: once for yellow, twice for green.
> Red should be rare, so it comes only from the full palette for now.
> A tap only asks for the next color; the mark changes when the tracker confirms.
Source: docs/asfg/08-low-level-design/gui-specs/02-shared-layout-and-states.md, docs/asfg/08-low-level-design/gui-specs/07-plan.md, docs/asfg/08-low-level-design/gui-specs/13-map-row-layout.md

## Close and Closed: checks, History, final
- Planned, done and still-open counts, and three checks before Close day
- Done writes blue; Not today writes green, fine to miss
- "Close day saves today in your tracker's History tab, then clears today's Action squares."
- Close is final: Closed offers only tomorrow
![Close with one failing check and Close day disabled](docs/asfg/08-low-level-design/gui-specs/images/09-close.png)
> Close is the review at night. Close day stays disabled until no planned lucket is red or yellow, every change is saved and the numbers match.
> The line under the button says what closing does, with no dialog.
> Check: you can't undo a close, so this screen is the confirmation.
Source: docs/asfg/08-low-level-design/gui-specs/09-close.md, docs/asfg/08-low-level-design/gui-specs/10-closed.md

## The model behind the screens
- Phases: new-day, feel, plan, do, close; events: open, next, back, cancel, review, close
- LifeBuckets rows 1 to 10 hold the day, phase, revision and check-in
- Screens only send requests; the tracker's answer changes them
- A move from a device that is behind writes nothing and answers 409
> The UI model is the state machine behind the screens. Every move is one request that the server checks against what the device showed.
> If another device moved the day first, the request is refused and the page shows what the tracker holds.
> Check: nothing is merged or queued, offline included.
Source: docs/asfg/08-low-level-design/ui-model/01-phases-states-and-events.md, docs/asfg/08-low-level-design/ui-model/02-transitions-and-back.md, docs/asfg/08-low-level-design/ui-model/10-component-architecture.md
