# Drive adapter tests

[Source: test_gwi_drive.py](test_gwi_drive.py) checks [the Drive adapter and folder browser](../gwi/drive.md) against a simulated My Drive holding a root folder with a subfolder, a Doc, a Sheet and two shortcuts, a folder outside it with the same Doc, a recorded tracker outside the root, and a shared-drive folder.

| Test | Shows | Criteria |
| --- | --- | --- |
| Inside and outside | A file inside is read; one outside answers `outside_root`, and the audit record holds only kind, file ID, outcome, time and the flag | S012-AC08 |
| Listings | Children go by parent; `find` walks the root only, and no listing names a folder outside it | S012-AC08, AC18 |
| Shortcuts | Followed only when the target is inside too | S012-AC08 |
| Destinations | Create and copy land inside, tagged with the regId; a destination or source outside creates nothing | S012-AC04, AC08 |
| Recorded tracker | The one file allowed outside, by ID, and only for its member | S012-AC06, AC08 |
| Closed list | Delete, trash, empty trash, permissions, ownership, revisions, Drive-wide search and move answer `operation_not_allowed`, flagged, with no method to carry them out | S012-AC08 |
| Fail closed | A shared drive, a trashed file and a chain deeper than 20 levels are outside | S012-AC08 |
| Rename | Only LifeBuckets' own files, such as a "(not verified)" copy | S012-AC05 |
| No root | With no root yet, every file is outside | S012-AC08 |
| Folder browser | My Drive folders by name only; a shared-drive folder or a Doc can't be browsed | S012-AC03 |
| Another account | Its files are never reached, and an account with no grant can't browse | S012-AC01 |
| Walk as the account | With an account, `get`, `children` and `find` run only with the account's token | S013-AC05; 05's page 41 |
| No account create | `create` (folder, Sheet, Doc) and `copy` carry only the member's token; every boundary walk before them is the account's | S013-AC05; 05's page 41; 07's page 54 |
| Tracker on the grant | A tracker LifeBuckets made is read on the member's grant; a Sheet the member made is read and written as the account | S013-AC05 |
| Existing Doc | Read and appended as the account | S013-AC05 |
| Audit identity | Each ok record names `account` or `member`; SPRINT-012's flow records `member` | S013-AC05 |
