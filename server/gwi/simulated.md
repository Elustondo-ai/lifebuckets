# Simulated links database and Google

[Source: simulated.py](simulated.py) lets the integration component and the routes run with no live call: in Python tests, and in local and browser runs with the simulated tracker.

| Name | Stands in for |
| --- | --- |
| `MemoryDocs` | The links database: `get`, `put`, `add`, `delete`, `where(field, value)`, and `transact(work)`, which runs `work(tx)` under a lock and restores the data on any failure, as a Firestore transaction would |
| `SimulatedGoogle(sheets)` | Google's token endpoints (`exchange`, `refresh`, `revoke`, `verify_id_token`), Drive (`get`, `list`, `create`, with an uploaded xlsx read into tabs, `copy`, `update`), Sheets (the tracker's calls plus developer metadata, kept in a `SimulatedTracker`), Docs (`text`, `append`) and Cloud KMS (`encrypt`, `decrypt`, bound to the AAD) |
| `SimulatedComponent(sheets, project, clock, docs, redirect_uri, authorize_url)` | The whole component wired as the server wires it, on the given `docs` so the membership shares it; local runs set `authorize_url` to the test-only consent stand-in `/api/drive/simulated/consent`: credentials, OAuth, audit, and `drive`, `sheets`, `documents` and `browser` per member, plus `connect(uid, reg_id, email)` that runs the consent end to end |
| `SimulatedComponent.use_flow(flow)` | `constrained` gives SPRINT-013's flow: `drive.file` by Google subject, and the integration account. The simulated Drive then holds each token to what phase 1 saw on real Google: the account reaches only what is shared with it (`owner_shares`) and owns no files; a `drive.file` grant opens only what LifeBuckets made, yet may create in the member's own folder |

- **Accounts** are emails, each with a My Drive root `root:{email}`, which the `root` alias names. A token reaches only its own account's files, as a grant does under the `drive` scope.
- **Helpers for tests:** `add_folder`, `add_sheet`, `add_doc`, `add_shortcut`, `add_shared_drive_folder` and `issue_code(email, scopes, refresh, verified)`.
- **Failures on demand,** through `fail`: `invalid_grant`, `revoke_refused`, `create_refused`, `copy_refused` and `copy_differs`, a copy whose values no longer match.
- **A tracker made before folders existed**, a file of the `SimulatedTracker` alone, appears in Drive at the top of its owner's My Drive.
- `calls` records each call by kind and file ID, never content.

**SPRINT-013.** Simulated ID tokens carry `sub` (`subject_for(email)`, stable and never the email), `aud` and `iss`. `SimulatedProofDrive` is Drive as phase 1's proof meets it: the integration account reaches a file only under a folder shared with it, sees only parents it reaches, edits only under a writer share and owns no file (`storageQuotaExceeded`), though it can make a folder under a writer share and own it, as 06's D4 showed on dev; a folder with `inheritedPermissionsDisabled` (Google's limited access) stops the share inherited from above, so only a direct share on it reaches it and what is under it, and every folder reports the field; a member's drive.file grant reaches only files the app made with it. `drive_file_parents` chooses experiment C1's unknown: `any` lets the grant create in a folder the member owns, `app` only in one the app made. `identity(who)` gives the calls the proof makes, recorded by kind and item name.
