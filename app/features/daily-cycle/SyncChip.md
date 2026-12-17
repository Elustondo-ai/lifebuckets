# The sync chip and banners

[Source: SyncChip.tsx](SyncChip.tsx) tells the user where their changes are (GUI pages 24 and 02, S010-AC27). It reads the queue's state from [client.ts](../../data/client.md) and never changes it except through Sync now.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/13-sync-states.png" width="420" alt="MOCKUP. The chip labels Saved, 3 waiting, Syncing 3…, Offline · 3, retry in 42 s and Paused · 3, and the panel with Sync now.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| State, `data-state` | Text | Dot |
| --- | --- | --- |
| `saved` | Saved | green |
| `waiting` | {n} waiting; with a retry due, "{n} · retry in {s} s", counting down | amber |
| `syncing` | Syncing {n}… | amber |
| `offline` | Offline · {n}, or Offline | grey |
| `paused` | Paused · {n} | red |
| refused, not yet seen | {k} not saved, followed by the state's text while changes wait, such as "1 not saved · 2 waiting", until the panel is opened | red |

The chip is `.sync-chip`, a button with a 44 px hit area and names such as "Sync: 3 changes waiting. Show details". A polite live region reads a change at most every 10 s. Its panel lists the waiting changes ("A1 Mind today"), the ones that didn't apply, the pause's reason, a **Sign in again** button after a 401 (`signInAgain`), and Sync now. `SyncBanners` shows the offline banner on a trusted device, today's "cannot reach the server" on any other, and the paused banner with Sync now.

**Voice (SPRINT-015, catalog page 01).** The chip is `frame.sync` while its panel is closed, so a spoken "show sync" never closes it. The panel's Sync now and the paused banner's are `frame.sync-now`, and the panel's Close is `frame.sync-close`. In the bar's Undo, `frame.sync` presses the chip again, `frame.sync-close` presses `frame.sync`, and Sync now has no Undo.

**Sprint 012.** In local mode the chip reads "Saved in this browser" with a grey dot: there is no queue, and a change shows as saved once the browser wrote it (GUI page 27).
