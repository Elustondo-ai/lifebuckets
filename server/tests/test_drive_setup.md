# Drive setup tests

[Source: test_drive_setup.py](test_drive_setup.py) drives [Connect Google Drive](../drive_setup.md) through the real app with the simulated Google, an in-memory links database and the simulated tracker. The local tracker is the starter with an open day and two colored squares.

| Test | Shows | Criteria |
| --- | --- | --- |
| Allowlist | An account off the list gets `not_invited` at connect and setup; nothing is stored or created and it stays local | S012-AC03 |
| Callback | A denial, another account and a grant without drive each store nothing; then a real consent stores the grant | S012-AC03 |
| Removed before the callback | An account taken off the list mid-consent stores nothing | S012-AC03 |
| Folder browser | My Drive folders by name, top level and inside a folder | S012-AC03 |
| Setup | History and the tracker are made in the root, owned by the user and tagged; the tracker has the starter's tabs and the local values, fingerprint for fingerprint, and the schema version; the member is `linked` with the IDs; a second setup creates nothing | S012-AC04 |
| Interrupted | A switch that fails leaves local mode; the retry reuses its tagged tracker and History, with no second Sheet | S012-AC04 |
| Found trackers | Offered with `choose_tracker` (a non-tracker Sheet isn't); choosing one writes no local work into it and reuses the History folder found | S012-AC04 |
| Verification | A failed check keeps local mode | S012-AC04 |
| Root | A shared-drive folder, a Doc, another account's folder and the `root` alias are refused | S012-AC04 |
| Snapshots | Five interrupted after two, then resumed, give exactly five files with distinct snapshot IDs in History, named as a close copy is | S012-AC04 |
| Pace | The 11th snapshot in a minute answers 429 | S012-AC04 |
| Disconnect, Reconnect | A refused revoke changes nothing; then the grant goes, the member stays `linked` with its IDs, no Drive write happens, and the folder browser answers `grant_ended` with reason `disconnected`; another account can't reconnect; the same one resumes the recorded root and tracker | S012-AC19, AC03 |
| D3 | A migrated member's folder step makes no tracker, records the linked one as outside the root, and leaves it unmoved and unchanged | S012-AC06 |
| Starter | Only a member reads it; it holds the Daily header and the LifeBuckets labels | S012-AC02 |
| Malformed local tracker | Missing, empty, non-scalar or overlong cells are refused and the member stays local | S012-AC04 |
