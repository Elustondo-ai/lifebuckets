# Create, then place

[Source: placement.py](placement.py) is the one exception Pablo allowed on 13 December 2026 (Q12), for new LifeBuckets files only, if the experiments show it is needed to avoid the Picker (06's page 22, C6; 05's page 40).

| Step | What happens |
| --- | --- |
| Create | The member's grant creates the file with no parent, at the root of the member's My Drive, and its exact ID is recorded in `proof_items` at once. A run cut off here leaves the record. |
| Share | The grant shares the file with the integration account. |
| Move | The account moves it into the target; if refused, the grant tries. Both refused: the share is removed and the status is `move_failed`. |
| Unshare | The direct share is removed whatever happened. |
| Verify | The location, the owner (the member's permission ID) and no direct share left, then the root check. Only then is the status `placed`. |

`CreateThenPlace.run(...)` answers `placed`, `cut`, `move_failed`, `verify_failed`, `unshare_failed` or `orphan_missing`, with no ID. A later run resumes the recorded file by its tracked ID, never creating a second one, and forgets a file that has vanished. Nothing outside `server/gwi/` can share, move or unshare a file. Tests: [test_gwi_placement.md](../tests/test_gwi_placement.md).
