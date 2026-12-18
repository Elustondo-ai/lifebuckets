# The daily cycle's frame

[Source: DailyCycle.tsx](DailyCycle.tsx) chooses the screen and draws the shared frame (GUI pages 01, 02 and 22; UI model pages 06 and 11). The stored day and phase decide the group. The address chooses the step, or a view with Return. Phase events go through `send`, which waits for the tracker and then lands on the event's step.

```mermaid
flowchart LR
    s["Stored day and phase,<br/>opening(view, today)"] --> rAddress:<br/>?step= or ?view=
    r -- "a step of the stored phase" --> st["That step, with its phase buttons"]
    r -- "a view, or another phase's step" --> v["A view: header ‹ name, only Return"]
    r -- "none or unknown" --> f["The phase's first step"]
    st -- "send(event, landing)" --> t["client.moveDay"] -- "tracker answers" --> l["The landing step"]
```

*Figure: Steps and views write nothing. A new phase shows only after the tracker holds it.*

## The address

`/?step=planning&category=b`, `/?step=thinking&item=A21`, `/?step=thinking&list=end`, `/?step=awareness&detail=reds`, `/?view=workspace&item=A1`, `/?view=tree`, `/?view=planning&category=c`. Steps use `replaceState` and views use `pushState`. The Return stack (address, scroll and name for each view) is kept in `history.state`, so a reload keeps it. A step taken inside a view (a category tab, "Show the areas") stays a view and keeps the chain (`stepWithin`); the menu's items of the stored phase leave it. With nothing behind a view, Return goes to the stored phase's current step. A step opened by a link when the day is at another phase is a view (UI model page 06). Once this page has shown a phase, a phase moved elsewhere, seen through a 409 `changed` or a later read, drops its step and opens the stored phase's current step (DC-07, DC-12). A Return origin from the old phase goes there too. No day open shows `new-day`, `closed` or `day-left-open`, plus only a workspace view.

## Sprint 012

The props add `mode`, `registration`, `driveApproval`, `upload`, `closedCopy`, `localClosed`, `connecting`, `storageFull`, `accountName`, `account` (client.ts's Drive and Close account actions), `onAccountClosed` and `driveOutcome`. The avatar opens the [account menu](../account/AccountMenu.md). Under the header sit the [local notice](../account/LocalNotice.md) in local mode, the [approval band](../account/DriveApproval.md) under `grant_ended`, the earlier days' upload band, and the full-store line. [Connect Google Drive](../account/ConnectDrive.md) and [Close account](../account/CloseAccount.md) open over the screen. `folder_needed` from Close day opens the folder step. A local tracker's phase buttons work offline, and `counts` follows the outcome (Not today is planned).

## Exports

| Name | Contract |
| --- | --- |
| `DailyCycle` | Props from home.tsx: `view`, `offline` (saved copy's time), `online`, `notice`, `pending`, `unsaved`, `queued`, `sync`, `reflections`, `trusted`, `assistant`, `initial`, `shareWith`, `onSignOut`, `onLink`, `actions`; tests pass `address`. |
| `useCycle()`, `CycleProvider` | The context: the view, `phase`, `address`, `isView`, `go` (a step), `open` (a view), `back` (Return), `send`, `editable` (marks are buttons here), `canMark`, `offline`, the queue's state and the actions. |
| `ActionBar` | Back slot, forward slot (`dark` for a phase event, otherwise outlined) and, under them, the [command bar](CommandBar.md), which replaced the round microphone in SPRINT-014. A view shows only "‹ Return to {origin}". Disabled buttons keep focus and say why. SPRINT-015: a button's `control` becomes its `data-control`. An outlined forward or back button without one is `frame.next` or `frame.back`. A dark button gets a hook only with its own name, so voice can't press a day move without the yes. Return, in the bar and the header, is `frame.return`. A button's `ask` becomes `data-ask`, the words its yes names (Close day's date). |
| `useVoiceSetter(control, set)` | A control that takes a value (a measure, the note) registers how its input sets it, so the command bar works it as a tap would. The latest setter is kept each render (SPRINT-015). |
| `VoiceControls`, `VoicePending` | The bar's link to the cycle, absent where a test draws one screen. It holds the last line, Undo's `place` and `restore`, the menu, `about` (what a question would send), `screenKey` and `showAnswer`. SPRINT-015 adds `pending` (a day move, or an Undo that would move the day, waiting for a yes on this screen), cleared when the screen changes (C3). It also adds `setValue` and `register` for the setters, `goTo` (the menu's screens), `now()` (phase, busy, screen key, open day and tracker as they are now, for a bar whose screen a step has replaced), and `begin` and `alive`, a command's token, which a change of screen, open day or tracker, or the cycle's end, makes stale (Codex's finding B). The line and a waiting yes are cleared when the open day or the tracker changes, so no old Undo outlives its day (finding C). ☰ carries `data-control="frame.menu"`. Undo's place also keeps which older day is shown (`older`). The drill-down's header "‹ The {n} areas" is `awareness.summary`. The steps bar's earlier groups are `frame.group:{phase}`, the avatar is `frame.account` while its panel is closed, and an older day's "Review and close" is `frame.review-old-day` (catalog page 01). |
| `Heading`, `DayHeading` | The screen's heading, focused after every screen change. |
| `useShown(ids)`, `useWaiting()` | A screen names the Item IDs it shows, for the assistant; whether a cell has a change in the queue. |
| `parseAddress`, `addressQuery`, `FIRST_STEP`, `STEP_PHASE` | The address and the steps of each phase: Awareness, Overview, Do and Close come first. |
| `counts`, `luckets`, `doRows`, `closeRows`, `feelRows`, `hasMarks` | What each screen lists, from the view with the queue laid over it. |

**Landings:** Open today lands on Awareness. Start planning lands on the overview. ‹ Back to Feel lands on Feel. Start Do lands on Do. ‹ Back to Plan lands on detailed thinking's end. The steps bar lands on a group's first step. Review and close lands on Close. Undo opening and Close day land on New day or Closed. **Marks** are buttons in Plan, Do and Close, and offline only on a trusted device (`editable`). The tree edits only in Plan. Where the phase makes them read-only (Opening, no day, the tree outside Plan), `plainMarks` draws them as plain marks, not disabled buttons. A landing shown while a failed event is answered doesn't count as the page's phase, so a 409 `changed` from a step drops that step too. The header, sticky at the top at any scroll, holds ☰, the title or "‹ {view}", the [sync chip](SyncChip.md) and the account, so a view opened from the menu records the scroll Return restores. Headings take focus with `preventScroll`, and Return restores the scroll after layout. The steps bar and line show only on a step.
