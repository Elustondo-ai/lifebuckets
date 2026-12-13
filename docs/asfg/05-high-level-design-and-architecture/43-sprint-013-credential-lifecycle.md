# SPRINT-013: the credential lifecycle, for both identities

This page is deliverable 6, and §9.5's credential management. It covers the user's OAuth grant and the integration service account from start to end, including offline use, revocation and a share the user removes. SPRINT-012's grant design ([page 24](24-sprint-012-user-owned-files.md), [page 25](25-sprint-012-membership-and-local-store.md)) carries over with the scope narrowed to `drive.file`.

**Status.** ASFG-05, planning only, 13 December 2026. Experiments E and G must confirm the offline and revocation behaviour.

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

- **Exchange.** The authorization code reaches the backend in a POST body from the static callback page (ADR-15). The backend checks the state, which is stored in the database and bound to the uid and regId, single use, valid 10 minutes. It validates the ID token's `aud`, `iss` and `exp`. It then compares its `sub` with the Google subject Firebase records for the signed-in user, read through the Admin SDK: `getUser(uid).providerData`, in the entry whose provider is `google.com`. That is one namespace on both sides, never emails, and a dev check confirms the two values match across the two OAuth clients (page 47's reviewer). Any other account gets `account_mismatch`. That stops the callback and account-association attacks of §9.5.
- **Storage and renewal.** One KMS-encrypted refresh token per user, bound to project, uid and kind, decrypted only in memory during a call. Access tokens are cached in memory until they expire. A later response without a refresh token keeps the stored one (page 29).
- **Logs.** Codes, tokens and file contents never appear in logs or audit records; the audit keeps the operation, file ID and outcome.
- **Ending.** Disconnect and Close account revoke first, then delete, in page 25's order (`revoke_failed` on a refusal). Google's `invalid_grant` deletes the record and shows Reconnect (`grant_ended`).

## The integration service account

- **No keys.** The runtime identity holds `roles/iam.serviceAccountTokenCreator` on the integration account only, and asks the IAM Credentials API for a short-lived token, cached in memory until it expires, which keeps the audit log volume down at scale. Dev and production each have their own account (ADR-11; 11 creates them), named so users recognize LifeBuckets in step 2, such as `lifebuckets-drive`. An Editor can re-share unless the owner turns that off, which is why the closed list excludes permission changes (page 47).
- **Its reach is what users share.** A share the user removes shows as 403 or 404 on the next call. The member then gets 409 `folder_unshared`, and the page shows step 2 again. Nothing falls back to the user's grant for reading.
- **At Disconnect and Close account.** LifeBuckets revokes the user's grant itself. Removing the share is a permission change, so by default the page, and the help page, say that our account can still read the folder until the user removes the share, with a link to its sharing settings. The backend never touches a folder with no binding. If experiment G shows our account can remove its own share, Disconnect and Close may do so after the user explicitly confirms.
- **Shared by all users.** Every member's folder is shared with the same account, so tenant isolation is the backend's job: the folder binding (page 42) and the boundary checks (page 44). The membership records which integration account the member shared with, so cohorts can get their own accounts later with no redesign (page 45).

## Moving dev's full-drive grant (with 11)

11's page 30 counts one stored full-drive grant on dev. With Pablo's yes, Disconnect revokes it and deletes its record, keeping the membership, folder and tracker IDs. The user then shares the folder and consents to `drive.file` (page 42). The migration ends with no folder still shared with `lifebuckets-chat`, the runtime identity that decrypts tokens. Their files stay where they are, and a failed step leaves the old IDs to retry with. Production holds no full-drive grants, and 11's rollback is revision `00011-qqw`.
