# Create, then place tests

[Source: test_gwi_placement.py](test_gwi_placement.py) checks [create then place](../gwi/placement.md) against `SimulatedProofDrive` with C1 failing. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Placed | Owned by the member, in the target, no direct share left, root-checked; the answer names no ID | S013-AC28, Q12 |
| Cut and resumed | A run cut after the create is finished by the next by its tracked ID, with no second file | Q12 |
| Vanished | A tracked file that disappeared is reported and forgotten | Q12 |
| Move refused | Both identities refused: the share is still removed and the file's place is recorded | Q12 |
| Member moves | When the account is refused, the member's grant moves it | |
| Verified only | Success needs the root check's yes | Q12 |
