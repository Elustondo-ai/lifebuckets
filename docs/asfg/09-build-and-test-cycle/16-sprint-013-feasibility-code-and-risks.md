# 09: SPRINT-013 feasibility, page 1 of 2: what the hybrid model does to the code

Planning only. 09 read the code at e7eb7f9 on 13 December 2026. Nothing ran against Google and nothing changed.
The routing builds on `server/gwi/`. `server/provider.py` isn't part of it (last row of the table).

```mermaid
flowchart LR
    routes["Routes and tracker.resolve<br/>reused"] --> md["MemberDrive<br/>routing per operation: changed"]
    md -->|"walks, discovery, files LB did not make"| sa["Integration account token<br/>IAM, no key: new"]
    md -->|"create, and the tracker's reads and writes"| user["Credential manager<br/>drive.file token: reused"]
    sa --> google["Drive, Sheets, Docs"]
    user --> google
    md --> audit["Audit<br/>names the identity: changed"]
```
*Figure: boundary walks and discovery run as the integration account. The member's drive.file grant creates files and carries the tracker's reads and writes (05 page 41, after 11's quota finding).*

| Code | Verdict | What changes |
| --- | --- | --- |
| `gwi/__init__.py` | Reused | HttpClient, errors and logging stay. Add the drive.file scope. The hybrid flow asks for drive.file, openid and email. |
| `gwi/oauth.py` | Changed, S | Code flow, state and account check stay. Ask for drive.file with `include_granted_scopes=false`. The callback refuses, and revokes, any answer that still holds full drive. The F5 clean redirect fits here. |
| `gwi/credentials.py` | Reused | KMS, refresh and revoke stay. Default scope drive.file. Each grant records which flow it belongs to. |
| new `gwi/integration.py` | New, M | The integration account's token. The runtime identity calls IAM Credentials `generateAccessToken`, caches the token under an hour, one account per environment. google-auth 2.58.0 is already locked: no new dependency. 11 grants Token Creator on that account only. |
| `gwi/drive.py` | Changed, L | The root walk, shortcut rule, closed list and `find` stay, run as the integration account. New: routing per operation, the folder-link check (a folder, not trashed, not in a shared drive, editable, owned by the signed-in account) and a unique folder claim. `FolderBrowser` serves only the legacy flow. `drive.copy` moves to the member's grant (05's page 41) and works only on a tracker LifeBuckets made or was given (risk 4). |
| `gwi/sheets.py`, `gwi/docs.py` | Changed, S | Every call already passes `drive.check`; the token then comes from the member's grant for files LifeBuckets made, and from the account for the rest. `lifebuckets.schema` is DOCUMENT metadata, so both identities see it. |
| `gwi/audit.py` | Changed, S | Each record and log line names the identity. |
| `gwi/simulated.py` | Changed, L | Two identities. The account sees only shared folders. drive.file sees only files the app made or was given. The account can't create. Unsharing and revoking are separate. Each experiment result becomes a rule here. |
| `drive_setup.py`, `day_copy.py`, `membership.py` | Changed, M each | Setup takes a link instead of the browser. The member's grant creates the tracker and History; the account fills them. Close day keeps the native copy where it can; an adopted tracker needs "member creates an empty Sheet, account fills and verifies it". A state between "shared" and "authorized", plus the folder claim. |
| `server/provider.py` | Unchanged | It is the AI boundary (ask, chat, dictation), with no Google credential or identity. Only later personal-context work (§12–13) reaches it. |

## Main risks, highest first
1. **drive.file and an existing folder (experiments C, D).** If drive.file can't create in a folder the app didn't make or get through the Picker, Steps 3–4 change. Either a Picker, which needs a browser token (against S012-AC03 and the build check's `PICKER` and `GOOGLE_API_KEY` rule), or LifeBuckets makes the folder. Candidates 5 and 6 wait on this.
2. **One account reaches every member's folder.** A bug in the root check becomes a read across members. The tested walk carries over. The folder claim, the owner check and negative tests for each identity are required.
3. **appProperties may not cross identities.** Google keeps them private to the requesting app; whether the account sees what the member's grant wrote is unverified. Today History, snapshots and close records are found by them. 09 recommends Firestore IDs instead, and asks 06 to add this to experiment C.
4. **The account has no storage quota** (assignment §4.3; experiment C confirms). Anything it would create or copy fails. The member's grant copies only files LifeBuckets made or was given, so an adopted tracker needs the fill path, and Close day and snapshot uploads are retested.
5. **D3 ends.** Neither identity reaches a tracker outside the folder. The three dev members must move their tracker in or start a new one, as part of migration.
6. **Silent scope retention.** An earlier full-drive grant stays until revoked, and `include_granted_scopes=true` folds it into new tokens. Revoke the legacy grant first; the callback refuses full drive.
7. **Shared rate limits.** Sheets allows 60 calls a minute per user, and the account is one user for every member. 05's page 41 sends the tracker's reads and writes through each member's grant; the project-wide 300 a minute still binds everyone (05 page 45).
8. **Unsharing shows up late.** It is seen only at the next call. The member needs a clear "folder access ended" state that fails closed.
9. **Leaving the folder at Disconnect** needs a permission call the closed list forbids. Either the account removes only its own access, from Disconnect code only, or the member unshares with guidance. A decision for 05.
10. **Simulator drift.** The tests are only as true as `gwi/simulated.py`, so each experiment result becomes a simulator rule and a test.
