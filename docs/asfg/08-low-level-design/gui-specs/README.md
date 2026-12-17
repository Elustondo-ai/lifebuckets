# GUI specifications: the daily cycle screens

This folder holds the screen-by-screen specifications for LifeBuckets' daily cycle: New day, Opening, Plan, Do and Close, and the views any screen can open. For each screen it gives the layout, every element and its exact text, the states (loading, empty, offline, error, sync paused), tap targets, accessible labels, and the event each button sends. 09 builds the screens from these pages.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's seven product choices of that day ([v2 page 06](v2/06-decisions.md)). Pages 01 to 16 are updated in place, and pages 17 to 25 are new. Sprint 009 built the earlier version of pages 01 to 16, written on 8 and 9 December; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, nothing of v2.1 is built, and Pablo put it into a new sprint, SPRINT-010 (10 December, "Close 009, start 010"), with the scope he approved; 07's [page 39](../../07-planning/39-sprint-010-start-definition.md) defines it, from 08's [task table](../33-v2.1-task-table.md). What is still open is listed on [page 11](11-open-questions.md). On 11 December 2026 SPRINT-012's pages 26 to 31 were added, and pages 02, 08 to 11, 17 to 21 and 23 were updated, on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)); Sprint 010 built their earlier version, last at `7a338b8`. On 12 December page 32 was added and pages 24, 26 to 31 updated for Pablo's Drive architecture. On 13 December 2026 pages 34 to 37 were added for SPRINT-013 planning: the hybrid Connect, with folder sharing plus `drive.file`. They are planning only, and page 28 stays dev's baseline until 06's experiments pass.

<a href="v2/images/00-storyboard.png"><img src="v2/images/00-storyboard.png" width="640" alt="MOCKUP. The v2.1 master storyboard: New day with Before opening; the Opening group with Awareness, its drill-down and Feel; Plan with the overview, A to G planning and detailed thinking; Do; Close. On the right, views reachable from any screen: bucket page, bucket with sub-buckets, menu and tree."></a>

*Figure: MOCKUP, not the live app. The v2.1 storyboard these pages specify; each page embeds its own mockup.*

## Pages

| Page | Screen | UI model step, view or event |
| --- | --- | --- |
| [01 Navigation](01-navigation.md) | The steps bar and steps line, the action bar, and what each button sends | `open`, `next`, `back`, `cancel`, `review`, `close`; `step`, `view`, `return` |
| [02 Shared layout and states](02-shared-layout-and-states.md) | The frame, the color key, names without codes, the tap progression, and the shared states | All, and offline |
| [03 New day](03-new-day.md) | Before opening: the date, "new" and Open today | `new-day` |
| [04 An older day is open](04-new-day-older-day-open.md) | New day when an earlier day was never closed | `day-left-open` |
| [05 Opening](05-feel.md) | The group of Awareness and Feel, and what replaced the red list | `feel` |
| [06 Feel](06-check-in.md) | Four optional sliders and a note, with dictation | `check-in` |
| [07 Plan](07-plan.md) | Plan's three steps and its counts | `plan` |
| [08 Do](08-do.md) | The planned luckets, in map order, with Done and names that open pages | `do` |
| [09 Close](09-close.md) | Outcome counts, one choice per row, checks, and Close day | `close` |
| [10 Closed](10-closed.md) | The evening after closing: where the day was saved, and an optional plan-ahead | `day-closed` |
| [11 Questions and answers](11-open-questions.md) | GQ-01 to GQ-17, Pablo's seven choices, and what is still open | – |
| [12 Assistant](12-assistant-bar.md) | The command bar since SPRINT-014: commands with Undo, and answers to questions | – |
| [13 Map rows](13-map-row-layout.md) | 44 px tap areas at 375 px, nine pairs, the tree's toggle | Tree |
| [14 Browser scenarios](14-browser-scenarios.md) | Fixtures, criterion-to-scenario map, and gaps for 04 | – |
| [15 Scenarios: marks and the queue](15-scenarios-marks.md) | GS-01 to GS-07, GS-15 to GS-19, GS-28 | All phases |
| [16 Scenarios: what each screen shows](16-scenarios-screens.md) | GS-08 to GS-14, GS-20 to GS-27, GS-29 | All phases |
| [17 Awareness](17-awareness.md) | The calm summary and its drill-down | `awareness` |
| [18 Whole-life overview](18-overview.md) | Every category at a glance, before and after planning | `overview` |
| [19 Daily planning A to G](19-planning-a-to-g.md) | One category at a time, the square's meaning in words | `planning`, `a` to `g` |
| [20 Bucket workspace](20-bucket-workspace.md) | One page at every level, with children | View: bucket |
| [21 Detailed thinking](21-detailed-thinking.md) | The ordered list, then one step per selected bucket | `thinking` |
| [22 Menu, views and Return](22-menu-views-and-return.md) | The menu, direct entry, and Return to the same place | `view`, `return` |
| [23 Tree](23-tree-view.md) | The whole map, as a view in any phase | View: tree |
| [24 Sync chip](24-sync-chip.md) | Changes kept on the device, batches, and the chip's states | The queue |
| [25 Dictation](25-dictation.md) | The small microphone inside a text field | – |
| [26 Register and Log in](26-register-and-log-in.md) | The choice when signed out, and what each answer shows | Account states |
| [27 Local mode](27-local-mode.md) | The local notice, sign-out that keeps work, a missing copy, the assistant blocked | Local storage |
| [28 Connect a folder](28-connect-a-folder.md) | Who can see it, the folder picker, the checks, and uploading earlier days | Connecting |
| [29 Close day with a copy](29-close-copy-and-recovery.md) | The steps after Close day, D3's folder step, recovery, and the local close | `close` |
| [30 Close account](30-close-account.md) | Two confirmations, a download, and guidance; Drive untouched | Account |
| [31 SPRINT-012 decisions and questions](31-sprint-012-decisions-and-questions.md) | Pablo's D1 to D8, what is still open, and questions for Pablo | – |
| [32 Account menu and Drive approval](32-account-menu-and-drive-approval.md) | Disconnect Google, Sign out and Close account side by side, and "Drive needs approval" on every screen | Drive access |
| [33 Consequential operations](33-consequential-operations.md) | Every deletion, revoke or other consequential step a screen can trigger, with its confirmation and what the user is told | – |
| [34 Connect your folder: steps 1 and 2](34-connect-your-folder-four-steps.md) | SPRINT-013 planning: the intro, choosing a folder in My Drive, and sharing it with the integration address | Connecting, hybrid |
| [35 Checking the folder and file creation](35-checking-the-folder-and-file-creation.md) | SPRINT-013 planning: the folder link's checks and their texts, the `drive.file` permission, and the finish | Connecting, hybrid |
| [36 Why both permissions, and recovery](36-why-both-permissions-and-recovery.md) | SPRINT-013 planning: the explainer, checking in Google, a band for each missing permission, Disconnect for both, moving full-Drive users | Drive access, hybrid |
| [37 Move into a new tracker](37-move-into-a-new-tracker.md) | SPRINT-013 planning: the one-time move when LifeBuckets finds a tracker it didn't make, as Pablo decided in Q9 and Q9b | Connecting, hybrid |
| [v2.1 proposal](v2/README.md) | The daily lifecycle after PME's 9 December review: storyboard, mockups, definitions, journeys and decisions | All |

## Inputs

[v2.1](v2/README.md), with Pablo's [choices](v2/06-decisions.md), the [definitions](v2/07-definitions.md) and the [journeys](v2/09-journeys.md); 08's [answers to GUI — React](../32-v2-answers-for-gui-react.md). The [UI model](../ui-model/README.md), including its v2.1 pages 11 to 13: phases, events, steps, views, stored data and the queue; that folder owns those names and rules, and these pages follow them and never redefine them. 05's [background saving defaults](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md), and today's app, read only.

## Boundaries

This folder owns screens: what the user sees and taps. The state model and what the tracker stores belong to [ui-model](../ui-model/README.md), and timing and routes to 05. Use cases stay with 03, and acceptance criteria with 04. The Sprint 009 mockups and their HTML sources are in [images](images/README.md); v2.1's are in [v2/images](v2/images/README.md).
