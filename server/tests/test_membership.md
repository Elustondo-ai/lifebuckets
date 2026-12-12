# Membership tests

[Source: test_membership.py](test_membership.py) checks [membership and Register](../membership.md) through the real FastAPI app with an in-memory links database, the simulated tracker and a fake verifier.

| Test | Shows | Criteria |
| --- | --- | --- |
| Sign-in alone | `GET /api/registration` answers `none` and writes no member | S012-AC01 |
| Register | One local membership; the same key returns the same regId; another key answers `already_registered` with the state; the key is stored only as a hash | S012-AC01 |
| Bad keys | Short, long or non-text keys register nothing | |
| Anyone locally | An account off the allowlist registers; once listed (any case), `driveAllowed` is true | S012-AC01, AC03 |
| Restart | A second app on the same store finds the membership | S012-AC01 |
| The guard | Without a membership every tracker route answers `not_registered` before any Google call; a missing or old regId answers `membership_changed`; a local member has no link | S012-AC01 |
| Linked, no folder | A migrated member keeps reading their tracker through the link | S012-AC06 |
| Two accounts | Each sees only its own registration, and one's regId is refused for the other | S012-AC01 |
| Former link | The marker shows `formerLink` until registering removes it | 05's page 25 |
| Local facts | Content-free, with the first start kept; any other field is refused | S012-AC02 |
| Ask route | Refuses a stranger with `not_registered` and a local member with `local_mode` | S012-AC02 |
| Migration | Only approved links become `linked_no_folder` members with an allowlist entry; members are left alone; others are skipped, or retired to a date-only marker; the report holds no email | 05's page 25 |
