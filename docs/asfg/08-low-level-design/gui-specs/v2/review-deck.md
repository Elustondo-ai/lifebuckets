---
title: LifeBuckets v2.1: the daily lifecycle
subtitle: Storyboard, mockups and journeys · proposal for Pablo's review · 9 December 2026
image: docs/asfg/08-low-level-design/gui-specs/v2/images/00-storyboard.png
notes: This deck revises v2 after Codex's review of it. The direction is the same: a quiet opening, Awareness, Feel, the panorama, A to G planning, bucket pages, sub-buckets, detailed thinking, the menu, the tree and local-first saving. What changed is exactness: what each color means, what each button does, how views agree, how you come back from anywhere, and what happens when you speak. Every screen is a mockup; nothing is built, and no sprint or specification has changed.
---

# Overview

## How to read this deck
Confirmed: Something you decided, or your PME review asked for. It cites the slide or the date.
Existing: What the app does today and v2.1 keeps. Built is not the same as approved.
Proposed: ASFG-08's design, or a specialist's default. You can change any of it.
Open: A decision for you, or for a specialist, before the detailed specs.
Deferred: Wanted, but not in the next increment.
> Every slide sorts its points into these five kinds. Green is confirmed by you, light blue is existing, blue is proposed, amber is open, grey is deferred.
> v2 had one "Confirmed" label for both your decisions and what the app happens to do. Codex asked to split them, so they are now apart.
Source: docs/asfg/08-low-level-design/gui-specs/v2/README.md

## What changed from v2
Proposed: Awareness and Feel are now two named steps of an Opening group, so Awareness never sits under the Feel tab. The stored phase stays feel.
Proposed: Every screen uses your 8 December color rule, written in words beside each square. Concern and Act become a comparison for you to decide on.
Proposed: The same workspace for every bucket and child, and a clear order for parents and children in detailed thinking.
Proposed: Named buttons for every move of the day, views with Return to where you came from, one set of example data on every screen, and four worked journeys.
Proposed: A complete voice flow, dictation kept apart, and sync wording that matches the logs: the limit PME hit was our own.
> Ten pages and a change summary map each of Codex's findings to what changed. The decisions page turns v2's nine questions into seven choices, each with a recommendation.
Source: docs/asfg/08-low-level-design/gui-specs/v2/10-change-summary.md

## The master storyboard
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/00-storyboard.png
> The day runs from New day, through Opening, Plan and Do, to Close. Dark arrows are the buttons that move the day: Open today, Start planning, Start Do, Go to Close and Close day. Grey arrows are steps inside a phase.
> On the right are views you can open from anywhere: a bucket's page, a bucket with children, the menu and the tree. They have Return, never phase buttons.
> The key at the bottom right is now on every planning screen.
Source: docs/asfg/08-low-level-design/gui-specs/v2/01-storyboard.md

## Definitions: what a circle and a square mean
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/14-color-meanings.png
> This is your rule of 8 December, unchanged. The square is today: white not planned, yellow a warning, green under control and fine if missed, blue done, red bad if missed. Only red and yellow block Close day.
> The circle is the condition. It steps in the same order but never means done. Finishing today's work never changes it: Mind can be done today and still red.
> The right side lists which control changes which value, and how to reopen a done item with the palette.
Source: docs/asfg/08-low-level-design/gui-specs/v2/07-definitions.md

## Moving around without changing the day
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/17-navigation.png
> Three kinds of action. Dark buttons are phase events: they open, move or close the day. Outlined buttons are steps, views or Return: they only change the screen.
> Guided entry follows the sequence. Direct entry opens a view, and Return goes back to the same screen and scroll.
> The events are the UI model's. The labels are mine, and the UI model confirmed that each sends the right event.
Source: docs/asfg/08-low-level-design/gui-specs/v2/08-navigation.md

# Opening

## 01 Before opening: keep the quiet
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/01-before-opening.png
Confirmed: The date, "New day · not open yet", an explicit Open today, and whitespace. No backlog or urgency list (PME 4).
Proposed: Commitments before 10 a.m., hidden when there are none. A thought through the round microphone. The menu and the sync chip in the header.
Open: Where commitments come from.
Deferred: What the assistant does with a thought.
> The first screen stays almost empty. The commitment shown is a sample.
Source: docs/asfg/08-low-level-design/gui-specs/v2/02-morning.md

## 02 Awareness: a calm summary first, details on request
Big: docs/asfg/08-low-level-design/gui-specs/v2/images/02-awareness-variants.png
Confirmed: Awareness is not Feel. No alarming list of reds without explanation (PME 5).
Proposed: A, the calm summary, is the main candidate. B opens from it. Time-critical, poor condition and long-standing concern stay apart; nothing invents urgency or reasons.
Open: Needs your review with real tracker data.
Deferred: Reasons or ranking written by an agent; how long an area has been red, which needs History.
> Awareness asks "what should I know about today?" and Feel asks "how am I arriving today?". They are two screens in the Opening group.
> C is set aside: it mixed concerns into the personal check-in.
Source: docs/asfg/08-low-level-design/gui-specs/v2/02-morning.md

## 03 Feel: how am I arriving today?
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/03-feel.png
Confirmed: Feel asks about you before planning. Free text and the microphone stay (PME 6).
Proposed: Four optional sliders, each "Not set" until touched, with a clear button. Words or voice alone are enough. The field's small microphone types into the field.
Open: Which measures to keep, and how they are stored: choice 5.
> An untouched slider saves nothing, so no score is ever invented.
Source: docs/asfg/08-low-level-design/gui-specs/v2/02-morning.md

# Plan

## 04 The overview, before and after planning
Big: docs/asfg/08-low-level-design/gui-specs/v2/images/04-overview-before-after.png
Confirmed: A panorama first, not a form. Squares start white; circles keep their colors (PME 7).
Proposed: The color key on top. After A to G the same screen shows today's plan. An alternative with marks twice as large, all seven categories on one screen.
Open: Which panorama you prefer. I recommend the larger marks.
> The numbers agree on every screen: 12 planned, 6 red areas.
Source: docs/asfg/08-low-level-design/gui-specs/v2/03-planning.md

## 05 A to G, on your color rule
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/05-guided-planning.png
Confirmed: A guided A to G after the overview, sharing one state with the overview and the tree (PME 8). Your 8 December tap order.
Proposed: The same square and tap as everywhere, with its meaning written beside it. A parent's row says how many children are planned; the count opens its workspace.
Open: Concern and Act instead: choice 1, on the next slide.
Deferred: Agents pre-filling suggestions.
> Body shows "2 of 3 planned": its own square stays white, and its children carry today's plan.
Source: docs/asfg/08-low-level-design/gui-specs/v2/03-planning.md

## Concern and Act, against your rule
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/15-concern-act.png
> Four conflicts. Concern is yellow, and yellow blocks Close day. Act is green, which means fine if missed, so Close would never ask whether you acted. A second tap would mean two different things. Neither button reaches red or blue.
> I recommend keeping your rule on A to G. Adopting Concern and Act would change what yellow and green mean in Do and Close, so it is your decision.
Source: docs/asfg/08-low-level-design/gui-specs/v2/07-definitions.md

## 06 The tree, a view of the same plan
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/06-tree.png
Confirmed: Keep the full tree and its coloring, reachable from the menu (PME 9, 10).
Proposed: The header pairs now come from the same values as the rows. All of A0 to A8 is shown, then B to G below. Return goes back to where it was opened.
> In v2 the header squares were white while the rows were colored. That is fixed.
Source: docs/asfg/08-low-level-design/gui-specs/v2/03-planning.md

## 07 and 08 One workspace at every level
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/08-sub-buckets.png
Confirmed: Every bucket has its own page, from anywhere (PME 12). A parent shows its real children (PME 14).
Proposed: The same order for every bucket and child: its place, its own status and today, its situation, reflection and intentions, then its children. Parent and children are edited separately.
Open: Whether a parent's color ever comes from its children. I recommend waiting until you have planned at child level.
Deferred: Tasks, documents and history; activities as a third level.
> Body keeps its own controls. In v2 they had shrunk to a breadcrumb.
Source: docs/asfg/08-low-level-design/gui-specs/v2/04-workspaces.md

## 09 Detailed thinking: the order
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/09a-thinking-order.png
Confirmed: After coloring, open each selected bucket (PME 13).
Proposed: Selected means red, yellow or green, as Do counts it, children included. A parent comes before its selected children. A child whose parent isn't selected takes its place. Nothing is asked twice.
> Twelve in the example: nine buckets and three sub-buckets. Opening a child or the menu during thinking returns to the same step.
Source: docs/asfg/08-low-level-design/gui-specs/v2/04-workspaces.md

## 09 Detailed thinking: reflection as the work
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/09-detailed-thinking.png
Confirmed: Reflection can be the day's action, and no made-up task is created (PME 13).
Proposed: Write or dictate, then optionally choose: Done for today writes blue, Still to do today keeps the square, Not today writes green. Next alone keeps the text and changes no color.
Open: What a reflection writes: choice 2. I recommend option B.
> In v2 the screen said "done" while the square was still yellow. Now the square turns blue, and the line under it says Mind's condition is still red.
Source: docs/asfg/08-low-level-design/gui-specs/v2/04-workspaces.md

## Three reflections, one rule
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/16-reflection-examples.png
> A reflection recorded changes no color. A reflection that is enough becomes blue, through Done for today. A reflection that leads to more work keeps the square as it is.
> In all three the Status circle stays as it was.
Source: docs/asfg/08-low-level-design/gui-specs/v2/04-workspaces.md

# Do and Close

## 10 Do: kept, with working links
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/10-do.png
Existing: The current checklist, and Done writes blue (PME 11).
Proposed: Tap a name to open its workspace as a view; Return comes back to the same scroll. Names without repeated codes.
Deferred: Time, priority and context views.
> Do lists the same 12 as detailed thinking, in tracker order, with children indented.
Source: docs/asfg/08-low-level-design/gui-specs/v2/05-do-close-shared.md

## Close: same behavior, shared controls
Big: docs/asfg/08-low-level-design/gui-specs/v2/images/19-close-shared.png
Existing: Close as GUI page 09 specifies it; you have not reviewed it (PME 3, 20).
Proposed: The menu, the sync chip and the round microphone replace today's Assistant link. Nothing else changes.
Open: Close day waits for an empty queue, only if you approve queuing marks.
> This settles Close's exception to the shared controls without redesigning Close.
Source: docs/asfg/08-low-level-design/gui-specs/v2/05-do-close-shared.md

# Everywhere

## The menu
Image: docs/asfg/08-low-level-design/gui-specs/v2/images/11-menu.png
Confirmed: A global menu exposes the screens and keeps the tree (PME 10).
Proposed: Grouped like the steps bar. It marks the current screen; a screen outside today's phase opens as a view with Return.
Deferred: Tasks, Calendar and History.
> Opening a screen from the menu never moves the day.
Source: docs/asfg/08-low-level-design/gui-specs/v2/05-do-close-shared.md

## Two microphones, two jobs
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/12-assistant-voice.png
> The round microphone asks the assistant: listen, check and fix the words, send, read the answer. It reads the screen and changes nothing; closing it keeps nothing.
> The small square microphone inside a field types into that field, like typing.
> I propose the bottom bar; you first asked for the entry at the top, so that is your call. What the assistant may keep is still open.
Source: docs/asfg/08-low-level-design/gui-specs/v2/05-do-close-shared.md

## Saving on the device, syncing in the background
Big: docs/asfg/08-low-level-design/gui-specs/v2/images/13-sync-states.png
Confirmed: Local first, batched writes, backing off when refused (PME 15, 16).
Proposed: A chip says Saved, waiting, Syncing, Offline, Retry in 42 s or Paused. The numbers are 05's proposal.
Open: Queuing color marks reverses two Sprint 009 decisions: choice 3. I recommend it.
> 11's logs settle the cause: 15 taps in 62 seconds made 30 requests, and our own limit of 30 a minute refused the next two. Google refused nothing.
Source: docs/asfg/08-low-level-design/gui-specs/v2/05-do-close-shared.md

# Journeys

## Journey 1 · Planning through children
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/20-journey-children.png
> Overview, A to G, Body's workspace, the ordered list, Fasting's step, the overview again, and Do. Body stays unselected while two of its children are planned.
Source: docs/asfg/08-low-level-design/gui-specs/v2/09-journeys.md

## Journey 2 · Reflection as today's work
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/21-journey-reflection.png
> Mind: a reflection, an explicit Done for today, a blue square, and a red circle that stays red. Do shows it done.
Source: docs/asfg/08-low-level-design/gui-specs/v2/09-journeys.md

## Journey 3 · Do, a bucket, a child, and back
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/22-journey-return.png
> Do, We, Family, back to We, back to Do, at the same scroll, with the day still in Do. Then a detour from step 3 of detailed thinking returns to step 3.
Source: docs/asfg/08-low-level-design/gui-specs/v2/09-journeys.md

## Journey 4 · Offline edits that sync later
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/23-journey-offline.png
> Three taps while offline, the app closed and reopened, then one batch. This journey needs your approval to queue color marks.
Source: docs/asfg/08-low-level-design/gui-specs/v2/09-journeys.md

# Decisions

## Your product choices, with my recommendations
Open: 1 · A to G: keep your square (recommended) or Concern and Act. 2 · A reflection writes no color unless you choose Done for today (recommended, option B).
Open: 3 · Queue color marks on the device (recommended). 4 · Awareness as summary A with drill-down B, inside Opening (recommended).
Open: 5 · Four optional Feel sliders (recommended) or today's energy and moods. 6 · A blue circle means the best condition (recommended).
Open: 7 · The assistant in the bottom bar (recommended) or at the top.
> Each choice has an example and the alternative's tradeoff on the decisions page.
Source: docs/asfg/08-low-level-design/gui-specs/v2/06-decisions.md

## Settled, recommended by specialists, or going ahead
Confirmed: Rules from sources: your 8 December color rule; the limit PME hit was ours; the six phase events; Close as built; nine A pairs on DEV.
Proposed: Specialists' defaults: 05's timing and retries; the UI model's queue, steps and views; my button labels, whose events the UI model confirmed.
Deferred: Roll-up from children, commitments' source, Tasks, Calendar, History and acting for you.
> Only the seven product choices wait for you.
Source: docs/asfg/08-low-level-design/gui-specs/v2/06-decisions.md

## Seven questions to answer after the walkthrough
Wide: docs/asfg/08-low-level-design/gui-specs/v2/images/24-seven-questions.png
> Does this match how you plan and work? Do the colors keep their meanings? Can you work at bucket or child level? Can you reflect without inventing a task? Can you move without losing your place or changing the day? Do you understand what happens when you speak? Can you trust that your changes are kept?
> After you approve, I update the detailed GUI specs, and the UI model, 05, 03 and 04 follow. No sprint is created before then.
Source: docs/asfg/08-low-level-design/gui-specs/v2/10-change-summary.md
