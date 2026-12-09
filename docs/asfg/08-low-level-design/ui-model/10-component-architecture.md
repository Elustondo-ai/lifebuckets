# Daily cycle model: components, as MVC

Pablo set the rule on 8 December: every functional change follows MVC. The view sends an event, the model changes, and the change propagates to the screens. This page names the component that plays each part, for the cycle's phases and for color marks alike. Today's code already works this way for colors, so the cycle adds one action and one field rather than a new structure.

**Status.** Pablo's rule of 8 December 2026; the rest is ASFG-08's UI Model proposal, updated on 9 December. Not reviewed; nothing is built.

```mermaid
flowchart LR
    subgraph b["Browser"]
        v["View<br/>the screens"]
        c["Controller<br/>actions in client.ts"]
        s["Store<br/>a copy of the model"]
    end
    subgraph sv["Server"]
        m["Model rules<br/>tracker.py"]
    end
    t[("Model data<br/>the tracker")]
    v -- "1 event" --> c
    c -- "2 POST: the event and<br/>what the screen showed" --> m
    m -- "3 guard, one write" --> t
    c -- "4 GET: read again" --> m
    c -- "5 emit" --> s
    s -- "6 re-render" --> v
```

*Figure: One event's round trip. The screens change only at step 6, after the tracker has changed and been read again.*

## The parts

| Part | Component | Does | Never |
| --- | --- | --- | --- |
| View | The screens, as the [GUI specs](../gui-specs/README.md) define them, and later the Assistant bar | Draws the store, through `useSyncExternalStore` as `app/routes/home.tsx` does today; turns taps into events | Changes a phase, revision or color itself, or calls the server |
| Controller | The actions in `app/data/client.ts`: `setColor` today, plus one action for cycle events ([page 07](07-api-proposal.md)) | Checks the page is ready and online, adds the shown day, phase and revision, posts, then reads again | Keeps state of its own, or retries |
| Model | The LifeBuckets tab and the Day cells, changed only through the server's rules ([pages 02 to 04](02-transitions-and-back.md)) | Checks the guard, writes once, answers 409 when the device is behind | Accepts a change it cannot check |
| Store | `State` in `client.ts`, filled only from `GET /api/tracker`, or offline from the trusted saved copy | Holds `view.cycle` and the map for the screens | Is written by a screen |

## Rules

1. **Events only.** A tap that changes the cycle or a color becomes an event to the controller. Screens never edit the store.
2. **No change before the model.** A new phase or color shows only after the read that follows its write, as colors do today. How the wait looks is the GUI specs' choice.
3. **One way back.** Success, 409 and every error all end in a read and an `emit`, so the screens always show what is stored.
4. **Other devices read.** They learn of a change on load, when back online, after their own write and, as proposed on [page 05](05-devices-and-offline.md), when the page is shown again. Nothing pushes.
5. **Offline.** The store holds the saved copy and the controller refuses every event, so nothing changes and nothing is queued.
6. **Presentation stays in the view.** Which Feel screen shows, check-in choices not yet sent with Next, and scrolling are not model data. Nor is which luckets a phase shows: the view works it out from the store. Anything that must survive a reload or reach another device is model data and follows these rules, as the check-in's answers now do: Feel's Next sends them, and LifeBuckets rows 8 to 10 keep them ([page 03](03-tracker-layout.md)).
7. **The Assistant bar is a view.** Pablo deferred it to a later sprint on 9 December. When it returns and may act, it sends the same events through the same controller.

## For 09

`view.cycle` is set only by `read` in `client.ts`, and no screen code writes it. `closeDay` and the automatic open in `read` give way to the one cycle action. [Page 08](08-test-scenarios.md)'s scenarios already run through this path.
