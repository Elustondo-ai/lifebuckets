# Daily cycle frame

[Source: DailyCycle.tsx](DailyCycle.tsx) chooses which daily-cycle screen to show and draws the shared frame around it: the header and account panel, the steps bar, notices, and the sticky action bar the screens fill in. Specifications: GUI pages 01 and 02, and the UI model's pages 06 and 10.

```mermaid
flowchart TB
    v["view, from client.ts"] --> o["opening(view, today)"]
    o -- "new-day" --> nd["NewDay"]
    o -- "day-closed" --> cl["Closed"]
    o -- "day-left-open" --> od["OlderDayOpen,<br/>or its stored phase after Go back"]
    o -- "resume, planned-ahead" --> ph{"stored phase"}
    ph --> fe["Feel, then CheckInScreen"] & pl["Plan"] & dl["DoList"] & cs["CloseScreen"]
    fe & pl & dl & cs & nd & od & cl -- "send(move)" --> c["actions.moveDay → tracker → read"]
```

*Figure: The stored day and phase pick the screen. A screen changes only when the read after a move brings a new phase.*

## Exports

| Name | Responsibility |
| --- | --- |
| `DailyCycle({view, offline?, notice?, pending?, unsaved?, today?, shareWith?, initial?, onSignOut, onLink, actions})` | Picks the screen. Holds what is only presentation: which Feel screen shows, the check-in draft, Go back on an older day, the busy flag and a failed move's line. `today` defaults to `localDay()`. |
| `CycleActions` | What the screens may call: `moveDay`, `setColor`, `stepColor`, `refresh` and `reload`. In the app this is `client.ts` itself. |
| `useCycle()`, `CycleProvider` | The context every screen reads: the view, today, offline, busy, pending and unsaved writes, `send` and the draft. `CycleProvider` is exported only for tests. |
| `send(move, wording?)` | On the context. Refuses while busy or offline, waits for `moveDay`, and on failure shows the screen's own wording or "Not saved. Your tracker still shows {phase}. Try again." A move the server could not confirm (`unconfirmed`, or no connection) shows the server's own message instead, since it may have landed. A 409 `changed` adds nothing: the controller's notice already says so. |
| `Heading`, `DayHeading`, `ActionBar`, `BarButton` | The heading takes focus after each move, and adds "Planned ahead" for a later day. The action bar shows the failed move's line, then the reason a button is disabled, then Back and Next. Disabled buttons keep focus and use `aria-disabled`. |
| `luckets`, `counts`, `feelRows`, `doRows`, `closeRows`, `hasMarks`, `planned` | What each phase lists, from the view, in map order (S009-AC18). |
| `shortDay`, `weekday`, `closedTime`, `PHASE_NAMES` | Labels: "Dec 5", "Wednesday", and "22:41" in the device's time. |

## Behavior worth knowing

- **Steps bar** while a day is open: earlier steps send `back`, the current one carries `aria-current="step"`, and later ones are not reached yet. Back to Feel shows Feel's first screen; Plan's Back shows the check-in.
- **After a move**, the new screen's heading takes focus and a polite live region names it.
- **Offline**, the saved copy shows read-only and every event is disabled with its reason. Nothing is queued.
- **Close day** is no longer in the account panel, which keeps only Link a different tracker and Sign out.
- The screen files import the shared pieces from this file, and this file imports the screens. They use each other only while rendering, so the import cycle is safe.

Collaborators: [client.md](../../data/client.md), [model.md](../../data/model.md), [LifeMap.md](../life-map/LifeMap.md). Tests: [cycle.test.md](cycle.test.md).
