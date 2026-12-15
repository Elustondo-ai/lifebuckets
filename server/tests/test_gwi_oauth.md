# OAuth manager tests

[Source: test_gwi_oauth.py](test_gwi_oauth.py) checks [the OAuth manager](../gwi/oauth.md) against `SimulatedComponent`, with a clock the tests move. No live Google call happens.

| Test | Shows | Criteria |
| --- | --- | --- |
| Start | The URL is Google's web-server flow, with `access_type=offline`, `include_granted_scopes=true`, the drive and sign-in scopes, `login_hint` and `prompt=consent`; only the state's hash is stored, for 600 s | S012-AC03 |
| Callback, single use | The grant is stored as ciphertext with its scopes, under an opaque ID; the same state again answers `state_invalid` | S012-AC03 |
| Restart, expiry | A second manager on the same store accepts the state; after 601 s it is refused | S012-AC03 |
| Another account, no drive | Another account, an unverified email and a grant without `drive` each store nothing, and the grant Google made is revoked | S012-AC03; 06's page 24, finding 8 |
| Keep the stored token | A later consent without a refresh token keeps the stored one and asks no `prompt=consent` | 05's refinement 2 |
| Consent needed | No token stored and none returned answers `consent_needed`, and the next start asks `prompt=consent` | 05's refinement 2 |
| Malformed state | Empty, short, overlong or missing states are refused | |
| Logs | No refresh token, access token or email reaches a log | S012-AC03 |
| Construction | A client and an `https://` or local redirect are required | |
| Constrained start | `openid` and `drive.file` only, no `include_granted_scopes`, no `login_hint`; the state keeps the Google claim and no email | S013-AC26; 05's page 43 |
| No single claim | A missing, empty or malformed claim answers `account_mismatch` before any state is written | 05's page 43 |
| Subject | The grant is stored only when the ID token's `sub` equals the start's claim, in `proof_credentials`, and `observe` gets booleans | S013-AC26, AC29 |
| Recorded subject | A missing or different recorded subject is reported (`None`, `False`) and never decides | 05's page 43 |
| Another account | Another subject answers `account_mismatch`, stores nothing and revokes nothing | S013-AC29; 05's page 43 (reverses finding 8 for a mismatch) |
| Account first | An answer from another account that also holds full drive answers `account_mismatch`, not `scope_refused` | 05's page 43 |
| Full drive | An answer still holding full drive answers `scope_refused`, stores nothing and is not revoked | S013-AC07; page 48 |
| No drive.file | `scope_missing`, decided from the scopes Google returned; nothing stored or revoked | S013-AC26; 05's page 43 |
| Always consent | By subject, the start asks `prompt=consent` with `access_type=offline` even with a stored grant | finding 9; 05's page 43 |
| Replace | A new refresh token replaces the stored one, and neither is revoked | 05's page 43 |
| No refresh token | `consent_needed`; nothing stored or revoked, and a stored grant stays as it was | finding 9; 05's page 43 |
| Revoke rule | A drive.file grant LifeBuckets won't keep (a store failure, `not_invited`) is revoked only when the member holds no stored grant; `allow` gets no email | 05's page 43 |
| Own grant | A refusal for the member's own account never revokes the grant already stored | finding 8 |
| One state | A new start replaces the member's earlier state and no one else's | 05's page 43 |
| Sweep | The member's expired states of both formats go; others wait for their own next request | 05's page 43 |
