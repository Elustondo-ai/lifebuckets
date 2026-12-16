# Folder binding and root guard

[Source: folders.py](folders.py) binds a member's folder by its pasted link and keeps every later operation inside it (Pablo's Q2 and Q1, 13 December 2026; 05's pages 30, 42 and 43). It runs as the integration account, and uses the member's own drive.file grant only for `about.get`.

```mermaid
flowchart LR
    link["Pasted link"] --> parse["A Drive folder link?"]
    parse --> reach["The account reaches it"] --> folder["A My Drive folder"]
    folder --> edit["canEdit and canAddChildren"] --> owner["Owner permission ID equals<br/>the member's own"]
    owner --> free["Not registered, not under or<br/>above another member's root"] --> claim["One transaction:<br/>proof_roots"]
```

*Figure: The five checks in order. Missing evidence at any step refuses.*

| Interface | Contract |
| --- | --- |
| `parse_folder_link(text)` | The ID in `https://drive.google.com/drive/[u/N/]folders/<id>` or `…/open?id=<id>`, else None. |
| `FolderChecks.bind(uid, reg_id, link, account, member, withhold, scan_limit)` | Registers the folder or raises `FolderRefused` with its code and which checks passed, as yes or no: `folder_link_invalid`, `folder_unreachable`, `not_a_folder`, `folder_not_editable`, `owner_unverified`, `folder_not_owned`, `folder_claimed`, `folder_nested`, `folder_contains_other`, `folder_too_large`, `registry_unavailable`, `google_unavailable`. Ownership compares Drive permission IDs only, never an email. `withhold` (`folder`, `capabilities`, `owner`, `member`, `scan`) drops one piece of evidence for 06's F4. The subfolder scan stops at `scan_limit` folders (200) and refuses. |
| `FolderChecks.shared(link, account, withhold)` | The first checks alone, as the account, before the member approves anything: a folder link, reachable, a My Drive folder, editable. It registers nothing |
| `DriveIdentity(api, token)` | One identity's client for these checks over the Drive adapter: the integration account's, or the member's own |
| `FOLDERS` | The product's registered folders, `folders/{folderId}`, apart from the proof's `proof_roots`. Close account deletes the member's |
| `Registry` | `proof_roots/{folderId}` with the uid and regId, a hash of the name and a hash of the owner's permission ID (`owner_hash`, never the ID): `active()`, `owner_of`, `root_of`, `record`, `claim` (replaces the member's earlier root), `mark_unshared`, `set_aside`, `release`. |
| `RootGuard.root(uid, account)` | The member's root, again: still reachable (`folder_unshared`) and not under another member's root (`folder_nested`). A root found unshared is marked; once it is reachable again, the five checks run again as the account before access resumes (05's page 43): a folder, not trashed or in a shared drive (`not_a_folder`); editable (`folder_not_editable`); the same single owner by the recorded hash (`folder_not_owned`, or `owner_unverified` when none was recorded, so a new bind is needed); not claimed, nested or containing another member's root. The mark clears only when all pass. |
| `RootGuard.inside(uid, root, file_id, account, known)` | Refuses an ID outside the member's tenant map before any Google call, then needs the parent chain to reach the root without crossing another member's root, and a shortcut's target inside too: else `outside_root`. |
| `RootGuard.discover(uid, root, account)` | The tenant map: every item below the root, by parent, skipping another member's root and what is under it. It also skips (T19, 05's pages 44 and 45) any folder whose `inheritedPermissionsDisabled` is true and whose single owner isn't the member, with everything under it, even when the account opens it through a direct share. The member is the root's owner, read once as the account (`owners(permissionId)`); a folder without one readable owner is skipped too. The walk asks for `inheritedPermissionsDisabled` and `owners(permissionId)`, and never for `lastModifyingUser`, `sharingUser` or a permission's name or email. |

The clients are identity-bound: `get`, `children` and `about`, raising `GoogleError`. Tests: [test_gwi_folders.md](../tests/test_gwi_folders.md).
