# Drive adapter and folder browser

[Source: drive.py](drive.py) holds every Drive call a member's grant makes to the member's LifeBuckets root folder (05's page 30).

```mermaid
flowchart TB
    call["A call naming a file ID"] --> gate{"In the closed<br/>list?"}
    gate -- no --> nope["403 operation_not_allowed"]
    gate -- yes --> tr{"The recorded<br/>tracker?"}
    tr -- yes --> ok["Allowed"]
    tr -- no --> walk{"Parent chain reaches the root<br/>within 20 levels? My Drive,<br/>not trashed; a shortcut's<br/>target too"}
    walk -- yes --> ok
    walk -- "no, or any error" --> out["403 outside_root, flagged in the audit"]
```

*Figure: The boundary fails closed.*

| Name | Responsibility |
| --- | --- |
| `OPERATIONS` | The closed list: `drive.get`, `drive.list`, `drive.browse`, `drive.create`, `drive.copy`, `drive.properties`, `sheets.read`, `sheets.write`, `sheets.metadata`, `docs.read`, `docs.append` |
| `Principal(uid, reg_id, root_id, tracker_id, history_id)` | The member a call is for, with folders already known to be inside cached for the request |
| `GoogleDriveApi(http)` | Drive v3 over REST: `get`, `list` by parent (My Drive, `corpora=user`), `create` (with `media`, a multipart upload that Drive converts, such as the starter xlsx into a Sheet), `copy`, `update` |
| `MemberDrive(api, credentials, audit, principal, account=None)` | `check(op, file_id)` and `check_as`, which also gives the identity; `route(op, meta)`; `token()` (the member's grant) and `token_for(identity)`; `get`, `children(parent)`, `find(name, mime)` walking folders by parent, `create(name, mime, parent, props, media=None, media_mime=None)`, `copy(file, name, parent, props)`, `set_properties(file, props, name)`, and `perform(op)`, which refuses anything else |
| `FolderBrowser(api, credentials, audit)` | `folders(uid, reg_id, parent="root")`: My Drive folders by parent, `{id, name}` only, sorted by name; the one listing allowed before a root exists |

- **Inside** means the root itself, a file whose parent chain reaches it, or the tracker recorded for a D3 member, by ID. A shared drive, a trashed file, a file with several parents, a chain longer than 20 or any Google error is outside.
- **Shortcuts** pass only when both the shortcut and its target are inside. **Create and copy** need a destination folder inside, and tag what they make with `appProperties.lifebuckets` = the regId.
- **Renaming** is allowed only for a file LifeBuckets made (a failed copy gains "(not verified) "). There is no method for delete, trash, sharing, ownership, revisions or a Drive-wide search, and `perform` refuses them by name.

Tests: [test_gwi_drive.md](../tests/test_gwi_drive.md).

**SPRINT-013's routing (05's page 41; S013-AC05).** With `account`, an async source of the integration account's token, every boundary walk, `drive.get` and `drive.list` runs as the account, which reaches what the member shared. `drive.create` and `drive.copy` always run on the member's own drive.file grant, folders included, so the account makes nothing. The tracker or History LifeBuckets recorded, and any file tagged with the member's regId, are read, written and tagged on the member's grant; every other existing file in the root is read and changed as the account. Each audit record names the identity. Without `account`, SPRINT-012's flow uses the member's grant for everything.
