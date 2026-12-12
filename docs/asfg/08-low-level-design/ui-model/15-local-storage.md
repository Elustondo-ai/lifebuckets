# Accounts: the local store ("Always keep")

A registered user can start without Drive: the tracker lives in the browser's local store until a folder is connected. This page says what the store holds, how it stays apart from the trusted copy, and what the page does when the store is missing or full. Registration states are on [page 14](14-registration-states.md), and 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md) designs the store.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D4 "Always keep", D8, "Keep in browser too" and "Explain only", all of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)), and his brief's R1. Aligned the same day with 05's page 25. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): Sign out revokes nothing. Sprint 010 built the earlier version, last at `7a338b8`, which kept tracker data only on trusted devices and cleared it at sign-out. Not reviewed; not built.

```mermaid
flowchart LR
    st["The starter<br/>one structure"] -- "first start" --> ls[("Local store: one IndexedDB<br/>database per uid and regId<br/>every device")]
    st -- "layout of the new Sheet" --> sh["Sheet in My Drive"]
    ls -- "Connect a folder:<br/>carried, then verified" --> sh
    sh --> tc[("Trusted copy and queue,<br/>trusted devices")]
    so["Sign out"] -. "keeps" .-> ls
    so -- "clears" --> tc
```

*Figure: Two stores, kept apart. Sign-out clears only a linked tracker's trusted copy and queue; the local store stays.*

## Two stores, kept apart

| Store | Holds | Used while | Kept on | Removed |
| --- | --- | --- | --- | --- |
| Local store, one IndexedDB database per uid and `regId` | The tracker (Daily's rows, the LifeBuckets block, reflections and outcomes), its queue, and the closed days' snapshots | `local` | Every device, trusted or not | Never by sign-out, nor after an upload: Pablo chose "Keep in browser too" on 11 December. Only the user clearing browser data, or the closing of an account that never connected a folder ([page 19](19-closing-an-account.md)) |
| Trusted copy and queue | The last tracker answer, and changes not yet saved | `linked` and `linked_no_folder` | Trusted devices | At sign-out, after the queue is sent or the user agrees to discard it |

Two accounts on one browser never open each other's store. The browser also remembers which `regId` it holds for the signed-in user, so it can open offline.

## Local mode keeps the tracker's rules

- **The same rules.** The browser applies the server's rules for changes, phase events and Close through a local adapter, so the screens do not fork (05). A change shows as saved once the store has written it, and the chip reads "Saved in this browser". The rules then exist in Python and TypeScript, so both run the same scenario fixtures.
- **The local notice, always shown:** "Saved only in this browser. Clearing browser data or losing this device can erase your work. Connect Google Drive to save your tracker there." (the brief's text, for GUI Specs to place).
- **The assistant** (D8): the ask route refuses a member in state `local`, and the bar says it works once the tracker is in Google Drive.
- **The starter.** One structure seeds the store at the first start after Register, and lays out the Sheet when a folder is connected. It stays synthetic until Pablo supplies his sanitized one.

## When the store is missing or full

- **Missing (`local-missing`).** After each local close, the browser records the latest snapshot day and count on the membership, with no content (05). If those counts say a local copy should exist, but the browser has none or is behind, the page explains only (Pablo, "Explain only", 11 December). It says the tracker is kept in the browser where it was made, or was lost if this browser's data was cleared. It asks the user to connect Google Drive from that original browser. It offers no Connect a folder here, which would not carry the local tracker, and creates no tracker in this browser. A draft for GUI Specs: "Your LifeBuckets tracker isn't in this browser. It stays in the browser where you made it. Open it there and connect Google Drive to use it on any device."
- **Before the first local close,** the first local write records a content-free "started" date on the membership, so a store lost on the first day is noticed too (05's page 25).
- **Full or unavailable.** A write that fails is never shown as saved: the change keeps its "Not saved" mark, the page says the browser's storage is full, and it offers the download. A local close refused as "storage full" resets nothing.
- **Lasting storage.** The page asks for `navigator.storage.persist()` at the first start. If the browser refuses, the notice still holds.

## Untrusted devices, and signing out

- **D4 holds on every device.** On an untrusted device the local work is kept too, because Pablo chose "Always keep" over a keep-or-session choice. Trust now matters only for a linked tracker's copy and queue. The Google session is remembered only on a trusted device, so an untrusted one asks to sign in each time, then shows the work kept there.
- **Sign out.** "Sign out and clear this device" becomes "Sign out". It revokes nothing ([page 23](23-drive-access-events.md)). For a local registration, it adds that the work stays in this browser.
