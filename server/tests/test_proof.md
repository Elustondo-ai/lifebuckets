# Proof endpoint tests

[Source: test_proof.py](test_proof.py) runs [the proof endpoint](../proof.md) end to end in a local run, through its routes, against `SimulatedProofDrive` and the simulated Google. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Flag and project | No flag, no runner; production refuses the flag; dev needs every setting and the static-page redirect | S013-AC24 |
| Who | Only the listed uids; no token is 401 | S013-AC24 |
| Consent | Through the static page, tied to the signed-in account; another Google account is `account_mismatch`; two scopes only | S013-AC26, AC29 |
| A to F | The binding, A, B, C1, C5, D3, D4, D6, E2, F1, F2, F3 and F5 pass, and no log line holds an email, file ID or token | S013-AC25, AC27 to AC30 |
| F4 and F6 | Each other link refused by its check; each withheld piece refuses; overlap both ways | S013-AC29, AC30 |
| G | A second grant kept apart; revoking the first stops its refreshes; unsharing stops the account | S013-AC31 |
| C6 and C3 | With C1 failing, a cut run resumes and places; the app-made folder and its files | S013-AC28 |
| Peak | Calls in any 60 seconds per identity | 06's F7 |
| No merged grants | No consent URL, first, second or later, asks `include_granted_scopes` | S013-AC07 |
| Local folders | A local run builds 06's folders for an account, which then bind | |
| C4 | C4b copies the adopted tracker and every kept item compares yes; a mismatch marks the new file without deleting or switching; C4d answers not built | S013-AC05, Q9 |
