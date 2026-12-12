# Daily cycle model: several devices, the queue, and offline

A user may move through the day on a phone and a laptop, with an old tab still open somewhere. The tracker holds the only cycle state, and every device sends back what it showed. A transition from a device that is behind is refused, never merged. Color marks and reflections are kept in a queue on the device and sent in batches, and when a cell changed elsewhere the tracker wins. Offline, a trusted device shows its saved copy: events are disabled, while marks and reflections still work and queue. The write itself is on [page 04](04-writing-a-transition.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's choice 3 ([decisions](../gui-specs/v2/06-decisions.md)): queue on the device, on trusted devices, with phase events still online. That replaces "nothing is queued" (DCY-OFFLINE). The queue comes from [page 13](13-v2.1-saving-at-once.md), and its timing from 05's [page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md). Pablo added "Yes, queue offline" the same day, for the subway, where the connection drops and comes back. Sprint 009 built the version before, last at `d237d84`. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): the queue holds outcomes in tap order, a local registration keeps its own store on every device ([page 15](15-local-storage.md)), and the trusted copy and queue are keyed by registration. Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; SPRINT-012 is not built.

```mermaid
sequenceDiagram
    participant P as Phone
    participant S as Server and tracker
    participant L as Laptop
    Note over P: Mind's square yellow to green: shown at once, queued, then the connection drops
    L->>S: batch: Mind's square yellow to blue
    S-->>L: saved, fresh rows
    Note over P: Back online
    P->>S: batch: Mind's square yellow to green
    S-->>P: refused: the cell holds blue, fresh rows
    Note over P: Shows blue, and Mind's row says Not saved
```

*Figure: A queued mark meets a change made elsewhere. The tracker wins, nothing merges, and the phone says which change was not applied.*

## Stale transitions are refused

- Every event carries the open day, phase and revision the device showed. If any differs from the tab after the fresh read, the answer is 409 `changed` and nothing is written. The device reads again and shows the stored phase, with the [GUI specs'](../gui-specs/README.md) `changed` message.
- Comparing all three catches a hand edit of the tab, which leaves the revision alone, and a day closed and reopened elsewhere. A double tap or a retry carries the old revision, so it is refused the same way.
- Phase events are never queued. They wait for the server, and need a connection.
- Devices are not told of changes. A device reads again on load, when it comes back online, after every write or batch, and when the page becomes visible again, unless its last read is only seconds old (05).
- Two writes to one sheet never interleave, because the server's lock is per sheet and Cloud Run runs one instance (05). The close record and the account challenge must not rely on that ([page 18](18-close-recovery.md)).

## Changes queue, and the tracker wins

- **At once.** A tap changes the mark on screen and adds it to the queue, and so does a reflection's text. The screen shows the tracker as last read with the queue laid over it, and a dot on each mark not yet saved.
- **One entry per cell, reflection or outcome**: the Item ID, Status, Day, reflection or outcome, the value the tracker showed (`from`), the value wanted (`to`), the open day for a Day cell or a reflection, and the time. More taps on that cell change only `to`, but only while it is the item's newest entry ([page 20](20-not-today-outcomes.md)); if `to` returns to `from`, the entry goes.
- **Durable.** The queue is saved with the trusted device's tracker copy after every tap, keyed by the `regId` ([page 14](14-registration-states.md)), so a closed tab or a restarted phone loses nothing.
- **Batches**, with 05's defaults: 2 s after the last tap and no later than 5 s after the oldest entry, up to 25 entries, one batch in flight and at least 4 s between starts. Sync now, coming back online, opening the app after its first read, leaving the app, and Close day send at once.
- **Conflicts.** The server writes an entry only if its cell still holds `from`; a cell that already holds `to` counts as saved, so a resend is harmless. Otherwise the entry is refused and leaves the queue: the tracker's color shows, the row says "Not saved", and the chip counts it. A refused reflection's text stays on the phone, marked Not saved, until the user keeps or discards it. A Day entry is refused too once its day has closed elsewhere. Nothing merges, and a refused entry is never retried.
- **Failures.** A network error, 502 or 503 retries the same batch after 5, 10, 20, 40 and 80 s, then pauses. A 429 waits 60 s and pauses after three in a row. A 401 refreshes the sign-in once, then pauses with "Sign in again". A 400 or 422 pauses with the server's message. Paused never retries by itself; Sync now, reopening the app or coming back online resumes it. The queue is never dropped silently, and signing out sends it first or asks.
- **The sync chip.** Pablo requires it at the top of every screen whenever the device holds changes the tracker does not have, with their count, and a dot on each unsaved mark. Its states are Saved, Waiting, Syncing, Offline and Paused ([page 13](13-v2.1-saving-at-once.md)).
- **A device not marked trusted**, by 08's rule: it stores no queue. While online it batches changes in memory, sends at once on leaving the app and at Close day, and warns before closing while changes wait. Offline it makes no marks, keeps nothing, and shows today's "cannot reach the server".

## Offline

- This section is about a linked tracker; a local registration's store is kept on every device ([page 15](15-local-storage.md)). Only a device marked trusted at sign-in keeps the last tracker answer (S006-AC08). Its saved copy includes the cycle, the check-in's answers and the queue. They are personal, so an untrusted device never keeps them.
- Offline, the page makes [page 06](06-what-opens-on-load.md)'s decision from the saved copy, with its read time. Next, Back, open, cancel, review and Close day are disabled, and the check-in is read-only. Taps on squares and circles, and reflections, still work and queue, as Pablo chose ("Yes, queue offline") and S010-AC11 now says; they go once the device is back online. Only the last saved phase shows, as Pablo accepted on 9 December.
- Back online, the device sends the queue at once, or reads if it is empty. The fresh rows decide the page afresh, which may show a later phase set on another device.
- The device's date still applies offline, so a day left open can show as `day-left-open`.
- If a transition was sent just as the connection dropped, it may or may not have landed. The device never assumes either; its next successful read shows the truth.
