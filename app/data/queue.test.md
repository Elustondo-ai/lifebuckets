# Changes queue tests

[Source: queue.test.ts](queue.test.ts) runs in Vitest's Node environment with fake timers and a fake tracker. The fake answers each change as UI model page 07 says: saved when the cell holds `from` (one write) or already holds `to` (no write), and refused otherwise.

```mermaid
flowchart LR
    t["tap(itemId, color)"] --> s["createSync, fake clock"] --> f["fake tracker:<br/>saved or refused"]
    f --> e["expect: send times,<br/>batches, status, writes"]
```

*Figure: Taps go through the real loop; only the clock and the server are fakes.*

| Case | What it shows | Criterion |
| --- | --- | --- |
| Entries | One entry per cell; back to `from` removes it unless it is in flight; another day is its own entry; each field and color checked. | AC27 |
| Tap order | Done, Not today, Done: three entries; Not today then Still to do: none; another item between still merges. | S012, page 20 |
| Batch and settle | A batch ends before a repeated cell; each result settles its own entry. | S012, page 20 |
| Outcome check | Null or "not today", the square shown, the open day. | S012, page 20 |
| Batch size | 30 marks give 25; long reflections end a batch under 16,000 bytes. | AC27 |
| Timing | Due 2 s after the last tap, within 5 s of the oldest, 4 s after the last start. | AC27 |
| Retry delays | 5, 10, 20, 40 and 80 s within 20%, then none. | AC28 |
| Settle | Saved, re-based, refused with the latest text, unanswered. | AC28 |
| Overlay | Queued colors, text and outcomes over the tracker, which stays as read. | AC27, page 20 |
| Saved queue | Round trip; any bad entry or duplicate cell gives null. | AC27, AC11 |
| One tap | Shown at once as waiting, sent at 2 s, then saved. | AC27 |
| Continuous taps | Five taps a second apart go together at 5 s. | AC27 |
| 20 taps in 50 s | Batches at least 4 s apart, at most 15 a minute, one entry per cell, every mark saved. | AC27 |
| 30 changes | 25, then 5, 4 s later. | AC27 |
| Network errors | Sends at 2, 7, 17, 37, 77 and 157 s, then Paused until Sync now. | AC28 |
| 429 | Sync now waits; sends at 2, 62 and 122 s, then Paused. Sync now after the third still waits until 182 s. | AC28 |
| Phase events, pauses | `kick` sends soon but never lifts a pause; a paused `drain` sends nothing. | AC28 |
| 401 | Resent once with a fresh token, then Paused with sign-in; a good second answer saves. | AC28 |
| 400 and 422 | Paused with the server's message, one send. | AC28 |
| Offline | Three taps wait as Offline · 3 and go at once when back online. | AC27, AC11 |
| Leaving | Sent at once with `keepalive`. | AC27 |
| Refused | Not saved, out of the queue, never retried. | AC28 |
| Timeout that landed | The resend is saved with no second write. | AC28 |
| Taps in flight | A saved change re-bases a later tap; an undo still goes. | AC27 |
| Drain | Two batches then saved; a 503, no connection or the time limit ends it. | AC29 |
| Saved queue on start | Saved after every change; restored, and sent only on Sync now. | AC27 |
| Stop | No timer and no late answer applied. | — |

Run with `npm run test:unit`. The browser journeys with a network cut are T9's `e2e/daily-cycle/queue.spec.ts`.
