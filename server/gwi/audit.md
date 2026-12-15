# Audit manager

[Source: audit.py](audit.py) records every Google call a member's grant makes or refuses (05's ADR-05 and page 30).

| Field | Holds |
| --- | --- |
| `regId` | The membership the call was made for |
| `kind` | The operation, such as `drive.copy` or `docs.append`, or a refused one such as `drive.delete` |
| `fileId` | The file the call named |
| `outcome` | `ok`, or the refusal's code |
| `flagged` | True for `outside_root` and `operation_not_allowed` |
| `at` | The server's time |
| `identity` | `member` or `account`: whose token made the call (SPRINT-013's routing, S013-AC05); absent on a refusal made before any call |

- Records go to the links database's `audit` collection through `docs.add`, and each call also writes the log line `gwi kind=… outcome=…`, with `identity=…` and `flagged` when they apply. Neither carries a name, value, text, email or token.
- A store failure never blocks the call; the log line says `audit_unavailable`.
- `for_member(reg_id)` lists a member's records, for Close account to delete with the membership (05's page 25).

Tests: the boundary tests in [test_gwi_drive.md](../tests/test_gwi_drive.md) read the records.
