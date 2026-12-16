# SPRINT-013: the credential lifecycle, for both identities

This page is deliverable 6, and §9.5's credential management. It covers the user's OAuth grant and the integration service account from start to end, including offline use, revocation and a share the user removes. SPRINT-012's grant design ([page 24](24-sprint-012-user-owned-files.md), [page 25](25-sprint-012-membership-and-local-store.md)) carries over with the scope narrowed to `drive.file`.

**Status.** ASFG-05, planning only, 13 December 2026; updated 15 December with phase 1's results (06's pages 24 and 27), which confirmed the offline and revocation behaviour.

```mermaid
sequenceDiagram
    participant S as Backend
    participant K as Firestore and KMS
    participant I as IAM Credentials
    participant G as Google APIs
    S->>G: exchange the code, with the client secret
    S->>K: store the refresh token, encrypted
    Note over S: later, browser closed (E)
    S->>K: decrypt the refresh token
    S->>G: refresh: short-lived drive.file token
    S->>I: impersonate the integration account
    I-->>S: short-lived token, nothing stored
    S->>G: read and update shared files, create user files
    Note over S: Disconnect or Close account (G)
    S->>G: revoke the refresh token
    S->>K: delete the grant record
```

*Figure: Only the user's refresh token is stored. Service-account tokens are minted on demand, kept in memory until they expire, and never written anywhere.*

## The user's OAuth grant

- **Exchange.** The authorization code reaches the backend in a POST body from the static callback page (ADR-15). The backend checks the state, which is stored in the database and bound to the uid and regId, single use, valid 10 minutes. It validates the ID token's `aud`, `iss` and `exp`. It then compares its `sub` with the Google subject Firebase records for the signed-in user. 05 prefers to take that subject from the `firebase.identities["google.com"]` claim of the Firebase ID token that authenticates the consent start (`POST /api/drive/consent`). The callback page carries no Firebase token, as ADR-15 keeps it minimal. The claim is read only from `verify_id_token`'s result, without `check_revoked`, and kept in the server-only state record: single use, 10 minutes. The record holds personal data, so it is deleted, not just refused, when taken, when a new consent start replaces it (one per member), or at the member's next request after it expires. 09's code owns this; no Firestore TTL, which Pablo declined in SPRINT-012, and production's backlog cleanup job covers members who never return. The callback compares the claim with the OAuth `sub`. It needs no Firebase Auth role. The claim must hold exactly one non-empty entry, as providerData must today. Without one, the consent start itself answers `account_mismatch`, before any state is written or the user is sent to Google; a different `sub` at the callback answers the same. Neither source is documented as equal to Google's `sub`, but on dev all four phase 1 consents logged the claim equal to both, as equalities only (06's finding 2), so the claim is the source. Google's `sub` is unique across all Google accounts, not per project, so the match should carry to production, where the first consent logs the same equalities. A different account's refusal wasn't shown live (row 13 was skipped), so a unit test and one live run from a Guest window on dev, before production, cover it (06's acceptance test).
- **No Firebase Auth role.** With the claim's match verified, the `getUser` lookup and any role for it go. Dev's `roles/firebaseauth.viewer`, granted for phase 1, is removed by 00 with Pablo's yes (Q16). Without a claim, the check fails closed with `account_mismatch`.
- **Mismatch.** Google subjects on both sides, never emails, and phase 1 confirmed the two values match across the two OAuth clients (page 47's reviewer; 06's finding 2). Any other account gets `account_mismatch`. That stops the callback and account-association attacks of §9.5.
- **Consent.** A revoke ends every scope the user granted to our project, for every client in it, Firebase's sign-in client included (Google's web-server guide; G3's two ended refreshes showed it on dev). Dev and production are separate projects (ADR-08), so it never crosses environments. Google issues a refresh token only at the first exchange unless consent is asked again, and a stored record can be dead at Google without the server knowing (06's finding 9). So the four-step consent, which runs only when the member taps Connect, always sends `prompt=consent` with `access_type=offline`; sign-in and automatic flows never do. That a new refresh token then always comes back is documented only for DPoP, and observed on dev. It replaces the stored one, and the old one is never revoked, since that would end the new one; Google expires it on its own. An answer without one stores and revokes nothing and gets `consent_needed`. SPRINT-012's legacy Connect keeps its start.
- **Refusals.** The callback checks the account before the scopes. It revokes a refused grant only when its `sub` matched the member's claim, the grant holds `drive.file` that LifeBuckets won't keep, and the member holds no stored grant. `scope_missing`, which holds sign-in scopes only, and `scope_refused` (page 48) never revoke. On `account_mismatch` nothing is revoked, departing from Google's advice to revoke tokens no longer needed: that account may be another member's, and a revoke would end its whole LifeBuckets grant, sign-in included. Its tokens are dropped unstored, unused and unlogged, and the screen says how to remove LifeBuckets at Google. This reverses 06's finding 8 for that case.
- **Storage and renewal.** One KMS-encrypted refresh token per user, bound to project, uid and kind, decrypted only in memory during a call. Access tokens are cached in memory until they expire. A later response without a refresh token keeps the stored one (page 29).
- **Logs.** Codes, tokens and file contents never appear in logs or audit records; the audit keeps the operation, file ID and outcome.
- **Ending.** Disconnect and Close account revoke first, then delete, in page 25's order (`revoke_failed` on a refusal). Google's `invalid_grant` deletes the record and shows Reconnect (`grant_ended`); a 401 or `invalid_client` doesn't, since those are ours. A replaced or abandoned token is deleted, never revoked. Removing LifeBuckets in the Google Account stops Google's automatic sign-in to it and, as observed on dev, its Drive access too (06's finding 13); that shows as `grant_ended` at the next refresh, a reason Google documents. Since a revoke is per project, Disconnect and Close account also end Google's sign-in consent, so their copy says the next Google sign-in asks again.

## The integration service account

- **No keys.** The runtime identity holds `roles/iam.serviceAccountTokenCreator` on the integration account only, and asks the IAM Credentials API for a short-lived token, cached in memory until it expires, which keeps the audit log volume down at scale. Dev and production each have their own account (ADR-11; 11 creates them), named so users recognize LifeBuckets in step 2, such as `lifebuckets-drive`. An Editor can re-share unless the owner turns that off, which is why the closed list excludes permission changes (page 47).
- **Its reach is what users share.** A share the user removes shows as 403 or 404 on the next call. The member then gets 409 `folder_unshared`, and the page shows step 2 again. A move can drop the share too: a folder moved into another folder the account reached, and back, lost its direct share (06's finding 10, observed on dev; Google says only that a move applies the new parent's permissions). So step 2's text says moving the folder can remove LifeBuckets' access, and LifeBuckets never re-shares. Once the member shares again, the five backend checks run again before the folder is used. Nothing falls back to the user's grant for reading.
- **At Disconnect and Close account.** LifeBuckets revokes the user's grant itself. Removing the share is a permission change, so by default the page, and the help page, say that our account can still read the folder until the user removes the share, with a link to its sharing settings. The backend never touches a folder with no binding. If experiment G shows our account can remove its own share, Disconnect and Close may do so after the user explicitly confirms.
- **Shared by all users.** Every member's folder is shared with the same account, so tenant isolation is the backend's job: the folder binding (page 42) and the boundary checks (page 44). The membership records which integration account the member shared with, so cohorts can get their own accounts later with no redesign (page 45).

## Moving dev's full-drive grant (with 11)

11's page 30 counts one stored full-drive grant on dev. With Pablo's yes, Disconnect revokes it and deletes its record, keeping the membership, folder and tracker IDs. The user then shares the folder and consents to `drive.file` (page 42). The migration ends with no folder still shared with `lifebuckets-chat`, the runtime identity that decrypts tokens. Their files stay where they are, and a failed step leaves the old IDs to retry with. Production holds no full-drive grants, and 11's rollback is revision `00011-qqw`.
