# Navigation: the steps bar, Back and Next

While a day is open, the LifeBuckets user moves through it with two controls: a steps bar at the top that shows where they are, and an action bar fixed to the bottom with Back and Next. This page specifies both, for every screen. The moves themselves, and what they write to the tracker, are the [UI model's events](../ui-model/01-phases-states-and-events.md): `open`, `next`, `back`, `cancel`, `review` and `close`.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026. Not reviewed; nothing is built.

<a href="images/01-navigation.png"><img src="images/01-navigation.png" width="320" alt="MOCKUP. A steps bar on Do: Feel and Plan underlined as visited, Do current, Close grey. Below it six action bars: ready with Back and Next: Close; saving with both greyed and Saving…; a red Not saved message above the buttons; a greyed Close Tuesday, Dec 8 with its reason; offline with both greyed; and New day's single Open today button."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 8 December 2026. Callouts ① to ⑧ match the table.*

## Elements

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | Steps bar, `<nav>` with an ordered list of four buttons | Feel · Plan · Do · Close | Nav "Day steps"; "Go back to Feel"; current: "Do, current step"; later: "Close, not reached yet" | Earlier phases send `back` with `to`. The current and later phases do nothing |
| 2 | Back button | ← Back | "Back to Plan", naming the destination | Sends `back` to the previous phase; on Feel, `cancel` |
| 3 | Next button | Next: Close → | "Next: Close" | Sends `next`. Labels per screen are below |
| 4 | Busy | Saving… | Main region `aria-busy="true"` | Both buttons and the steps bar are disabled until the answer |
| 5 | Write failed | Not saved. Your tracker still shows Do. Try again. | `role="alert"` | Shown above the buttons; the buttons work again |
| 6 | Blocked reason | e.g. Resolve the 2 open luckets to close the day. | Linked by `aria-describedby` | Shown when Next is disabled for a reason |
| 7 | Offline | Offline · read-only. Moving between steps needs a connection. | Same | Every event is disabled ([UI model page 05](../ui-model/05-devices-and-offline.md)) |
| 8 | Single action | Open today → | "Open today" | New day and Closed have no Back |

## Back and Next on each screen

| Screen | Back | Next |
| --- | --- | --- |
| [New day](03-new-day.md) | none | Open today → (`open`) |
| [Older day open](04-new-day-older-day-open.md) | ← Dec 5 (shows that day, writes nothing) | Review and close Dec 5 → (`review`) |
| [Feel](05-feel.md) | ← Back (`cancel`, only while no Day cell is colored) | Next: Check in → (no event) |
| [Check-in](06-check-in.md) | ← Back (to Feel's first screen, no event) | Next: Plan → (`next`) |
| [Plan](07-plan.md) · [Do](08-do.md) | ← Back (`back`) | Next: Do → · Next: Close → (`next`) |
| [Close](09-close.md) | ← Back (`back` to Do) | Close Tuesday, Dec 8 (`close`, once every check passes) |
| [Closed](10-closed.md) | none | Plan Wednesday, Dec 9 now (`open` for tomorrow) |

## Rules

- The steps bar shows only while a day is open. Each step and button is at least 44 px tall; the bar is about 85 px per step at 390 px.
- The action bar is sticky at the bottom, with `env(safe-area-inset-bottom)` padding; content scrolls under it. The [Assistant bar](12-assistant-bar.md), deferred to a later sprint, will sit under it. Back is 96 px or wider, Next fills the rest, both 52 px tall.
- A disabled button uses `aria-disabled="true"`, stays focusable and announces its reason, never colour alone.
- After a move, focus goes to the screen's heading and a polite live region announces the step, for example "Plan".
- A 409 `changed` reads the tracker again and shows the stored phase with this notice: "Your tracker changed elsewhere. This is where your day stands now."
- One tap sends one event. A double tap or retry is refused by the server's revision check, so the page never retries by itself.
