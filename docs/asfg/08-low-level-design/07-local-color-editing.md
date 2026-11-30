# Local color editing

The owner can change a lucket's condition or action color by tapping its circle or square and choosing one of five colors. The change is saved in the browser only; nothing is sent to the server.
This page specifies that local edit path as built in Sprint 002. It carries forward the Sprint 002 contract proposal, `docs/07-planning/sprints/sprint-002-local-color-editing/02-components-and-contracts.md` at commit `5737a9b`, which the code follows.

```mermaid
sequenceDiagram
    participant P as Picker
    participant C as Client
    participant L as LocalColors
    participant S as Storage
    participant T as Other tabs
    P->>C: color edit
    Note over C: lock held,<br/>same session?
    C->>L: edit(input, view)
    Note over L: valid row, field,<br/>color, open day?
    L->>S: store, revision + 1
    S-->>T: storage event
    C->>C: redraw
    C-->>P: saved
```

*Figure: A successful edit. The picker (`ColorPicker`) calls `setLocalColor` in the client, which holds the session lock, has `LocalColors` validate and write the whole store in one step, then redraws by applying pending edits over the server view. Other tabs redraw on the storage event. Any failure leaves the previous saved choice on screen and shows "Could not save this color locally".*

## Input and stored record

- `ColorEdit`: `rowId`, `field` (`status` or `actionStatusDay`), `color` (blue, green, white, yellow or red) and `openDay`.
- `PendingColor`: `mutationId` (a random UUID), `ownerId`, `rowId`, `field`, `value`, `baseValue` (the color before the first edit), `actionDay` (null for condition, the open day for action), `editedAt` and `revision`.
- The store is `{version: 1, revision, pending}` under the key `lifebuckets.local-colors.v1.` plus the encoded owner ID. On a trusted device it lives in `localStorage`; otherwise in memory, lost on reload.

## Behavior

- **One record per row, field and day.** Editing the same one again replaces its value, keeps the original `baseValue` and takes a new revision. Action edits for different days stay separate.
- **Condition edits never touch the action**, and action edits need an open day equal to the one on screen; otherwise "The open day changed. Reopen the palette."
- **Projection:** condition edits always show; action edits show only when their day equals the open day. Edits for rows that are absent are kept but not drawn.
- **Corrupt storage** disables editing and shows a warning, but the server map still renders and the stored edits are not deleted.
- **Sign-out** asks for confirmation when edits are pending, then clean-up deletes every key with the store's prefix.
- **Ordering** uses the revision counter, never timestamps, so a device clock cannot reorder edits or change a business day.

## What is not designed yet

There is no server write path. The footer says how many changes are "not sent to server", and the owner's devices accumulate edits the server never sees.
A write path needs agreed color meanings (OD-01), an editing interaction (OD-02) and date-keyed history with conflict rules (OD-05). Until then LB-011 can only show the pending half.
When those decisions exist, the pending records above (`mutationId`, `baseValue`, `actionDay`, `revision`) are the intended input to a sync design.
