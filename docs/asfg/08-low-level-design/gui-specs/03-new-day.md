# New day: before opening, a quiet start

New day is what the LifeBuckets user sees when no day is open, usually first thing in the morning. v2.1 calls the screen "Before opening". It is deliberately clean: today's date, the state "new", and one button that opens the day. It shows no map, no backlog and no urgency (PME's slide 4). It is the UI model's `new-day` view.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Updated on 11 December 2026 for SPRINT-012: the silent switchover close makes a copy, not History rows. Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built.

<a href="v2/images/01-before-opening.png"><img src="v2/images/01-before-opening.png" width="300" alt="MOCKUP. The header with the menu, LifeBuckets, the chip Saved and the avatar; Wednesday, Dec 9; the chip New day · not open yet; a Before 10 a.m. card with 8:30 Dentist; and the action bar with Open today and the round microphone."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 9 December 2026. The Before 10 a.m. card shows how commitments would look; it stays hidden until they have a source. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Header | ☰ · LifeBuckets · sync chip · avatar | "Menu", the chip's state, "Account" | As on [page 02](02-shared-layout-and-states.md). No steps bar, because no day is open |
| 2 | Date, `<h2>` with `<time>` | Wednesday, Dec 9 | The same | The device's today, 36 px |
| 3 | State chip | New day · not open yet | The same | Grey pill |
| 4 | Commitments card | Before 10 a.m. · one line per commitment, such as "8:30 Dentist" | Section "Before 10 a.m." | **Hidden** until commitments have a source ([GQ-10](11-open-questions.md)), and hidden when there are none |
| 5 | Forward, dark | Open today | "Open today, Wednesday, Dec 9" | The only way a day opens (S010-AC01). Sends `open` with the device's date, then shows [Awareness](17-awareness.md) once the tracker answers. No back button |
| 6 | Command bar | "Tell LifeBuckets…" | As on [page 01](01-navigation.md), row 5 | As on [page 01](01-navigation.md), row 5: a command with Undo, or an answer ([page 12](12-assistant-bar.md)). Nothing is kept |

The menu works here, but leaves out the tree and the day's screens, since no day is open ([page 22](22-menu-views-and-return.md)).

## States

| State | What changes |
| --- | --- |
| Offline | Today's offline notice; Open today is disabled with "Opening a day needs a connection." |
| Opening | Open today reads "Opening…" and is disabled until the tracker answers |
| Open failed | 502 `close_incomplete` or `google_unavailable`, nothing changed: "Today did not open. Try again." above the button. 502 `unconfirmed` shows today's message and reads the tracker again; a 400 `invalid_date` shows today's message |
| Already closed | 409 `already_closed`, from a stale page after another device closed today: "That day is already closed." The page reads the tracker again and shows [Closed](10-closed.md) |

At the switchover, a day still open under the old one-row layout shows nothing special. The first Open today closes it silently, with no Close checks: it saves a copy of the tracker in the History folder, clears the Day cells, and opens the new day. A linked user without a folder meets the folder step first, 409 `folder_needed` ([page 29](29-close-copy-and-recovery.md); updated 11 December 2026 for SPRINT-012).
A user who taps Undo opening on Awareness before coloring any Day cell or keeping a reflection comes back here, and the day is not open ([UI model T6](../ui-model/02-transitions-and-back.md)).
Variants: an older day still open is [page 04](04-new-day-older-day-open.md), and the evening after Close day is [Closed](10-closed.md).
