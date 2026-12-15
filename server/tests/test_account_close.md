# Close account tests

[Source: test_account_close.py](test_account_close.py) checks Close account ([membership.md](../membership.md)) through the real app, with a clock and a verifier whose sign-in time the tests set, the simulated Google and an in-memory links database.

| Test | Shows | Criteria |
| --- | --- | --- |
| Recent sign-in | A sign-in 301 s old answers `recent_sign_in_needed`; a fresh one gets a 300 s challenge stored only as a hash | S012-AC13 |
| Local member | Closes with no grant; signing in shows `none`; the old regId answers `not_registered`, then `membership_changed` after registering again | S012-AC01, AC13 |
| With a grant | Revoked at Google, then the grant record and the regId's close and audit records go, and another member's stay | S012-AC13 |
| Refused revoke | 502 `revoke_failed` deletes nothing; the same challenge works once Google accepts | S012-AC13 |
| Bad confirmations | An unknown challenge, a wrong text, an expired or replayed challenge, and another identity each change nothing; after a wrong text the right one still works | S012-AC13 |
| Linked tracker | The tracker and its share are untouched, the answer says it was shared, and the link record is gone | S012-AC13 |
| No membership | Neither step runs | S012-AC13 |
| Consent states | Close account deletes the member's pending consent states, both formats, and no one else's | 05's page 31 |
| Next request | An expired consent state of the member's goes at their next account request; a valid one stays until Close account | 05's page 43 |
