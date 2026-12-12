# SC-05 Sign out and leave nothing behind

The owner is done on a shared or borrowed device and wants none of their life map left on it. Signing out clears the device in every open tab, and the next person sees nothing of theirs, even offline.
Illustrates [UC-04 Sign out and clear this device](02-use-cases.md) in the [system model](01-system-model.md). Status: built. **Changing under SPRINT-012 (D4):** signing out will keep local tracker work and day snapshots in the browser, and only the session ends; leaving LifeBuckets is [UC-22](20-sprint-012-close-and-leave.md). This page describes today's full clear.

```mermaid
sequenceDiagram
    accTitle: Storyboard of signing out and clearing the device
    accDescr: The owner signs out from the account menu, confirms discarding unsent colors, other tabs stop, the cache and local changes are erased, and the sign-in screen returns.
    actor O as Owner
    participant T as This tab
    participant X as Other LifeBuckets tabs
    participant D as Device storage
    O->>T: Tap avatar "P", then "Sign out and clear this device"
    alt unsent local color changes exist
        T-->>O: "Sign out and discard local color changes?"
        O->>T: Confirm
    end
    T->>X: Cleanup marker and new session epoch
    Note over X: Stop showing the map
    T->>D: Sign out, erase cached map and local changes
    T-->>O: Sign-in screen
```

*Storyboard: the steps in order, from [`home.tsx`](../../../app/routes/home.tsx) and `logout` in [`client.ts`](../../../app/data/client.ts). A concept drawing of the interaction, not a screenshot. No capture of the account menu exists in the project records.*

## Setting

- **Actors:** the owner; Firebase Authentication, which ends the session.
- **Trigger:** the owner taps the avatar "P", then "Sign out and clear this device".
- **Preconditions:** the owner is signed in. The map may be open in more than one tab.

## Main flow

1. The owner opens the account menu and chooses "Sign out and clear this device".
2. If there are unsent color changes, the app asks: "Sign out and discard local color changes? They have not been sent to the server." The owner confirms.
3. The screen says "Clearing personal data from this device…". Every other LifeBuckets tab stops showing the map at once.
4. The app signs out, erases the cached map and the local color changes, and forgets the trusted-device choice.
5. The sign-in screen returns.

## Alternatives and failures

- **The owner cancels the question:** nothing is signed out or erased.
- **Another tab holds the storage open:** "Cleanup is blocked. Close other LifeBuckets tabs and retry; account switching stays locked." Nobody can sign in until "Retry device cleanup" succeeds.
- **A tab that was asleep wakes up later:** it sees the new epoch and stops, even after cleanup has finished.

## Observable outcome

After sign-out, neither another account nor a signed-out visitor, online or offline, can see the previous owner's map or local changes. Unsent colors are lost, and the owner was told so first.
The Sprint 001 test report (`docs/09-build-and-test/sprint-001-test-report.md`) (S1-07, S1-08) records the multi-tab and blocked-cleanup checks as passing in September 2026. They were not re-run here.

## Open questions

- Unsent colors are lost at sign-out. Is that acceptable until changes can be sent to the server (UC-09)?
- Is the confirmation clear enough for someone who does not know about "local" changes (OD-09)?

Migrated from the LB-012 scenarios in `docs/08-low-level-design/acceptance/offline-and-ownership.feature` and the Sprint 002 sign-out acceptance in its plan (`docs/07-planning/sprints/sprint-002-local-color-editing/01-sprint-plan.md`). Paths to old documents refer to commit `5737a9b`.
