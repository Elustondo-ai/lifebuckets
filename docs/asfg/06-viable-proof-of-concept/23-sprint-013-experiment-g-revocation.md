# SPRINT-013 hybrid access proof: experiment G, revocation

G runs last in the phase 1 session on deployed dev, after F on [page 20](20-sprint-013-experiments-e-to-g.md), with the same names and evidence rules ([page 18](18-sprint-013-hybrid-proof-setup.md)). It checks that each of the two access paths stops when its own control is removed, and that a disconnect has to address both, as the assignment's experiment G asks.

```mermaid
sequenceDiagram
    participant P as Pablo as T1
    participant H as Proof endpoint
    participant G as Google
    P->>G: unshares LB013-root (G1)
    H->>G: the SA asks until refused
    H->>G: SA drops its own share (G2)
    H->>G: revokes the refresh token (G3)
    P->>G: consents again (G4)
    P->>G: revokes in Google Account (G5)
    H->>G: both paths refused (G6)
```

*Figure: The order of G's steps. Pablo removes access in Google's own pages, and the endpoint checks each path after every removal.*

## G. Revocation (confirms, except G2 and G4)
- **Setup:** after F. LB013-root is still shared, and T1 is still consented.
- **Steps:**
  - G1: T1 removes the SA from LB013-root's sharing in Drive. The SA asks for LB013-root and Existing Doc every 30 seconds, for up to 10 minutes.
  - G2, for 07's Q8: the SA deletes its own entry from LB013-T2-root's sharing (`permissions.delete`), and T2 checks the sharing dialog.
  - G3, with 05's question: T1 first presses Connect once more, and a proof-only switch keeps both grants. The disconnect then revokes the older refresh token at Google's revoke endpoint, and the endpoint tries a refresh with each. That shows whether one revoke ends the whole grant to the client, live tokens included.
  - G4: T1 consents again, and the new token tries files that T1's token created before the revoke.
  - G5: T1 removes LifeBuckets' access in their Google Account settings, and the endpoint tries a refresh.
  - G6: with both gone, each identity tries Existing Doc and a file from C.
- **Evidence:** G1's time until refused, G2's status, whether G3's newer token still refreshes, the refresh errors in G3 and G5 (`invalid_grant` expected), the statuses in G4 and G6, and Pablo's screenshots of the sharing dialog and the access page, emails cropped.
- **Pass:** each path stops within 10 minutes of its removal, and the endpoint tells "folder no longer shared" from "access revoked". After G6 nothing is reachable. G2, G4 and G3's newer token are recorded, not judged.
- **Failure means:**
  - Access lasting past 10 minutes means disconnect can't rely on Google alone, so the server marks the member disconnected first (05).
  - If G2 works, Disconnect and Close use it only after the user explicitly confirms (05 page 43). If it is refused, Disconnect shows the user how to remove the share in Drive.
  - If G4's token can't reach old files, LifeBuckets finds them again through the SA after any new consent.
  - If one revoke ends the whole grant, cleaning up an abandoned re-connect must never revoke; it only deletes the stored copy (05).

## M, for 11's migration (outside this session and the gate)

When dev's stored full-drive grant moves (11's page 30, steps M3 to M4), a read-only proof step records `isAppAuthorized` on files the old grant created, and only on those inside the registered folder (Pablo's Q9b: nothing outside it is read). It also records the scopes Google returns at the new consent, which asks without `include_granted_scopes`: they must be only `openid` and `drive.file`. This is a sanity check only, because the old grant is revoked first (M2 before M4). The real guards for 05's second question are a unit test that the consent URL never contains `include_granted_scopes`, and the callback refusing any grant whose scopes include `drive` (`scope_too_broad`). No test account gets full drive: Pablo ruled out any full-Drive authorization, and each such grant would use one of the project's 100 lifetime users. So this check can only run on that real migration.
