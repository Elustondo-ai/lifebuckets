# Daily cycle model: several devices, and offline

A user may move through the day on a phone and a laptop, with an old tab still open somewhere. The tracker holds the only cycle state, and every device sends back what it showed. A transition from a device that is behind is refused, never merged. Offline, a trusted device shows its saved copy read-only and changes nothing. The write itself is on [page 04](04-writing-a-transition.md).

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Not reviewed; nothing is built.

```mermaid
sequenceDiagram
    participant P as Phone
    participant S as Server and tracker
    participant L as Laptop
    P->>S: GET: Dec 8, plan, revision 4
    L->>S: GET: Dec 8, plan, revision 4
    L->>S: next, shown Dec 8, plan, 4
    S-->>L: 200: do, revision 5
    P->>S: next, shown Dec 8, plan, 4
    S-->>P: 409 changed, nothing written
    P->>S: GET: Dec 8, do, revision 5
    Note over P: Shows Do, with today's changed message
```

*Figure: Two devices on the same day. The laptop's Next lands; the phone's later Next is refused because the revision moved, and the phone then shows Do.*

## Stale transitions are refused

- Every event carries the open day, phase and revision the device showed. If any differs from the tab after the fresh read, the answer is 409 `changed` and nothing is written. The device reads again and shows the stored phase, with today's `changed` message; its wording for phases is the [GUI specs'](../gui-specs/README.md).
- Comparing all three catches a hand edit of the tab, which leaves the revision alone, and a day closed and reopened elsewhere, which may bring back the same day and phase.
- A double tap or a retry carries the old revision, so it is refused the same way.
- Color marks keep today's check of the cell and the open day, not the phase. A mark from a device one phase behind still lands. A mark after another device closed the day is refused, as S006-AC06 requires today.
- Devices are not told of changes. A device reads again on load, when it comes back online, after every write, and, proposed here, when the page becomes visible again, so a phone left on Plan shows Do once it is unlocked. 05 asks to skip that read when the last one is only seconds old, to spare the shared read quota.
- Two writes to one sheet never interleave, because the server's lock is per sheet and Cloud Run runs one instance (05).

## Offline

- Only a device marked trusted at sign-in keeps the last tracker answer (S006-AC08). Its saved copy now includes the cycle: open day, phase, revision, times and the check-in's answers. The answers are personal, so an untrusted device never keeps them.
- Offline, the page makes [page 06](06-what-opens-on-load.md)'s decision from the saved copy and shows it read-only with its read time. Every event needs a connection, like a color change, so Next, Back, open, cancel, review and Close day are all disabled, and the check-in is read-only. Only the last saved phase shows, as Pablo accepted on 9 December.
- Nothing is queued. When the device is online again, it reads the tracker and decides the page afresh, which may show a later phase set on another device.
- The device's date still applies offline, so a day left open can show as `day-left-open`, read-only.
- If a transition was sent just as the connection dropped, it may or may not have landed. The device never assumes either; its next successful read shows the truth.
- A device not marked trusted keeps nothing. Offline it shows today's "cannot reach the server" message.
