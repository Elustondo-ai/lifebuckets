# SPRINT-012: the user's own files, under one Google grant per user

Pablo decided SPRINT-012's direction on 11 December 2026 (07's [page 40](../07-planning/40-sprint-012-decisions-and-scope.md)). Under D2, each user consents to Google Drive access, picks a folder, and owns every file in their own My Drive. On 12 December Pablo chose the full `drive` scope for the personal version, bounded by a LifeBuckets root folder in code (ADR-04, [page 29](29-sprint-012-proposed-adrs.md)). Under D3, every linked user connects a folder at their next Close day, and the History-tab close is retired. D4 keeps local work in the browser, D5 makes Not today white, and D6 uploads earlier snapshots. 07's [page 42](../07-planning/42-sprint-012-owner-questions.md) asks 05 for the design. This page sets the principals, the grant and the schema version. [Page 25](25-sprint-012-membership-and-local-store.md) covers membership and the local store, [page 26](26-sprint-012-connecting-a-folder.md) connecting a folder, and [page 27](27-sprint-012-close-into-a-copy.md) the close.

**Status.** ASFG-05's design for SPRINT-012, 11 December 2026, updated on 12 December for the full `drive` scope. SPRINT-013's planning proposes replacing full `drive` with folder sharing plus `drive.file` ([page 39](39-sprint-013-hybrid-access-alternatives.md)); this page stays the baseline until the experiments pass. Not reviewed; nothing is built. Code read at `99c9a36` (Sprint 010 on `dev`); `main` runs release 1. Team 002's design was read at its branch `asfg/team/002`, uncommitted. Any Google behavior not already checked on 30 November or 9 December is marked **unverified**, and page 27 lists it for 06's proof. [Page 28](28-sprint-012-token-models-compared.md) compares this stored token with two models that store none. Pablo chose this one, A, on 11 December, so the design stands. [Page 29](29-sprint-012-proposed-adrs.md) records an external review's proposed ADRs and the exact OAuth flow for 09, and [page 31](31-sprint-012-verifiable-by-design.md) the Verifiable by Design requirement.

```mermaid
flowchart LR
    b["Browser"] -->|"Firebase ID token"| s["Python service"]
    s -->|"member's own token"| u["Member's My Drive:<br/>folder, tracker,<br/>History copies"]
    s -->|"runtime identity"| f[("lifebuckets-links:<br/>members, grant ciphertext,<br/>close records")]
    s -->|"runtime identity"| k["KMS key"]
    s -.->|"runtime identity,<br/>D3 fallback only"| t["Tracker shared<br/>as today"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class s,f ours
```

*Figure: After a member's folder step, every call on their files runs under their own grant. The runtime identity keeps the database and the key.*

## The main choice: the member's own token for the member's files

- **Every Drive and Sheets call on a member's files runs under that member's grant**: the tracker, the folder, the day copies and the uploads. A service account "can't own any files" (checked 9 December), so the copies must be made under the user's token anyway. One principal per member keeps each member's requests on that member's own Drive, which retires [page 17](17-sprint-006-tracker-sheet-design.md)'s confused-deputy containment for members. Each member also gets their own Sheets quota instead of the 60 a minute shared by everyone.
- **The runtime identity** keeps Firestore and KMS, and reaches a shared tracker only on D3's fallback path. After the folder step, the server stops using the share; guidance can tell the member they may remove it.
- **The cost.** A revoked grant, or one unused for six months (page 12), stops the tracker too: every tracker route answers 403 `grant_ended`, and the app shows Reconnect. Access tokens are cached in memory per uid until they expire.

## One consent and token design with Team 002

- **One OAuth client per environment and one grant record per uid**: `credentials/{opaque id}` in `lifebuckets-links`, KMS ciphertext bound to the project, uid and kind, as Team 002's credential-storage decision designs, with kind `google`. It holds the refresh token and the granted scopes.
- **Incremental consent.** Each feature asks for its own scopes when it is connected, with `include_granted_scopes=true`, so one token carries `drive` and, later, Calendar and Tasks. Each feature checks that its scope is present. Google revokes every scope granted to the project at once (page 12), so one record matches what Google does.
- **The same account.** Every consent asks for `openid email`, and the callback refuses an account whose email differs from the Firebase sign-in, with `account_mismatch`, so the files land in the signed-in user's own Drive.
- **Callback state** lives in the database, single use and valid for 10 minutes, as Team 002 designs, so it survives a restart.
- **Routes and Hosting.** SPRINT-012 adds `/api/registration`, `/api/register`, `/api/drive/…` (consent, the Google callback, the folder browser, `setup` and `snapshots`) and `/api/account/close/start` and `/confirm`. Hosting rewrites only `/api/chatkit` and `/api/tracker` today, so `firebase.json` needs one `/api/**` rewrite to the same service, deployed by 11.
- **Consent status.** Google lists `drive` as restricted, while `drive.file` is non-sensitive. An unverified app shows an "unverified app" screen before consent, and can take at most 100 new users in total. Use by Pablo alone, or a few users he knows personally, is exempt from verification. A public release needs restricted-scope verification, with a yearly security assessment by a Google-approved assessor, unless it narrows the scope. In Testing status a tester warning, the cap and a shorter refresh-token life also apply. 11 records the status of each environment.
- **Order.** Both sprints change `server/app.py` and `scripts/chatkit/deploy.py`. Whichever runs first builds the shared grant store and callback, and 05 suggests SPRINT-012, since every member needs them. Pablo has put the order on hold, and 07's page 42 notes this suggestion for later.

## The root folder, enforced in code

- **One door.** Only the Drive, Sheets and Docs adapters call Google, and every call names a file ID. A file is allowed if it is the member's root folder, if its parent chain reaches the root, or if it is the tracker recorded on the membership, which D3 leaves where it is. Anything else answers 403 `outside_root`, and the audit manager records it.
- **No reach beyond the root.** New files get a parent inside the root, and nothing is ever moved out of it. Every listing query names a parent folder, so there is no Drive-wide search. Nothing is deleted or trashed. Shortcuts, destinations, the closed list of operations, the allowlist of users and the risk that remains are on [page 30](30-sprint-012-root-boundary-and-risk.md). The root and History IDs are cached on the membership, so most calls need no parent walk.

## A tracker schema version: yes

Every tracker the server creates, and every tracker it upgrades, carries spreadsheet-level developer metadata `lifebuckets.schema`, a whole number. A person cannot change it by accident, and the read returns it. A tracker newer than the running code answers 422 `tracker_too_new`, so a rolled-back release cannot write an unknown layout. Whether `files.copy` keeps developer metadata is unverified, so each copy also carries the version in its Drive `appProperties`.
