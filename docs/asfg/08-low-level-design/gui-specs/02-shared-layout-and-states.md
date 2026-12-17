# Shared layout and states for every daily-cycle screen

Every daily-cycle screen shares the same frame and says "loading", "offline", "waiting" or "not saved" in the same way. This page states them once; each screen page lists only what is its own. The aim is that a user reading their phone half-awake always finds the same words in the same places.

**Status.** Updated on 11 December 2026 for SPRINT-012, on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): Not today is a white square with a stored outcome (D5), and the local notice joins the frame (D4). Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built.

<a href="v2/images/13b-offline-edits.png"><img src="v2/images/13b-offline-edits.png" width="300" alt="MOCKUP. A to G while offline: the header with the menu, the chip Offline · 3 and the avatar; the steps bar and steps line; a banner saying the changes are kept on the phone; rows whose changed squares carry a small dark dot; the action bar with ‹ Overview, Next: B · Things and the round microphone."></a>

*Figure: MOCKUP, not the live app. The shared frame while offline, rendered in Chrome on 9 December 2026. The banner's final wording is in the states table. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## The frame

- **Header**, left to right: ☰ "Menu" (44 px, [page 22](22-menu-views-and-return.md)); the title "LifeBuckets", or in a view "‹ {view's name}", which works like Return; the sync chip ([page 24](24-sync-chip.md)); and the avatar "Account" (48 px). Its panel is [page 32](32-account-menu-and-drive-approval.md)'s account menu: Connect Google Drive, Reconnect Google or Disconnect Google, Sign out, and Close account…. The code also shows "Link a different tracker" there (`AccountMenu.tsx`), which page 32 doesn't list. With changes waiting, signing out sends them first or asks before discarding them.
- **The owner-only "Assistant ↗" link leaves the header.** The round microphone replaced it, and since SPRINT-014 the command bar ([page 01](01-navigation.md), row 5); the full assistant page moves into the menu.
- **Below the header**, while a day is open: the [steps bar and steps line](01-navigation.md), then the screen's heading. "Planned ahead", a grey chip, follows the date when the open day is later than the device's.
- **Bottom:** the sticky [action bar](01-navigation.md), then today's footer note on when the tracker was loaded.
- **The color key** opens the overview, A to G and the tree: "□ Today: not planned · warning · under control · done · bad if missed · not today  ● Status: how the area is", each word beside its color. It is one line that wraps at 375 px, 13 px text, and screen readers read it as a list.
- **Names drop a repeated code, on screen only.** When a name starts with its row's own Item ID and a hyphen, the screen shows the rest: "A1-Mind" shows as "Mind" beside the code A1. The tracker is never changed ([page 32](../32-v2-answers-for-gui-react.md), answer 7).

## States

| # | State | What the user sees | Accessibility |
| --- | --- | --- | --- |
| 1 | App loading | "Loading your life map…", as today, until the tracker answers | `role="status"` |
| 2 | Empty | One grey sentence inside the card; each screen gives its own | Plain text |
| 3 | A mark waiting | The new color at once, with a 10 px near-black dot, ringed white, at the mark's top right, until its batch is saved | The name adds ", not yet saved" |
| 4 | A mark refused | The mark goes back to the tracker's color. Under the row: "Not saved. Your tracker shows {color}." It is never retried | `role="alert"` |
| 5 | Offline, trusted device | Banner: "You're offline. Your changes are kept on this device and go to your tracker when you're back. A dot marks each one." Marks, reflections, steps and views work; dark buttons are disabled (Pablo, 10 December) | `role="status"` |
| 6 | Offline, untrusted device | Today's "cannot reach the server" message: it keeps no copy to show | As today |
| 7 | Sync paused | Banner: "Sync is paused. Your changes are kept on this device." with Sync now | `role="alert"` |
| – | Whole app failed | Today's panel: "Unable to load your map." with Try again, Link a different tracker, and Sign out and retry | As today |

The queue holds marks and reflections; it, its batches and the chip are on [page 24](24-sync-chip.md). An untrusted device queues in memory while online, warns before the tab closes while changes wait, and makes no changes offline.

## Changing a color: a tap steps forward, the palette is the backup

The 8 December rule is unchanged, and Pablo confirmed it for A to G (choice 1); the full table is [v2 page 07](v2/07-definitions.md). A square's tap goes white → yellow → green → blue, and red → yellow. Blue is final. Red comes only from the palette, which can set any color, white included.

- **A tap changes the mark at once** and adds it to the queue, with no busy ring. More taps on the same cell change only the color wanted ([UI model page 13](../ui-model/13-v2.1-saving-at-once.md)).
- **Status circles share only the tap order** (02's A-DCY1). A circle is never planned or done. A blue circle is the best condition, the end of its order (choice 6).
- **Accessible names** give the color now and the next one: "Action for Mind: yellow, warning. Tap for green."; on blue, "Action for Mind: blue, done."; on a circle, "Status for Mind: green. Tap for blue.", and on a blue one "Status for Mind: blue, best condition."
- **Blue and unknown values send nothing.** An unknown, striped value can't be changed in the app (S006-AC04); its title says "Change this value in the tracker."
- **The palette opens** with a long press (500 ms), Shift+Enter, or the visually hidden "More colors, action for Mind" button after each mark ([GQ-12](11-open-questions.md)).

## For today: one choice, read from the square

Done for today, Still to do today and Not today form one group, `role="radiogroup"`, on Close's rows, the workspace and detailed thinking. **Exactly one shows as selected**, read from the stored square and outcome (R6, **Confirmed by Pablo**):

| Stored square | Selected | What a tap on another choice writes |
| --- | --- | --- |
| Blue | Done for today | Still to do: yellow, or the color before Done while that change still waits in the queue (Proposed). Not today: white with the outcome |
| White with the "not today" outcome | Not today | Still to do: the color kept in the outcome if it was red or yellow, otherwise yellow (D5, 05). Done: blue |
| Red, yellow or green | Still to do today | Done: blue. Not today: white, with the outcome and the earlier color (D5) |
| White, no outcome | None | Done: blue. Not today and Still to do are hidden: nothing is planned |

- **A white Not today square** keeps a small 11 px grey "Not today" label beside or under it on every screen, so it never reads as unplanned; on the overview's small pairs, a grey dash inside the square stands for it (Proposed). The item leaves Do (D5).
- **While a choice saves**, the newest one shows; an earlier answer never overwrites it. A refusal reads "Not saved. Your tracker shows {choice}." and the group shows what the tracker holds.
- **Counting:** an item counts once, from the square and its outcome, never from a color's guess. A blue Status circle with a white square counts nowhere.

## Tap targets and labels

Every control is at least 44 × 44 px, and map rows follow [page 13](13-map-row-layout.md). Color is never the only signal. Body text is at least 16 px, and the focus ring is today's 3 px outline.
