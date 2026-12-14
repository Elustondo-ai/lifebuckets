# Google Workspace Integration

This package is 05's ADR-05 component: the one place where LifeBuckets calls Google for a member. Every Drive, Sheets and Docs call on a member's files runs under that member's own grant, passes a closed list of operations, and stays inside the member's LifeBuckets root folder (05's pages 24, 29 and 30). It is named `gwi` so it never shadows the `google` libraries.

```mermaid
flowchart LR
    route["Routes in app.py,<br/>drive_setup.py, day_copy.py"] --> drive["MemberDrive<br/>boundary + closed list"]
    route --> sheets["MemberSheets"] & docs["MemberDocs"]
    sheets & docs --> drive
    drive --> cred["CredentialManager<br/>the only decrypt"]
    oauth["OAuthManager<br/>code flow"] --> cred
    cred --> kms["Cloud KMS"] & token["Google token endpoint"]
    drive & sheets & docs --> api["Drive, Sheets, Docs APIs"]
    drive & sheets & docs --> audit["AuditManager"]
```

*Figure: Routes reach Google only through the adapters; only the credential manager ever holds a refresh token in plaintext, and only during a call.*

| Module | Responsibility | Companion |
| --- | --- | --- |
| `__init__.py` | Scopes, MIME types, `GoogleError`, `GwiError`, `error_reason` and the `HttpClient` | This page |
| `oauth.py` | The web-server authorization-code flow, its single-use state, and storing the grant | [oauth.md](oauth.md) |
| `credentials.py` | KMS ciphertext per uid, access tokens in memory, revoke, and Google's token endpoints | [credentials.md](credentials.md) |
| `drive.py` | The root boundary, the closed list of operations, and the server-side folder browser | [drive.md](drive.md) |
| `sheets.py` | A member's spreadsheets, offering the calls the tracker code makes, and the schema metadata | [sheets.md](sheets.md) |
| `docs.py` | Read a Doc and append text, for S012-AC18 | [docs.md](docs.md) |
| `audit.py` | One record per call: kind, file ID and outcome, never content | [audit.md](audit.md) |
| `simulated.py` | The in-memory links database and a simulated Google for tests and local runs | [simulated.md](simulated.md) |
| `integration.py` | SPRINT-013: the integration account's short-lived token, by impersonation, with no key | [integration.md](integration.md) |
| `folders.py` | SPRINT-013: binding a folder by its pasted link (Pablo's five checks) and the root guard on every later operation | [folders.md](folders.md) |
| `placement.py` | SPRINT-013, Q12: create then place, used only if experiment C6 needs it | [placement.md](placement.md) |
| `sheet_copy.py` | SPRINT-013, Q9: the adopted tracker's copy and its comparison | [sheet_copy.md](sheet_copy.md) |

**No new Python package.** The task table expected a Cloud KMS client library. `KmsCipher` calls KMS's REST API through `google-auth`'s authorized session instead, which the server already uses, so `pyproject.toml` and `requirements.lock` are unchanged and nothing new is downloaded.

**What only dev can show** (05's pages 27 and 29, S012-AC16): the code exchange in Cloud Run, a refresh token stored as KMS ciphertext, the folder browser and shortcut targets under the real `drive` scope, and a Doc appended that LifeBuckets neither made nor picked. The simulation proves LifeBuckets' own rules; Google's behavior is Pablo's live test.

Tests: `server/tests/test_gwi_oauth.py`, `test_gwi_credentials.py`, `test_gwi_drive.py`, `test_gwi_sheets.py`, `test_gwi_docs.py`, and SPRINT-013's `test_gwi_integration.py`, `test_gwi_folders.py` and `test_gwi_placement.py`.
