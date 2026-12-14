# Accounts: registration states

A LifeBuckets account is a registration, separate from the Google sign-in. This page names the registration states and the rules for Register and Log in. [Page 15](15-local-storage.md) covers the browser's local store, [page 16](16-connecting-a-folder.md) connecting a folder, and [page 19](19-closing-an-account.md) closing an account. The [GUI specs](../gui-specs/README.md) use these names, and 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md) designs the membership behind them.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's decisions D1 to D8 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11", R1. Aligned the same day with 05's pages 24 to 27. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): Drive access is separate from these states. Also on 12 December: "Anyone locally", with the allowlist checked only at Connect Google Drive ([page 25](25-authorized-users-and-consequential-operations.md)). Updated on 13 December for SPRINT-013 planning: where the four-step flow is on, `local` becomes `linked` through the four steps ([page 26](26-connecting-in-four-steps.md)), the folder is bound to the member ([page 27](27-checking-the-folder.md)), and `linked_no_folder`'s folder step becomes the four steps, with the tracker moved or copied into the folder first, then page 33's offer ([page 30](30-moving-off-full-drive.md), [page 33](33-copying-into-a-new-tracker.md)). Sprint 010 built the earlier version, last at `7a338b8`, where a Google sign-in and a linked sheet made the whole account. Not reviewed; not built.

```mermaid
stateDiagram-v2
    direction LR
    state "Not registered" as none
    state "Registered local" as local
    state "Registered linked" as linked
    state "Linked without a folder" as nofolder
    [*] --> none: Google sign-in
    none --> local: Register, a new regId
    local --> linked: Connect, four steps
    nofolder --> linked: folder step at Close day (D3, Q9b)
    local --> none: Close account
    linked --> none: Close account
    nofolder --> none: Close account
```

*Figure: A membership's states, as 05's page 25 draws them. A closed registration's `regId` is never used again; registering again makes a new one.*

## The states

| State, `registration.state` | What the server holds | The live tracker | What the page offers | The assistant (D8) |
| --- | --- | --- | --- | --- |
| Not registered, `none` | No membership for this identity; for a linked user who was not migrated, a content-free marker with only a date, which `formerLink: true` reports | None | `choosing`: Register, or Log in; with `formerLink`, "Your tracker in Google Sheets is untouched; LifeBuckets no longer opens it." (GUI 26) | None |
| Registered local, `local` | A membership with its `regId`, no files | The browser's local store ([page 15](15-local-storage.md)) | Every phase, with the local notice always shown, and Connect a folder | Refused by the server; the bar says why |
| Registered linked, `linked` | The membership, with the folder, tracker and History folder IDs; under the four steps, also the folder's binding ([page 27](27-checking-the-folder.md)) | The "LifeBuckets" Sheet in the user's My Drive | Every phase; Close day copies the Sheet ([page 17](17-close-with-a-copy.md)) | Owner only |
| Linked without a folder, `linked_no_folder` | A membership that 11's one-time migration gave a linked user on the allowlist | Today's linked Sheet | Every phase as today; Close day first asks for a folder: the four steps where the flow is on, then the tracker moved or copied in, and page 33's offer (pages [30](30-moving-off-full-drive.md) and [33](33-copying-into-a-new-tracker.md)) | Owner only |

Google Drive access is separate from these states: a `linked` or `linked_no_folder` member may be under "Drive needs approval" ([page 23](23-drive-access-events.md)), and a `local` member becomes `linked` only through Connect Google Drive. Under the four steps, a `linked` member's two permissions fail separately ([page 28](28-two-permissions-after-connecting.md)). A closed account has no state of its own. The identity returns to `none`, and the old `regId` is refused everywhere ([page 19](19-closing-an-account.md)).

## Register and Log in

- **A sign-in alone writes nothing.** Both buttons sign in with Google first, then call `GET /api/registration`. Only Register creates a membership.
- **Log in, unknown user (`no-account`):** "There's no LifeBuckets account for this Google account." It offers Register and creates nothing.
- **Register, existing user (`already-registered`):** the server answers 409 `already_registered`, with the state. The page says "You already have an account" and continues as Log in. The link, the history and the open day stay as they were.
- **Anyone locally.** Register checks no allowlist, so anyone may register and work locally (Pablo, 12 December). Only Connect Google Drive answers 403 `not_invited` to an account missing from it, and the member stays `local`. `GET /api/registration` returns `{state, regId, driveAllowed, formerLink}`, plus SPRINT-013's `flow`, `integrationAddress`, `connect` and `legacyGrant` ([page 31](31-sprint-013-routes-and-codes.md)); registering for local mode removes the `formerLink` marker. A linked user not on the allowlist is not migrated, so they start as `none` and may register for local mode; their old tracker stays untouched ([page 25](25-authorized-users-and-consequential-operations.md)).
- **Duplicate taps.** `POST /api/register` carries a random request key, made once per tap of the button. A repeat with the same key returns the same `regId` with 200, and the button is disabled while its request runs.
- **A connection is needed** to register or log in on a browser that holds no registration. Offline, both buttons are disabled with "Connect to the internet to register or log in." A browser that already holds the registration opens from its local store, or from its trusted copy when linked, and checks the membership once back online.

## The registration ID

- Each Register makes a new random `regId`. It keys everything the membership owns: the grant, the close records, the challenges, and the browser's local store.
- Every request carries the `regId` the page holds. Without a membership the answer is 403 `not_registered`. With a membership under another `regId` it is 409 `membership_changed`. Either way the page signs out, so an old tab never writes into a new registration's tracker.
- An identity that registers again starts fresh. The old registration's browser data is never shown to the new one.
