# Folder binding and root guard tests

[Source: test_gwi_folders.py](test_gwi_folders.py) checks [the binding and the root guard](../gwi/folders.md) against `SimulatedProofDrive`, built like 06's test folders (page 18). No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Links | Only Drive folder links are accepted | S013-AC29 |
| Binding | The member's own editable folder binds, every check yes | S013-AC29 |
| Each refusal | Private, a Doc, a viewer share and another account's folder are each refused by their own check | S013-AC29 |
| Before any call | A non-folder link is refused with no Google call | S013-AC29 |
| Fail closed | Each withheld piece of evidence refuses | S013-AC29 |
| No email | An email without a permission ID is not evidence | S013-AC29 |
| Claimed, overlap, size | Another member's root, a folder inside one, a folder containing one, and a scan over the limit are refused | S013-AC30 |
| Replace | A member's new root replaces the earlier one | |
| Later operations | Discovery skips outside items; the tenant map refuses before any call; a shortcut's outside target is refused | S013-AC30 |
| Moved out, moved under | A file moved out is refused; a root moved under another member's root is refused and skipped | S013-AC30 |
| Unshared | An unshared root answers `folder_unshared` | S013-AC31 |
| T19, another person's limited folder | A limited-access folder T2 makes in T1's root, and its Doc, stay out of the tenant map with no direct share and with one, and the tenant map refuses the Doc | 05's pages 44 and 45; 06's page 29 |
| T19, the member's own | The member's own limited-access folder stays in the map | 05's page 44 |
| T19, no owner | A limited-access folder without one readable owner is skipped | 05's page 44 |
| Walk fields | The walk asks for `inheritedPermissionsDisabled` and `owners(permissionId)`, never `lastModifyingUser`, `sharingUser`, an email or a display name | 05's page 44 |
| Re-share | After `folder_unshared` the root is marked; a re-share passes the five checks again, with the overlap scan, and access resumes | 05's page 43; 07's page 54 |
| Re-share as viewer | Stays `folder_not_editable` and marked until shared as Editor | 05's page 43 |
| Re-share, other owner | Another owner is `folder_not_owned`; a registration with no recorded owner is `owner_unverified` | 05's page 43 |
| Re-share containing another root | `folder_contains_other` | 05's page 43 |
| Owner hash | The registry keeps a hash of the owner's permission ID, never the ID | 05's page 46 |
