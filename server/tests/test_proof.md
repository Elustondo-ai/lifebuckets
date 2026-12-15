# Proof endpoint tests

[Source: test_proof.py](test_proof.py) runs [the proof endpoint](../proof.md) end to end in a local run, through its routes, against `SimulatedProofDrive` and the simulated Google. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Flag and project | No flag, no runner; production refuses the flag; dev needs every setting and the static-page redirect | S013-AC24 |
| Who | Only the listed uids; no token is 401 | S013-AC24 |
| Consent | Through the static page, tied to the signed-in account; another Google account is `account_mismatch`; two scopes only | S013-AC26, AC29 |
| A to F | The binding, A, B, C1, C5, D3, D4, D6, E2, F1, F2, F3 and F5 pass; D4's account makes its folder and D4b's Sheet is refused with `storageQuotaExceeded`; no log line holds an email, file ID or token | S013-AC25, AC27 to AC30; 06's D4b |
| D4b finding | A Sheet the account manages to make is recorded as a finding and kept, never trashed by the step | 06's D4b; 00, 15 Dec |
| F4 and F6 | Each other link refused by its check; each withheld piece refuses; the lowered scan limit answers `folder_too_large`; overlap both ways; T2's root moved under T1's is `folder_nested` for T2 and skipped by T1's discovery, then moved back | S013-AC29, AC30 |
| G | A second grant kept apart; revoking the first stops its refreshes; unsharing stops the account; G3 run after G1 keeps its result although the root now refuses, with `folder_unshared` as its reason | S013-AC31; 06's day 2 |
| Always consent | The proof's start asks `prompt=consent` even after a grant is stored, and never `include_granted_scopes`; after G3 the ended first grant is no longer reported, and the next start asks consent | finding 9; 05's page 43 |
| T19 | Unnamed items report `named: false`; with no direct share neither item opens or is listed; shared with the account, both open and the folder reads inherited access off; in both cases neither is in T1's items, so the step passes | 06's page 29; 05's pages 44 and 45 |
| G after a revoke | With the member's grant ended, G6 and G4 keep their maps with every member entry false, each member call is a row with reason `grant_ended`, and G3 gives `grant_ended` as the reason it created nothing | 06's page 27, day 2 |
| C6 and C3 | With C1 failing, a cut run resumes and places; the app-made folder and its files | S013-AC28 |
| Peak | Calls in any 60 seconds per identity | 06's F7 |
| No merged grants | No consent URL, first, second or later, asks `include_granted_scopes` | S013-AC07 |
| Local folders | A local run builds 06's folders for an account, which then bind | |
| C4 | C4b copies the adopted tracker and every kept item compares yes; a mismatch marks the new file without deleting or switching; C4c's import gets the About tab it lacked, and a failed About write still leaves the mismatch marked; C4d answers not built | S013-AC05, Q9; 06's page 24, finding 6 |
| Subject check | The status and one log line report, as booleans only, whether the start's claim equals the `sub` and the recorded subject; no subject or email reaches a log | 05's page 43; finding 2 |
| Expired states | A proof request deletes the member's expired consent states and no one else's | 05's page 43 |
| Deployed start | Without a single Google identity claim the start answers 403 `account_mismatch` and writes no state; with one, the state keeps it and no email | 05's page 43 |
| Identity claim | `google_identity` takes only a single non-empty `google.com` entry; the verifier reads it from `verify_id_token` without `check_revoked` | 05's page 43 |
| Rows A to D | Every pass rule of page 19: A's nine items, nothing private; B's edits keep the owner and make no copy; C1 owned by T1 and reached; C5, D1, D4 and D5 recorded; D3 pass; D4b refused; D6 finds D's items. A to D4b leave the standing tree as found; D5 changes only Existing Doc's parent | 06's page 19; 04's page 25 |
| Rows E | E1 to E3 pass with no browser; E2's token is minted on the server with exactly `openid` and `drive.file` | 06's page 20 |
| Rows F1 and F2 | Both identities are refused with 404 `notFound`; the tree is unchanged | 06's page 20 |
| Rows G | G1 stops the account and reads `folder_unshared`; G2 and G4 are recorded; G5's refresh reads `ended`, so unshared and revoked are told apart; after G6 nothing is reachable, each member call a `grant_ended` row; only the two shares changed | 06's page 23 |

## Every row on simulated Google (04's option 1; 07's page 54, step 1b)

Each pass rule of 06's pages 19, 20, 22, 23 and 26 is an assertion here, run on every commit. The simulated member, like the deployed one, takes a token from its stored grant first, so an ended grant refuses it. Pablo's LB013 tree is a standing fixture (04's page 25): a row leaves it as found, except D5, F3, F6, G1 and G2, whose change is asserted exactly. Agent runs never count as acceptance.

| Row (06's page) | Test |
| --- | --- |
| Consent, account check, two scopes | Consent |
| Binding and F4, F6 | A to F; F4 and F6 |
| A, B, C1, C5, D1, D3, D4, D4b, D5, D6 (19) | Rows A to D; A to F; D4b finding |
| C4b, C4c (26) | C4 |
| C6, C3 (22) | C6 and C3 |
| E1 to E3 (20) | Rows E; A to F |
| F1, F2 (20) | Rows F1 and F2; A to F |
| F3, F5 (20) | A to F |
| F7 (20) | Peak |
| G1 to G6 (23) | Rows G; G; G after a revoke |
| T19 (29) | T19 |
