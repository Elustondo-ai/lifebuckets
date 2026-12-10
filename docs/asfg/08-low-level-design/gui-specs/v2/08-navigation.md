# Navigation: guided entry, direct entry, and what moves the day

v2 said "Next and Back", which didn't say what moves the day. v2.1 keeps three kinds of action apart. Phase events open, move or close the day. Steps move between screens, categories or buckets inside a phase. Views open any screen for a look, with Return. The names come from UI model [page 11](../../ui-model/11-v2.1-phase-events-and-navigation.md).

**Status.** v2.1 proposal for Pablo's review, 9 December 2026. The events and steps are the UI model's. The button labels are GUI Specs'; the UI model confirmed that each one sends the right event.

<a href="images/17-navigation.png"><img src="images/17-navigation.png" width="640" alt="MOCKUP. Top: eight boxes for the guided day, each with its buttons, dark for phase events and outlined for steps. Bottom left: direct entry, a view and Return. Bottom right: a table of the six phase events and their buttons."></a>

*Figure: Dark buttons are phase events and write the stored day. Outlined buttons are steps, views or Return, and change only the screen.*

## Phase events and their buttons

| Event | Where | Button |
| --- | --- | --- |
| `open` | New day → Opening; or, on Closed, tomorrow | Open today; Plan Wednesday, Dec 9 now (GUI page 10) |
| `next` | Feel → Plan, carrying the check-in | Start planning |
| `next` | Detailed thinking → Do | Start Do |
| `next` | Do → Close | Go to Close |
| `back` | To an earlier phase | ‹ Back to Feel, ‹ Back to Plan, ‹ Back to Do |
| `cancel` | Awareness → New day, shown only while no Day cell is colored | Undo opening |
| `review` | An older open day → Close; if it is already at Close, it only shows it | Review and close Dec 5 (GUI page 04) |
| `close` | Close → New day | Close day |

- **Steps** write nothing: "Continue: Feel", "Continue: A–G", "Next: B · Things", "Next: A21 Fasting", "‹ Overview". The step is kept in the URL, so a reload returns to it; another device opens the stored phase's first step.
- **The steps bar**: tapping an earlier phase sends `back` and lands on that phase's first step. The Back button lands on its last step, so the user retraces the path.
- **Color marks never move the day.** Done, Done for today, Not today and every tap write colors only.

## Guided entry and direct entry

- **Guided entry** follows the sequence. In detailed thinking, Previous and Next follow the ordered list of selected buckets ([page 04](04-workspaces.md)).
- **Direct entry** opens a view: a bucket's name in Do, the tree, a child on a parent's workspace, or the menu. A view shows no phase buttons, only Return, labelled with its origin: "‹ Return to Do". Return restores that screen and its scroll position.
- **A chain of views** returns one step at a time. For example, Do opens We, We opens Family, Family returns to We, and We returns to Do, at the same scroll ([journey 3](09-journeys.md)).
- **From a link with nothing behind it**, Return goes to the stored phase's current step.
- **Rows in a view follow the stored phase's rules.** The tree opened during Plan edits today's plan; during Feel, rows are read-only.

## What v2.1 fixes

v2 mixed three kinds of control: Return on a leaf, a fixed "Return to Daily planning" on the tree, and Back and Next bucket on a parent. Now every view says where Return goes. Only the guided sequence has Previous and Next, and only dark buttons move the day. A menu detour during detailed thinking keeps the place in the sequence.
