# The menu, views and Return

Besides the guided day, the LifeBuckets user can open any screen directly: from the menu, from a bucket's name, or from a link. A screen opened this way is a view. It shows no phase buttons, only Return, which goes back to exactly where the user was. Opening a screen never moves the day.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)) and [UI model page 11](../ui-model/11-v2.1-phase-events-and-navigation.md)'s `view` and `return`. This is a GUI Specs proposal: not reviewed, and not built. Updated on 14 December 2026 for SPRINT-013, after the dev test's R2 and F2, which Pablo took in with Q3 ("Trust + 3 quick (Rec.)", [07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): rows 2a and 6a, **Proposed** by 08.

<a href="v2/images/11-menu.png"><img src="v2/images/11-menu.png" width="300" alt="MOCKUP. The menu over A to G: ✕, LifeBuckets, Wednesday, Dec 9 · day open · Plan; groups OPENING with Awareness and Feel, PLAN with Whole-life overview, Daily planning A–G and Detailed thinking, DO · CLOSE with Do and Close, EXPLORATION with LifeBuckets tree, and Tasks · Calendar · History marked LATER; a closing note that opening a screen never moves the day."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 9 December 2026. The full assistant page, added below, is missing from the mockup.*

## The menu

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Menu button, in the header | ☰ | "Menu", `aria-expanded` | 44 × 44 px, on every screen |
| 2 | Panel, from the left, 85% wide | ✕ · LifeBuckets · {day} · day open · {phase}, or "No day open" | Dialog "Menu", `aria-modal="true"` | ✕, Esc, or a tap outside closes it, with no `return`; focus goes back to ☰ |
| 2a | Why the items are grey, 13 px, only with no day open (R2) | On New day: "No day is open yet. Tap Open today to start." On Closed: "Today is closed. Plan {tomorrow} from the main screen, or rest." | Plain text, read before the groups | The first tester read the grey menu as broken. The grey items stay (Confirmed by Pablo, 10 December) |
| 3 | Groups, small capitals | OPENING · PLAN · DO · CLOSE · EXPLORATION | Each a list with that heading | Grouped like the steps bar |
| 4 | Items, 48 px tall, with › | Awareness, Feel; Whole-life overview, Daily planning A–G, Detailed thinking; Do, Close; LifeBuckets tree | The label, plus ", current screen" on the current one | The current item is bold, with `aria-current="page"` |
| 5 | Full assistant page | Assistant, full page ↗ | "Assistant, full page, opens a new page" | Only for users who have the assistant. Today's page, which left the header ([page 02](02-shared-layout-and-states.md)) |
| 6 | Later, grey, not a button | Tasks · Calendar · History · LATER | Plain text | Deferred |
| 6a | Account row, 48 px with ›, last in the panel, above the note (F2) | {account} · Account | "Account and sign out, {account}" | Closes the menu and opens the avatar's panel ([page 32](32-account-menu-and-drive-approval.md)), where Sign out, Disconnect Google and Close account keep their lines. {account} is the name Google shows, never the email. **Open for Pablo**, with Q9: this row (Rec.), or a plain "Sign out" row that signs out as page 32 does, with [page 24](24-sync-chip.md)'s check for waiting changes |
| 7 | Note, 13 px grey | Opening a screen here never moves your day. A screen outside today's phase opens as a view, with Return. | Plain text | – |

An item in the stored phase is a `step` to that screen, with its usual buttons. Any other item opens it as a `view`. With no day open, on New day and Closed, the day's items are grey with "No day is open", and the tree is left out (Confirmed by Pablo, 10 December).

## Views and Return

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 8 | Header title | ‹ {view's name}, such as "‹ A3 We" or "‹ LifeBuckets tree" | "Return to {origin}" | The same as element 9 |
| 9 | Return, the action bar's full width beside the microphone | ‹ Return to {origin}, such as "‹ Return to Do" | The same | `return`: the screen it came from, at the same scroll and step. Focus goes back to what opened the view |
| 10 | Origin in the crumb | opened from {origin} · day: {phase} | Plain text | On workspaces ([page 20](20-bucket-workspace.md)) |

- **Rows in a view follow the stored phase's rules.** In Plan, Do and Close, marks change and queue. During Opening, or with no day open, they are read-only. A day screen opened as a view shows its rows, but none of its phase buttons. The tree has its own rule: it edits only in Plan ([page 23](23-tree-view.md)).
- **A chain of views returns one step at a time.** For example: Do opens A3 We, We opens A34 Family, Family returns to We, and We returns to Do at the same scroll ([v2 journey 3](v2/09-journeys.md)).
- **From a link with nothing behind it**, Return goes to the stored phase's current step: "‹ Return to {step}".
- **A view's place is in the URL**, so a reload keeps it. The scroll it returns to is kept on the device.

## States

| State | What changes |
| --- | --- |
| Offline | Views and Return work from the saved copy; marks follow [page 02](02-shared-layout-and-states.md) |
| The origin is gone | If the day moved elsewhere meanwhile, Return goes to the stored phase's current step, with the 409 `changed` notice |
| Changes waiting | They stay in the queue across views; the chip follows the user |
