# Accounts: Google access, its events and "Drive needs approval"

Signing in to LifeBuckets and giving it access to Google are separate. This page names the step that grants access and the three events that end something: Disconnect Google, Sign out and Close account. It also covers "Drive needs approval", the condition when the stored access no longer works. Registration states are on [page 14](14-registration-states.md), and the folder setup on [page 16](16-connecting-a-folder.md).

**Status.** ASFG-08's UI Model proposal of 12 December 2026 for SPRINT-012, on the Drive architecture Pablo confirmed that day from an external review (as 08 relays). It also rests on D2 and his choice of 11 December, "A: one stored key" (05's [page 28](../../05-high-level-design-and-architecture/28-sprint-012-token-models-compared.md)). Aligned the same day with 05's [page 29](../../05-high-level-design-and-architecture/29-sprint-012-proposed-adrs.md), and updated for Pablo's choice of the full `drive` scope, also of 12 December. Updated on 13 December for SPRINT-013 planning: where the four-step flow is on, Connect is [page 26](26-connecting-in-four-steps.md)'s four steps, "Drive needs approval" splits in two ([page 28](28-two-permissions-after-connecting.md)), and Disconnect leaves the folder's sharing until it's gone ([page 29](29-disconnect-and-sharing.md)). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; not built.

```mermaid
stateDiagram-v2
    direction LR
    state "Signed in, no grant" as nogrant
    state "Grant works" as ok
    state "Drive needs approval" as approval
    [*] --> nogrant: Firebase sign-in
    nogrant --> ok: Connect Google Drive
    ok --> approval: Google ends the grant
    ok --> approval: Disconnect Google
    approval --> ok: Reconnect
    ok --> [*]: Sign out, grant kept
    approval --> [*]: Close account
```

*Figure: Google access for a `linked` member. Sign out keeps the stored grant; Disconnect and Close account revoke it. A disconnected member keeps the account and its tracker link.*

## Connect Google Drive

- **Its own step,** after the Firebase sign-in and Register. The server builds Google's authorization URL, the page opens it, and the code comes back to `/api/drive/callback`. Then the server's folder browser picks the root ([page 16](16-connecting-a-folder.md)). There is no browser-only Drive mode, so a `local` member becomes `linked` only through this step.
- **The account match.** The callback refuses a Google account other than the signed-in one, with `account_mismatch`, and stores nothing.
- **Under the four steps,** Connect asks only for `drive.file` and the sign-in scopes, after the member shares a folder and its link passes five checks. The code reaches the server in a POST from a static callback page (ADR-15), and no folder browser appears.

## Three events, kept apart

| Event | Revokes | Keeps | The queue | Afterwards |
| --- | --- | --- | --- | --- |
| Disconnect Google, `POST /api/drive/disconnect`, after a confirmation that names what ends ([page 25](25-authorized-users-and-consequential-operations.md)) | The app's whole Google grant: Drive-wide access now, and Calendar and Tasks once built. Under the four steps, the `drive.file` grant; the folder's sharing stays until the user removes it ([page 29](29-disconnect-and-sharing.md)) | The account, the folder, tracker and History IDs, the browser's local copies, every Drive file and share | Sent first, or the user agrees to leave changes waiting | Still `linked`, under "Drive needs approval" with reason `disconnected`. A refusal answers 502 `revoke_failed` |
| Sign out | Nothing; the stored grant stays, so the next sign-in on any device needs no pop-up | Everything on the server, and the local store | Sent first, or the user agrees to discard it | Signed out; the trusted copy and the queue are cleared |
| Close account | The grant, then the membership ([page 19](19-closing-an-account.md)) | Every Drive file and share | Saved first | Signed out; `none` |

A disconnected member never falls back to `local`, because the tracker in Drive stays the live source.

## Drive needs approval

- **Under the four steps it splits in two** ([page 28](28-two-permissions-after-connecting.md)): 409 `folder_unshared` when the share is gone, and 403 `grant_ended` when the file permission ends. That stops the tracker too, since LifeBuckets reads and writes the tracker it created through the member's grant (05's page 41).
- **Only for `linked` members.** A `linked_no_folder` member reads and writes through the service account's share, so their tracker routes keep working without a grant, and only Close answers 409 `folder_needed`.
- **When.** Every tracker route answers 403 `grant_ended` with a `reason`. It is `disconnected` after Disconnect Google. It is `ended` when Google answers `invalid_grant`, which does not say whether the grant was revoked or expired. On dev, a consent screen left in Testing ends tokens after 7 days, which 11 checks (05's page 29).
- **What each screen may still do.** A trusted device shows its saved copy with its read time. Steps and views work, and marks and reflections queue as they do offline, to be sent after Reconnect. Phase events are disabled. An untrusted device shows only the Reconnect screen.
- **Close.** Close day is disabled with "Reconnect Google Drive to close the day." The day stays open in the Sheet, and nothing is lost.
- **Still possible:** Reconnect, Sign out and Close account. At Close account, no grant counts as already revoked.
- **Reconnect** runs Connect Google Drive's consent again, with the same account match. Under the full scope the server resumes the recorded root and tracker, with no Picker (05's page 29; Pablo's dev walkthrough (S012-AC16) checks it).

## Two levels of limits, and future agents

Google's full `drive` scope is the outer limit, and it reaches the user's whole Drive (Pablo, 12 December). Inside it, LifeBuckets' own rule is the main guard: the server's Drive code works only inside the root folder recorded on the membership. A file is allowed only inside the root, by its parent chain, or as a D3 user's recorded tracker; anything else answers 403 `outside_root`. Operations come from a closed list, and anything else answers 403 `operation_not_allowed`: there is no path for deletion, trash or a sharing change (05's page 30). Agents that act in Drive later will be bound by the same rules in backend code, with no delete without the user's approval, and never hold a credential. Nothing in SPRINT-012 builds them. 05's page 30 also names the risk that remains: a full compromise of the backend could reach a member's whole Drive, which Pablo's choice accepts. Under the four steps, the outer limit becomes what the user shares, plus the files LifeBuckets creates (05's page 44).

## The full `drive` scope

Pablo chose it on 12 December ("i agree with gpt general direccion"), over D2's `drive.file`, which 05 had preferred (its ADR 04). It changes:
- [page 16](16-connecting-a-folder.md): the root is picked once and its files, later ones included, are visible; a "not verified" warning step comes first until Google verifies the app (11's); a server-side folder browser replaces the Picker; and D3's second pick and `wrong_tracker` are retired;
- pages 16, [18](18-close-recovery.md) and [22](22-accounts-api-proposal.md): every tag search stays inside the root;
- Reconnect, above: the recorded root and tracker, with nothing re-picked;
- [page 19](19-closing-an-account.md) and Disconnect Google: the revoke ends Drive-wide access.

Pablo's start terms of 13 December rule out full-Drive OAuth authorization, which 00 reads as Q4 answered (07's page 46). [Page 30](30-moving-off-full-drive.md) moves its grants.
