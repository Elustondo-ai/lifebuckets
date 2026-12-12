# Accounts: closing an account

Close account ends a registration, revokes the app's Google grant, and keeps every Drive file and every share. It sits under the profile menu, apart from Sign out and Close day. It needs two confirmations and a short-lived challenge, and it never closes the day. For a user who never connected a folder, it then deletes the browser's copy. States are on [page 14](14-registration-states.md), and 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md) designs the server side.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012. It rests on Pablo's decisions of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): D7 "Download + guidance", "Delete after download" for local-only accounts, and "Yes, revoke" for the grant, each confirmed by Pablo. It also uses his brief's R4, and is aligned with 05's page 25. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): Disconnect Google and Sign out are separate events, and the revoke ends Drive-wide access under the full `drive` scope. Sprint 010 built the earlier version, last at `7a338b8`, which had no account closure. Not reviewed; not built.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> first: Close account
    first --> [*]: Cancel
    first --> second: Continue, nothing unsaved
    second --> [*]: Cancel, wrong text, expired
    second --> closing: CLOSE typed
    closing --> revoke_failed: Google refuses the revoke
    revoke_failed --> closing: Try again
    closing --> deleting_local: local-only account
    closing --> signed_out: account with a folder
    deleting_local --> signed_out: copy deleted
    deleting_local --> delete_failed: deletion fails
    delete_failed --> signed_out: OK
```

*Figure: Close account's states. Leaving before `closing`, or a refused revoke, changes nothing. Only a local-only account passes through `deleting_local`.*

## The steps

- **`first`.** It names the account by its Google display name, then says what is disconnected and what stays:
  - disconnected: the registration, and LifeBuckets' access to Google;
  - stays in Drive: the tracker, the open day, every daily copy, the folder and its sharing.

  For a local-only account it says instead that the browser's copy will be deleted. Queued changes are saved first, so Continue waits until the chip reads Saved. It offers the download and Cancel. A local download is built in the browser with no server call: one `.xlsx` with the tracker's tabs and a History tab holding every snapshot's rows (05).
- **`second`.** A separate, deliberate step. It needs a Google sign-in from the last 5 minutes. Otherwise `POST /api/account/close/start` answers 403 `recent_sign_in_needed`, and the page asks the user to sign in again. The server returns a one-use challenge, valid for 5 minutes and stored only as a hash. The user types CLOSE and taps Close account.
- **`closing`.** `POST /api/account/close/confirm` checks the challenge and the text without using the challenge up: 400 `challenge_invalid` for an unknown challenge, and 410 `challenge_expired` for a used or expired one, after which the user starts again. If a grant exists, the server revokes it at Google first, while its record still holds the token; this ends the Drive-wide access and Team 002's scopes. A token Google already reports as invalid counts as revoked, and a local-only member with no grant skips the step. One transaction then uses up the challenge and deletes the membership, the link, the close records and the grant record. Revoking first matters: deleting first could leave a live grant with no record to revoke it from (05).
- **`revoke_failed`**, 502 `revoke_failed`. "LifeBuckets couldn't remove its Google access, so your account is still open. Try again." Nothing was deleted. Try again uses the same challenge while it is valid. If the transaction failed after a successful revoke, the retry finds the token invalid and finishes.
- **`deleting_local`**, for a local-only account. Only after the server confirms the closure does the page delete that uid and `regId`'s IndexedDB database. Another account's store is never touched.
- **`delete_failed`.** GUI Specs' wording: "Your account is closed, but LifeBuckets couldn't delete its data in this browser. You can remove it in your browser's settings for this site."
- **`signed_out`.** The page signs out and clears the trusted copy and the queue. The answer records that the grant was revoked, and whether the tracker is still shared with LifeBuckets' service account. That is true for a tracker linked since Sprint 006, which kept its Editor share under D3. The screen then guides the user:
  - where the files are;
  - that LifeBuckets' Google access was removed;
  - how to remove that share, and any shares they added themselves.

  No step of the app changes sharing.

## What it never does

- It never changes a Drive file or its sharing: file IDs, parents, permissions, tabs and values are the same before and after (Pablo's dev walkthrough (S012-AC16) compares them).
- It never closes the day. An open day stays open in the Sheet.
- After a cancel, wrong text, an expired or replayed challenge, or another identity, nothing changes, and the page says which.

## Afterwards

- **Old sessions are refused.** Firebase tokens stay valid for up to an hour, so every route checks the `regId`. It answers 403 `not_registered`, or 409 `membership_changed` once the identity has registered again ([page 14](14-registration-states.md)). The page then signs out.
- **Registering again** with the same Google identity makes a new `regId`, a fresh workspace and a new consent. It can pick another folder or the original one; either way a new working Sheet is created, and the old files stay unchanged and separate.
- **Browser copies of a linked account,** the inactive local tracker and its snapshots, stay in the browser under D4 and "Keep in browser too". No new registration ever opens them.
