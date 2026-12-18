# Browser session and tracker client

[Source: client.ts](client.ts) owns sign-in and the life map's data in the browser: the store and the controller of the daily cycle's MVC (UI model page 10). Firebase Auth signs the user in; the map and the cycle come from the server's `/api/tracker`, never from Firestore. In v2.1 a mark or a reflection shows at once from the [changes queue](queue.md), while a phase event still waits for the tracker. From Sprint 012 the [registration](registration.md) is read first after every sign-in. A `local` member's tracker lives in the [local store](local-store.md) under the [local rules](local-rules.md); a `linked` member's is the Sheet, as before. Specifications: 08's page 24, UI model pages 05 to 07, 10 and 14 to 23, GUI pages 02 and 24.

```mermaid
sequenceDiagram
    participant H as Screens
    participant C as client.ts
    participant Q as queue.ts
    participant S as Server
    H->>C: setColor, stepColor or setReflection
    C->>Q: add the change
    C-->>H: emit at once: the view with the queue laid over it
    Q->>S: POST /api/tracker/changes, in batches
    S-->>C: a result per change, and fresh rows
    H->>C: moveDay
    C->>S: POST /api/tracker/cycle, then GET: read again
    C-->>H: emit: the new phase, only after the tracker holds it
```

*Figure: Two paths back. A mark changes the screen at once, and its batch's answer settles it; a phase event changes it only after the read.*

## Public interface

| Name | Contract |
| --- | --- |
| `subscribe`, `snapshot` | The `State` store for `useSyncExternalStore`. Phases: `signed-out`, `loading`, `link`, `ready`, `error` and `cleanup`. `view` and `reflections` are the tracker as read with the queue laid over it. `offline` is the saved copy's time. `sync` is the chip's state, `queued` the changes still waiting, `unsaved` the refused colors, and `pending` the phase events in flight plus queued changes. During `loading` a trusted device already carries its saved copy. |
| `setColor(edit)`, `stepColor(itemId, field, shown)` | Queue a color: `from` is the tracker's color as read, or the waiting entry's, so the queue still merges changes. Since Codex's review (finding C), the caller's `expected` color is checked apart from that, against the color shown now with queued changes (`expectedMismatch`): a tap or a command made in between wins, and this change throws `changed` ("This color changed meanwhile. Nothing changed."). Allowed offline on a trusted device only. `stepColor` asks for `nextColor(shown)` and queues nothing for blue or unknown values. |
| `setReflection(itemId, text)`, `keepReflection`, `discardReflection` | Queue the open day's reflection text, up to 1,000 characters, at every change; it never writes a color. A refused text stays until kept or discarded. |
| `syncNow()`, `acknowledgeNotSaved()`, `saveNow(timeout)` | Sync now; the panel was opened; send the queue and wait for it, as the assistant does first. |
| `signInAgain()` | After a 401 pause: Google asks again for the same account, a fresh token is taken, and the queue resumes. |
| `moveDay` and Close day (T4) | A linked close answers once its copy is saved, naming it (`copy: {id, name}`), kept as `closedCopy`; there is no polling. A close the page never heard back from is sent again on the next tap, and resumes without a second copy. A refusal's extra fields reach the screen as `ActionError.detail`, such as `copy_failed`'s `kept`. `folder_needed` sends the member to the folder step (`connectDrive('folder')`). |
| `moveDay(move)` | `open`, `next` (with the four measures and the note), `back`, `cancel`, `review` or `close`. It needs a connection and never queues. Each event first starts sending the queue (`kick`), which never lifts a pause. `close` waits for it, then stops on a refusal not yet seen with `CLOSE_NOT_SAVED`, marking it seen, so the next attempt checks the fresh rows. Adds `shown`, posts, then reads. A 409 `changed` reads with `CHANGED_ELSEWHERE`. Failures throw `ActionError(message, code)`. |
| `reload()`, `refresh()` | `reload` is Try again: it reads and lets refused colors go. `refresh` sends the queue, then reads, for Close's checks; it answers undefined when the queue could not be saved. |
| `logout(options)` | Sends the queue first, waiting up to 15 s. With changes left, it throws `UnsavedChanges(count)`, worded as on GUI page 24; `{discard: true}` signs out anyway. It then deletes every saved tracker and queue. |
| `login(email, password, trusted, intent)` | Signs in with Register's or Log in's intent; `GET /api/registration` follows. `none` shows the `registration` phase (with `noAccount` after Log in), or registers for Register. `local` takes the membership's markers from that answer (or reads them, for a registration recalled offline), then opens the local store: the starter at the first start, `local-missing` when this browser lacks what the markers say, or a connection request when neither can be checked. `linked` reads the tracker. `registerAccount()` registers from that screen. |
| `notToday(itemId)`, `stillToDo(itemId)` | D5's outcome change; Still to do from Not today or from Done (`beforeDone`). In local mode every change goes through the local rules and is saved once the store wrote it; a full store keeps "Not saved" and sets `storageFull`. |
| `connectDrive`, `continueConsentHere`, `consumeDriveOutcome`, `driveFolders`, `checkFolder`, `takeFolderLink`, `connectFolder`, `finishConnect`, `retryUploads`, `disconnectGoogle` | [drive.ts](drive.md) for this user. The consent runs in a pop-up, or in this window when pop-ups are blocked, and `/?drive=` is read once and cleared. `connectFolder` answers `choose` when the root holds trackers. Changes pause while it runs and, once linked, until `finishConnect` (Continue), which reads the membership again, switches the page to the Sheet and starts the earlier days' upload. Switching at once replaced the page, so the success message never showed. `checkFolder` and `takeFolderLink` serve the shared folder. Earlier days' upload resumes at the next load. A `grant_ended` read shows Drive needs approval. At boot, a page opened in the consent pop-up only relays the outcome. The local store is seeded from the server's starter. |
| `closeAccountStart`, `closeAccountConfirm`, `localDownload` | [account.ts](account.md): after confirm, a local-only member's store is deleted, then the page signs out. |
| `linkTracker`, `boot`, `getChatToken` | As before; the assistant is refused in local mode (D8). Every request carries the regId header, and `not_registered` or `membership_changed` signs the page out. |
| `idToken()` | The signed-in account's ID token in any phase, or null; only the hidden [proof page](../routes/proof.md) uses it, through [proof.ts](proof.md). |

## Behavior worth knowing

- **Batches** are sent by `queue.ts`: their answer is GET's, so it replaces the tracker as read and saves the copy, with no second read.
- **Send at once:** after the first read, when back online (which resumes a pause, and reads as well whenever the batch doesn't save within 15 s, so the offline copy ends), when the page is hidden or left (`keepalive`), and on Close day. The account's last ID token is kept in memory, so a `keepalive` batch starts its fetch inside `pagehide` without awaiting a token.
- **Trusted devices** keep the queue with the saved copy after every change. A new page starts with its waiting changes and refused reflections, but not refused colors, which the tracker's colors have replaced. Other devices keep it in memory, and warn before the tab closes while changes wait.
- **Reads:** on sign-in, after every phase event, when back online, and when the page is shown again, unless the last read began under 10 seconds ago. A newer read or batch wins.
- Only an unreachable server falls back to the saved copy. The name and email never enter the state, only the initial.

Tests: [client.test.md](client.test.md). Collaborators: [queue.md](queue.md), [registration.md](registration.md), [local-store.md](local-store.md), [local-rules.md](local-rules.md), [drive.md](drive.md), [account.md](account.md), [model.md](model.md), [tracker-cache.md](tracker-cache.md), [assistant.md](assistant.md), and the server's [app.md](../../server/app.md).

**S006-AC17.** `accountName()` (through `accountLabel`) is the Google display name or '', never the email; the screens word a missing name without it.
