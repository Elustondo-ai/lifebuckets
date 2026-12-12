# SPRINT-012: a lasting membership, the local store and closing an account

This page continues [page 24](24-sprint-012-user-owned-files.md). It answers 07's page 42 on three points:
- a membership that lasts beyond a sign-in, with a registration ID that is new at each Register;
- the browser's local store under D4;
- an account challenge that survives restarts, for R4's two confirmations.

Names and codes follow 08's UI Model, which proposed them on 11 December.

**Status.** ASFG-05's design for SPRINT-012, 11 December 2026. Not reviewed; nothing is built. Code read at `99c9a36`: today the database holds only `links/{uid}` and `sheets/{id}`, and sign-out clears the device's copy.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> none: signed in
    none --> local: Register, new regId
    local --> linked: Connect a folder
    linked_no_folder --> linked: folder step at Close (D3)
    local --> none: Close account
    linked --> none: Close account
```

*Figure: A membership's states. `linked_no_folder` is a user linked before SPRINT-012, kept as is until D3's step. Registering again after a close gives a new regId.*

## A lasting membership

- **`members/{uid}`** in `lifebuckets-links` holds the regId, a random ID, new at each Register. It also holds the state, the dates, the folder, History folder and tracker IDs, and the schema version. `GET /api/registration` returns `{state, regId, driveAllowed}`, where the state is `none`, `local`, `linked` or `linked_no_folder`.
- **Register** is `POST /api/register` with a random request key, run in one transaction. A repeat with the same key returns the same regId with 200, so a double tap is harmless. A member registering again with a different key gets 409 `already_registered`, with the state, and nothing changes.
- **A sign-in alone writes nothing.** Every tracker route without a membership answers 403 `not_registered`. Anyone may register and use local mode, as Pablo chose on 12 December ("Anyone locally"). Only Connect checks the allowlist ([page 30](30-sprint-012-root-boundary-and-risk.md)), with 403 `not_invited`.
- **The regId** keys everything a membership owns: the grant, the close records, the challenges and the browser's local store. The page sends the regId it holds. A different one answers 409 `membership_changed`, so a tab left over from a closed membership cannot act on a new one.
- **Existing linked users** keep their link record. A one-time migration, run by 11, gives each allowlisted `links/{uid}` a membership in state `linked_no_folder`. A linked user not on the allowlist is not migrated. Their link and sheet records are replaced by a content-free marker holding only a date, and LifeBuckets stops using their tracker, which stays as it is. While the marker exists, `GET /api/registration` returns `formerLink: true`, so the page can explain. Registering for local mode removes the marker. Reads never create members.

## The local store (D4)

- **One IndexedDB database per uid and regId.** It holds the tracker (Daily's rows, the LifeBuckets block, reflections and outcomes), the queue and the day snapshots. Two accounts on one browser never open each other's. Signing out keeps it.
- **The same rules everywhere.** In local mode the browser applies the server's rules for changes, cycle moves and close through a local adapter, so the screens do not fork. The rules then exist twice, in Python and TypeScript, so both must run the same scenario fixtures. That is a risk to manage, not a convenience.
- **A local close** happens entirely in the browser, in one IndexedDB transaction. It stores a snapshot under an ID that is never reused, then resets the day. A quota error refuses it as "storage full", with nothing reset. A best-effort call afterwards records, with no content, the latest snapshot day and count on the membership.
- **Never a silent restart.** The browser alone cannot tell eviction from a first visit, so the page asks for `navigator.storage.persist()` and reads the counts on the membership. The first local write also records a content-free "started" date there, so a store lost before the first close is noticed too. If the counts say a local copy should exist but the browser has none, or the copy is behind, the page says "This browser no longer holds your local data". That covers eviction, cleared data and a second browser alike. The page never starts again from the starter. In a second browser it only explains, and offers no new local tracker, as Pablo chose on 11 December ("Explain only").
- **AI stays off in local mode** (D8): the ask route refuses a member in state `local`.

## Closing an account (D7), with a challenge

- **Two steps.** Start requires a sign-in from the last 5 minutes, read from the ID token's `auth_time`. It returns a random challenge. Firestore stores only its hash, bound to the regId, single use and valid for 5 minutes. Start answers 403 `recent_sign_in_needed` when the sign-in is older than 5 minutes. Confirm presents the challenge: an unknown one answers 400 `challenge_invalid`, and a used or expired one answers 410 `challenge_expired`, so the user starts again. One transaction then deletes the membership, the link, the close records, the member's audit records and the grant record. Every route then refuses the old regId with 403 `not_registered`, though Firebase tokens stay valid.
- **The grant.** The server also revokes the refresh token at Google, as Pablo chose on 11 December ("Yes, revoke"). That ends the project's access, Team 002's scopes included, and changes no file. Confirm revokes first, while the record still holds the token, and only then runs the deleting transaction, which also uses up the challenge. A token Google already reports invalid counts as revoked, and a member with no grant skips this step. If Google refuses, nothing is deleted and the answer is 502 `revoke_failed`. Try again works with the same challenge while it is valid. Revoking after deleting could leave a live grant with no record left to revoke it from.
- **Files are never changed.** For a local member, the download is built in the browser with no server call: one `.xlsx` holding the tracker's tabs and a History tab with every snapshot's rows.
- **A local-only member's browser copy** is deleted after the download is offered and both confirmations are given (Pablo, 11 December: "Delete after download"). The page deletes that uid and regId's IndexedDB database only after the server confirms the membership ended. If deletion fails, the page says so and nothing else changes. Another account's store on the same browser is never touched. A member with a folder keeps everything, and Drive is untouched.
- **Restarts.** Memberships, challenges and callback state are Firestore documents changed in transactions, so neither a restart nor two instances during a deploy can accept a used or expired challenge.
