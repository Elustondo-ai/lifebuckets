# GUI v2.1: the daily lifecycle, storyboard and mockups

This folder is ASFG-08's design for the daily cycle after PME's usability review of the DEV app on 9 December 2026. It evolves the Sprint 009 app rather than replacing it. The morning is quiet. Awareness and Feel form an Opening group. A whole-life panorama comes before guided planning from A to G. Every bucket and sub-bucket gets the same workspace. Detailed thinking lets a reflection count as the day's work. A contextual assistant is on every screen. Changes are saved on the device and synced in the background.

**Status.** v2.1, 9 December 2026. It revises v2 after Codex's review, which Pablo forwarded through 08. The direction is unchanged; state definitions, consistency between views, entry context and voice are made exact. On 10 December Pablo decided its seven product choices, each the recommendation ([page 06](06-decisions.md)). ASFG-08 updated the [detailed GUI specs](../README.md) with the UI model, and 03 and 04 their use cases and criteria. Nothing is built. Pablo put v2.1 into a new sprint, SPRINT-010 (10 December, "Close 009, start 010"), with the scope he approved; 07's [page 39](../../../07-planning/39-sprint-010-start-definition.md) defines it, from 08's [task table](../../33-v2.1-task-table.md).

<a href="images/00-storyboard.png"><img src="images/00-storyboard.png" width="640" alt="MOCKUP. The v2.1 master storyboard: New day with Before opening; the Opening group with Awareness, its drill-down and Feel; Plan with the overview, A to G planning and detailed thinking; Do; Close. On the right, views reachable from any screen: bucket page, bucket with sub-buckets, menu and tree. Dark arrows are phase events labelled Open today, Start planning, Start Do, Go to Close and Close day; grey arrows are steps; a blue dashed bridge leads from lists to bucket pages. A color key sits at the bottom right."></a>

*Figure: The master storyboard. MOCKUP, not the live app; static HTML rendered in Chrome on 9 December 2026.*

## How each statement is marked

| Mark | Meaning |
| --- | --- |
| Confirmed by Pablo | Pablo decided it, or his PME review asked for it |
| Existing, kept | The app does it today and v2.1 keeps it; built is not the same as approved |
| Proposed | ASFG-08's design, or a specialist's default; open to change |
| Open | A decision for Pablo, or for a specialist, before the detailed specs |
| Deferred | Wanted, but not in the next increment |

## Pages

| Page | What it covers |
| --- | --- |
| [01 Storyboard](01-storyboard.md) | The whole day, the Opening group, phases and steps |
| [02 Morning](02-morning.md) | Before opening, Awareness with its drill-down, Feel |
| [03 Planning](03-planning.md) | The overview before and after, A to G on the color rule, the tree |
| [04 Workspaces](04-workspaces.md) | One workspace at every level, children, detailed thinking |
| [05 Do, Close and what every screen shares](05-do-close-shared.md) | Do, Close's shared controls, menu, assistant, sync |
| [06 Decisions](06-decisions.md) | Pablo's product choices with recommendations, then defaults and rules |
| [07 Definitions](07-definitions.md) | What a circle and a square mean, and Concern and Act against that |
| [08 Navigation](08-navigation.md) | Guided and direct entry, phase events and their buttons |
| [09 Journeys](09-journeys.md) | Four worked journeys on one set of example data |
| [10 Change summary](10-change-summary.md) | How each review finding was handled |
| [Review deck outline](review-deck.md) | The editable source of the review PowerPoint |
| [Images](images/README.md) | The mockups, their HTML sources, and how they are rendered |

**Sources.** PME's review deck "LifeBuckets-DEV-Review-2026-12-09-v2", kept outside the repository. Codex's review of v2, as 08 relayed it. The Sprint 009 specs in this folder's parent. UI model pages [11](../../ui-model/11-v2.1-phase-events-and-navigation.md), [12](../../ui-model/12-v2.1-color-meanings-check.md) and [13](../../ui-model/13-v2.1-saving-at-once.md). 05's [background saving defaults](../../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md). The app's code, read only.
