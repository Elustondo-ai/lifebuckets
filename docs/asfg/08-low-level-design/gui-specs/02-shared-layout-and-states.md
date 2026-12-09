# Shared layout and states for every daily-cycle screen

Every daily-cycle screen shares the same frame and the same ways of saying "loading", "empty", "offline" or "not saved". This page states them once; each screen page lists only what is specific to it. The aim is that a user reading their phone half-awake always finds the same words in the same places.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, updated on 9 December for Pablo's decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)) and 02's amendment A-DCY1. Not reviewed; nothing is built. The frame reuses today's map screen, [page 02](../02-screen-and-rows.md), and `app/routes/home.tsx`.

<a href="images/02-shared-states.png"><img src="images/02-shared-states.png" width="320" alt="MOCKUP. Five labelled examples: the line Loading your life map…; an Urgent card saying Nothing is red in your tracker; an offline notice above a dimmed Do row with a greyed Done button; a Do row with a red line Not saved. Your tracker shows red. Try again.; and a square with a thin busy ring while a tap is saving."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026. Callouts ① to ⑤ match the states below.*

## The frame

- **Top, unchanged from today:** the owner-only "Assistant ↗" link, the title "LifeBuckets" and the avatar button "Account" (48 px), whose panel keeps "Link a different tracker" and "Sign out and clear this device".
- **Close day leaves the account panel.** It moves to the Close screen; the panel's item and its browser `confirm` go.
- **Below the header:** the [steps bar](01-navigation.md) while a day is open, then the screen's heading: the open day's date, as `displayDay` writes it ("Tuesday, Dec 8").
- **Planned ahead:** when the open day is later than the device's date, a grey chip "Planned ahead" follows the date ([UI model page 06](../ui-model/06-what-opens-on-load.md)).
- **Bottom:** the sticky [action bar](01-navigation.md), then today's footer note: when the tracker was loaded, whether the device remembers data, and "Colors and the open day are saved in your tracker spreadsheet".

## States

| # | State | What the user sees | Accessibility |
| --- | --- | --- | --- |
| 1 | App loading | "Loading your life map…", as today, until the tracker answers; then the stored day and phase pick the screen | `role="status"` |
| 2 | Empty | One grey sentence inside the card; each screen gives its own | Plain text |
| 3 | Offline, read-only | Today's notice "Offline · loaded {date, time} · read-only" under the steps bar; every control that writes is dimmed | `aria-disabled`, title "Offline · read-only" |
| 4 | A write failed | Under the control: "Not saved. Your tracker shows {color}. Try again." | `role="alert"` |
| 5 | A mark saving | The mark keeps its color inside a thin busy ring and takes no tap until the tracker answers | Button `aria-busy="true"` |
| – | Whole app failed | Today's state panel: "Unable to load your map." with Try again, Link a different tracker, Sign out and retry | As today |

Offline shows only the last saved phase and nothing is queued (07's D4). The Assistant's cards and bar are deferred to a later sprint, so every screen uses its "No Assistant" state ([page 12](12-assistant-bar.md)). A device that is not trusted keeps today's "cannot reach the server" message.

## Changing a color: a tap steps forward, the palette is the backup

Pablo decided on 8 December that most colors change in two ways. A tap moves the mark one step along a task's natural progress. Today's palette, which sets any color, stays as the backup for corrections, because it is slow for everyday use.

```mermaid
flowchart LR
    w["white<br/>not planned"] -- tap --> y["yellow<br/>warning"] -- tap --> g["green<br/>under control;<br/>fine if missed"] -- tap --> b["blue<br/>done"]
    r["red<br/>bad consequences<br/>if missed"] -- tap --> y
    p(["palette, the backup"]) -. "the only way to red, for now" .-> r
```

*Figure: The tap progression and its meanings for an Action square. Red, yellow and green are planned and not done; only blue is done. One tap plans a lucket as yellow and a second makes it green, for something worth doing but not critical. Blue is the final state: a tap on it changes nothing. Red should be rare, so for now it is set only from the palette; Pablo will look for an easier way later. The palette can always set any color.*

- A tap only asks for the next color, through today's color route and its check that the cell still holds the color shown. The mark keeps its color, with a thin busy ring, until the server writes and the page reads the new color back; it takes no second tap until then ([UI model page 10](../ui-model/10-component-architecture.md)).
- **Status circles share only the tap order** (02's A-DCY1, [GQ-14](11-open-questions.md)). A circle keeps its condition meaning: "planned" and "done" apply to Action squares only, and a blue circle never means done.
- The button's accessible name says the color now and the next one, for example "Action for Mind: yellow. Tap for green."; on a blue square, "Action for Mind: blue, done."; on a circle, only the colors, such as "Status for Mind: green. Tap for blue."
- **Blue and unknown values send nothing.** A tap on blue changes nothing. An unknown, striped value cannot be changed in the app, as S006-AC04 says: a tap sends nothing, the palette does not open, and its title says "Change this value in the tracker."
- The palette opens with a long press (500 ms); on a keyboard, Shift+Enter; screen readers reach a visually hidden "More colors" button after each mark, named like "More colors, action for Mind" (Pablo, 8 December, [GQ-12](11-open-questions.md)).

## Tap targets and labels

- Every control is at least 44 × 44 px. Today's circle and square buttons are 31 × 33 px (a 23 px mark plus 4 px each side), and the bucket name toggle is one text line tall. Every map screen gives both a 44 px hit area and keeps the mark's size; [page 13](13-map-row-layout.md) gives the row layout (Pablo, 8 December).
- Colors are never the only signal: every mark keeps today's accessible wording, such as "Action: yellow".
- Body text is at least 16 px; the focus ring is today's 3 px outline.
