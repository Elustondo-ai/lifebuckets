# Navigation: the steps bar, the action bar and Return

While a day is open, the LifeBuckets user can always see where they are and what moves the day. A steps bar at the top names the four groups, and a line under it lists the current group's steps. A sticky action bar at the bottom holds a back button and a forward button, with the assistant's command bar under them. Only dark buttons move the day. What each one sends is named on [UI model page 11](../ui-model/11-v2.1-phase-events-and-navigation.md): six phase events, plus `step`, `view` and `return`.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built.

<a href="v2/images/17-navigation.png"><img src="v2/images/17-navigation.png" width="640" alt="MOCKUP. Top: eight boxes for the guided day, each with its buttons, dark for phase events and outlined for steps. Bottom left: direct entry, a view and Return. Bottom right: the six phase events and their buttons."></a>

*Figure: MOCKUP, not the live app. v2.1's navigation sheet, rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | Steps bar, a `<nav>` with four buttons, each at least 44 px tall | Opening · Plan · Do · Close | Nav "Day steps"; "Go back to Opening"; "Plan, current group"; "Do, not reached yet" | An earlier group sends `back` with `to` and lands on that group's first step. The current and later groups do nothing. Opening's stored phase is `feel` |
| 2 | Steps line, 13 px grey | The group's steps, such as "Overview ✓ · A–G planning · Detailed thinking" | Each step is a button: "Overview, done"; "A–G planning, current step" | An earlier step sends `step`; later steps aren't tappable. ✓ marks a step already passed. From Detailed thinking, "A–G planning ✓" reopens category G, where A to G ended, as the code does (`DailyCycle.tsx`). Do and Close have one step, so they show no line |
| 3 | Back slot, outlined, 96 px or wider | Per screen, below | Names where it goes | A phase event or a `step`, per the table |
| 4 | Forward slot, the rest of the row, 52 px tall | Per screen, below | The label, plus the day for `open`, `review` and `close` | **Dark** (filled near-black) for a phase event. **Outlined**, 2 px near-black, for a step |
| 5 | Command bar, full width under the two slots; since SPRINT-014 it replaces the round microphone ([07 page 55](../../07-planning/55-sprint-014-voice-commands.md)) | "Tell LifeBuckets…", with Send ↑ and a microphone | "Tell LifeBuckets what to do"; "Send"; "Speak to LifeBuckets" | Runs a command with Undo, or answers a question ([page 12](12-assistant-bar.md)). Only for users who have the assistant, online and not in local mode |
| 6 | Busy, during a phase event | Saving… | The main region has `aria-busy="true"` | Both slots and the steps bar are disabled until the tracker answers. Marks never wait ([page 24](24-sync-chip.md)) |
| 7 | Event failed | Not saved. Your tracker still shows {phase}. Try again. | `role="alert"` | Shown above the buttons, which work again |
| 8 | Offline | Moving the day needs a connection. | Linked to the dark button by `aria-describedby` | Only dark buttons are disabled. Steps, views and Return still work, because they write nothing |

## Back and forward on each screen

| Screen, step name | Back slot | Forward slot |
| --- | --- | --- |
| [Before opening](03-new-day.md), `new-day` | none | **Open today** (`open`, the device's date) |
| [An older day open](04-new-day-older-day-open.md) | ‹ Dec 5 (`step` to its stored phase's first step, no write) | **Review and close Dec 5** (`review`) |
| [Awareness](17-awareness.md), `awareness` | Undo opening (`cancel`, only while no Day cell is colored) | Continue: Feel (`step` to `check-in`) |
| [Feel](06-check-in.md), `check-in` | ‹ Awareness (`step`) | **Start planning** (`next`, with the check-in) |
| [Overview](18-overview.md), `overview` | **‹ Back to Feel** (`back`, lands on `check-in`) | Continue: A–G (`step` to `planning`, category `a`) |
| [A to G](19-planning-a-to-g.md), `planning` | ‹ Overview at A; ‹ A · Life at B, and so on | Next: B · Things … then Continue: Detailed thinking after G |
| [Detailed thinking](21-detailed-thinking.md), `thinking` | ‹ A–G planning, then ‹ Previous | Start: A0 Awareness, Next: A21 Fasting …, then **Start Do** (`next`) |
| [Do](08-do.md), `do` | **‹ Back to Plan** (`back`, lands on `thinking`) | **Go to Close** (`next`) |
| [Close](09-close.md), `close` | **‹ Back to Do** (`back`) | **Close day** (`close`, once every check passes) |
| [Closed](10-closed.md) | none | **Plan Wednesday, Dec 9 now** (`open` for tomorrow) |
| Any view ([page 22](22-menu-views-and-return.md)) | ‹ Return to {origin}, the slot's full width (`return`) | none |

Bold labels are dark buttons. The phone mockups draw every forward button filled; where they differ, this page wins.

## Rules

- The action bar is sticky, about 72 px plus `env(safe-area-inset-bottom)`, and content scrolls under it. It is the only bar at the bottom ([page 32](../32-v2-answers-for-gui-react.md), answer 8).
- A disabled button uses `aria-disabled="true"`, stays focusable and announces its reason, never by color alone.
- After a move, focus goes to the screen's heading and a polite live region names the step, for example "A–G planning, B · Things".
- A step is kept in the URL, so a reload returns to it; another device opens the stored phase's first step.
- A 409 `changed` reads the tracker again and shows the stored phase, with "Your tracker changed elsewhere. This is where your day stands now."
- One tap sends one event. The server's revision check refuses a double tap, so the page never retries a phase event by itself.
