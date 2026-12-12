# Daily cycle model: components, as MVC

Pablo set the rule on 8 December: every functional change follows MVC. The view sends an event, the model changes, and the change propagates to the screens. This page names the component that plays each part, for the cycle's phases and for color marks. In v2.1 the two take different paths back: a phase event waits for the tracker, while a mark shows at once from a queue on the device and the tracker settles it.

**Status.** Pablo's rule of 8 December 2026; the rest is ASFG-08's UI Model proposal, updated on 9 December. Updated on 10 December for v2.1, on Pablo's choice 3 ([decisions](../gui-specs/v2/06-decisions.md)): marks queue on trusted devices, so DCY-REQUEST-ONLY no longer holds for them; phase events stay online. Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): in local mode the browser's local store is both the store and the model data ([page 15](15-local-storage.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
flowchart LR
    subgraph b["Browser"]
        v["View<br/>the screens"]
        c["Controller<br/>actions in client.ts"]
        s["Store: the tracker<br/>as read, and the queue"]
    end
    subgraph sv["Server"]
        m["Model rules<br/>tracker.py"]
    end
    t[("Model data<br/>the tracker")]
    v -- "event or mark" --> c
    c -- "mark: queue it, emit at once" --> s
    c -- "phase event, or a batch of marks,<br/>with what the screen showed" --> m
    m -- "guard, one write" --> t
    m -- "answer with fresh rows" --> c
    c -- "emit" --> s
    s -- "re-render" --> v
```

*Figure: Both paths. A phase event changes the screen only after the tracker's answer. A mark changes it at once, and the batch's answer settles it.*

## The parts

| Part | Component | Does | Never |
| --- | --- | --- | --- |
| View | The screens, as the [GUI specs](../gui-specs/README.md) define them, and the assistant's sheet | Draws the store, through `useSyncExternalStore` as `app/routes/home.tsx` does today; turns taps into events and marks; keeps the step in the URL | Changes a phase, revision or color itself, or calls the server |
| Controller | The actions in `app/data/client.ts`: one for cycle events, one that queues a change, a mark or a reflection, and the sync loop that sends batches with 05's timing ([page 05](05-devices-and-offline.md)) | Adds what the screen showed, posts, and passes each answer to the store; retries a batch as page 05 says | Retries a phase event, or merges a refused mark |
| Model | The LifeBuckets tab and the Daily cells, changed only through the server's rules ([pages 02 to 04](02-transitions-and-back.md)) | Checks each guard, writes once, refuses what it cannot check | Accepts a change it cannot check |
| Store | `State` in `client.ts`: the tracker as last read, from `GET /api/tracker` or a batch's answer, and the queue; offline, the trusted saved copy; in local mode, the local store | Holds `view.cycle`, the map, and the queue laid over it | Is written by a screen |

## Rules

1. **Events and marks only.** A tap that changes the cycle or a color goes to the controller. Screens never edit the store.
2. **Phase events wait for the model.** A new phase shows only after the tracker's answer. **Marks show at once:** the controller queues them and emits, and the next batch's answer settles them, as saved or "Not saved".
3. **One way back.** Every event, batch and error ends in fresh rows and an `emit`, so the screens always show what is stored, with only the queue laid over it.
4. **Other devices read.** They learn of a change on load, when back online, after their own write and when the page is shown again. Nothing pushes.
5. **Offline.** The controller refuses every event. Queued changes wait, and the sync loop sends them once the device is back online. On a trusted device marks and reflections may still be made, and queue (Pablo, "Yes, queue offline"); an untrusted device makes none.
6. **Presentation stays in the view.** The step, views, Return and scrolling live in the URL and the view, and so do check-in answers not yet sent with Next and which luckets a step shows. Anything that must survive a reload or reach another device is model data and follows these rules: the check-in's answers, sent with Feel's Next, and marks and reflections, through the queue ([page 03](03-tracker-layout.md)).
7. **The assistant is a view.** Its help reads the whole screen, the tracker rows and on Feel the check-in, and keeps nothing (Pablo, 10 December, choice 7), and sends no phase event and no change. When it may act, later, it sends the same events and changes through the same controller. In local mode it makes no call (D8).
8. **Local mode.** The same events, guards and steps run in the browser against the local store ([page 15](15-local-storage.md)). A change shows as saved only after the store has written it, so there is no queue, and a full store refuses it.

## For 09

`view.cycle` and the rows are set only by `read` and by a batch's answer, and no screen code writes them. Today's `setColor`, which posts and then reads, gives way to the queueing action and the sync loop, so one batch costs one request. The queue is saved with the tracker copy in `app/data/tracker-cache.ts` on a trusted device. [Page 08](08-test-scenarios.md)'s scenarios run through these paths.
