# Session states and the map view

The browser client in [`app/data/client.ts`](../../../app/data/client.ts) owns sign-in, owner reads, the offline cache and device clean-up. The screen only renders the state it publishes.
This page specifies that state machine and the view it hands to the screen. It updates the Sprint 001 component contract, `docs/07-planning/sprints/sprint-001-read-only-life-map/04-components-and-contracts.md` at commit `5737a9b`, whose separate state names the code later merged.

```mermaid
stateDiagram-v2
    [*] --> signed_out
    signed_out --> loading: sign-in succeeds, or a trusted device restores its session
    loading --> ready: profile and rows received and valid
    loading --> error: invalid data, read refused, or data missing while offline
    ready --> ready: new snapshot or local color edit
    ready --> cleanup: sign out
    error --> cleanup: sign out and retry
    cleanup --> signed_out: cache and local edits cleared
    cleanup --> cleanup: blocked by another tab, retry
```

*Figure: The five `phase` values of the published `State`. Names are written with underscores here; the code uses `signed-out`.*

## Published state

`State` holds `phase`, the `view`, the owner's `uid`, a `message` for loading, error and clean-up, `cached` (some data came from the device cache), `trusted`, the `pending` local edit count and `localError`.
The September contract's separate states map onto these: an empty map and a missing open day are `ready` with a notice; unauthenticated is `signed_out`; an unavailable cache is `error` with a message that names what is missing.

## Building the view

`makeView(uid, profile, records)` in [`model.ts`](../../../app/data/model.ts) turns stored documents into a `View`: `openDay`, ordered `groups` of one category row and its lucket rows, and `fixture`.
It rejects the whole map, never part of it, when a row belongs to another owner, a field breaks the [data contract](05-data-contract.md), a level is missing, a code repeats, or a lucket has no category.
Each `Row` gains two derived fields: `actionAvailable` is true only when `actionDay` equals the open day, and `actionStatus` is the action color in that case, otherwise null.

## Timing and offline rules

- The client waits for both the profile and the rows before publishing `ready`.
- A profile missing from the cache, or an empty row query answered from the cache, never counts as "no data". The client keeps loading while online and publishes an error after 2.5 seconds or when offline.
- `cached` is reported separately from connectivity, so cached data never claims recent server contact.
- A trusted device uses a persistent cache; otherwise everything is held in memory and lost on reload.

## Sign-out and owner changes

- Sign-out marks clean-up as pending in local storage and changes a device epoch, so every other tab drops its session.
- Clean-up clears the Firestore cache and all local color edits. If it is blocked, the app stays in `cleanup` and refuses a new sign-in until a retry succeeds.
- When the signed-in user changes, the client detaches the previous owner's listeners before reading the new owner's data.

## Client interface

`boot()`, `login(email, password, trusted)`, `logout()`, `setLocalColor(edit)`, `getChatToken()`, `subscribe(listener)` and `snapshot()`, plus the `hosted` and `signInMethod` flags read from configuration.
