# OAuth manager tests

[Source: test_gwi_oauth.py](test_gwi_oauth.py) checks [the OAuth manager](../gwi/oauth.md) against `SimulatedComponent`, with a clock the tests move. No live Google call happens.

| Test | Shows | Criteria |
| --- | --- | --- |
| Start | The URL is Google's web-server flow, with `access_type=offline`, `include_granted_scopes=true`, the drive and sign-in scopes, `login_hint` and `prompt=consent`; only the state's hash is stored, for 600 s | S012-AC03 |
| Callback, single use | The grant is stored as ciphertext with its scopes, under an opaque ID; the same state again answers `state_invalid` | S012-AC03 |
| Restart, expiry | A second manager on the same store accepts the state; after 601 s it is refused | S012-AC03 |
| Another account, no drive | Another account, an unverified email and a grant without `drive` each store nothing | S012-AC03 |
| Keep the stored token | A later consent without a refresh token keeps the stored one and asks no `prompt=consent` | 05's refinement 2 |
| Consent needed | No token stored and none returned answers `consent_needed`, and the next start asks `prompt=consent` | 05's refinement 2 |
| Malformed state | Empty, short, overlong or missing states are refused | |
| Logs | No refresh token, access token or email reaches a log | S012-AC03 |
| Construction | A client and an `https://` or local redirect are required | |
| Constrained start | `openid` and `drive.file` only, no `include_granted_scopes`, no `login_hint` | S013-AC26 |
| Subject | The grant is stored only when the ID token's `sub` equals the Firebase user's Google subject, in `proof_credentials` | S013-AC26, AC29 |
| Another account | Another subject, or none, answers `account_mismatch` and stores nothing | S013-AC29 |
| Full drive | An answer still holding full drive is revoked and refused | S013-AC07 |
| No drive.file | `scope_missing` | S013-AC26 |
