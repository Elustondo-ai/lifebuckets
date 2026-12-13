# SPRINT-013: the integration component and its credential routing

This page is deliverable 4, the hybrid component diagram, with §4.4's routing as a fixed table. It extends SPRINT-012's Google Workspace Integration (`server/gwi/`: `oauth`, `credentials`, `drive`, `sheets`, `docs`, `audit`) with a second identity. ADR-13 is on [page 40](40-sprint-013-proposed-adrs.md).

**Status.** ASFG-05, planning only, 13 December 2026. Rows marked with an experiment letter are unproven until 06 runs it.

```mermaid
flowchart LR
    r["Routes and assistant:<br/>name an operation and a file"] --> gwi
    subgraph gwi["Google Workspace Integration, inside Cloud Run"]
        rt["Router: operation to identity"] --> bd["Boundary: root, shortcuts,<br/>closed operation list"]
        bd --> sa["Service-account client:<br/>impersonated, no keys"]
        bd --> ua["User OAuth client:<br/>drive.file, KMS-stored token"]
        sa --> au["Audit"]
        ua --> au
    end
    sa -->|"shared root, as Editor"| d["The user's Drive"]
    ua -->|"files created by<br/>LifeBuckets or picked"| d
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class rt,bd,sa,ua,au ours
```

*Figure: Callers name an operation, never an identity. The boundary checks run before either client calls Google.*

## Routing: which identity does what

| Operation | Identity | Notes |
| --- | --- | --- |
| Read a folder's owner, capabilities and sharing, for binding | Service account | Page 42's owner check |
| List and discover descendants of the root | Service account | By parent only; inherited sharing (A) |
| Read and write the tracker LifeBuckets created, including its schema check | User OAuth | The member's own file, under the member's own `drive.file` grant, so the integration account never touches the tracker. As a benefit, Sheets counts each member separately (11's page 28). Setup's header read of a found Sheet uses the account |
| Read other existing Docs and Sheets | Service account | Files the user or another app made, and an adopted tracker that was never moved (A) |
| Update another existing Sheet; append to a Doc | Service account | The user stays the owner (B); kept rare because of the shared quota |
| Create the tracker, a Close copy target, a snapshot, a report | User OAuth | Owned by the user; parent is the root or a subfolder (C, D) |
| Native copy at Close (`files.copy`) | User OAuth | Needs `drive.file` access to the source, which a tracker LifeBuckets created has. For an adopted tracker it is a question for 06 (C). Page 42 lists the options |
| Create a subfolder | User OAuth, if `drive.file` allows it inside the root | Unproven (D); never the service account, whose folders would belong to LifeBuckets, not the user |
| Move a file | None by default | Consequential; only if D shows a safe move inside the root, and with explicit authorization |
| Delete, trash, change sharing or ownership | None | Page 30's closed list stays |
| Revoke at Disconnect or Close account | User OAuth (revoke endpoint) | The service account's share: page 43 |

**Order within one request:** the boundary walk runs first, as the integration account, and only a file that passes reaches the member's grant. So a revoked grant stops the tracker at once with `grant_ended`, while a removed share shows as `folder_unshared` at the next walk (09's note).

## Reusable beyond the tracker (Pablo's A3, aligned with 09's [page 18](../09-build-and-test-cycle/18-sprint-013-a3-generic-integration.md))

**Close to generic** (`server/gwi/`): creating any file type with tags, copying, Sheets values, `batchUpdate` and metadata, the boundary check, the audit and credentials. New tabs and charts already pass; only deleting tabs and inserting, deleting or moving rows and columns are refused, a tracker rule (S012-AC08) applied to every Sheet. **Partly generic:** finding by tag works within one folder only, and Docs can only append, up to 1000 characters.

**Tracker-specific:** `Principal.tracker_id` and `check(allow_tracker)` for D3 inside `gwi`. Above it: `drive_setup` (names, starter, discovery), `day_copy` (the Close copy and its checks), `tracker.resolve` (one tracker per member), and the membership's fixed `rootId`, `historyId` and `trackerId`.

**05's view on candidate 4.** Keep the seam in the backlog, as Pablo asked, but let candidate 4 shape two things at little or no cost while it reopens `MemberDrive`:
- record new artifact IDs in a registry shape (kind, file ID, folder, schema), instead of adding more fixed fields like `trackerId`;
- give router operations kind-neutral names.

Docs writes, cross-folder find and general snapshots stay future work (09's 3–5 days). Two guardrails: kind-neutral names never open new operation classes, since page 30's closed list still applies; and any future artifact that needs another Google API, such as Calendar, has its scope checked first, because a sensitive scope brings verification back.

## What changes from SPRINT-012

- **Two clients, one router.** `credentials` keeps the user's refresh token. A new service-account client gets short-lived tokens through the IAM Credentials API, using the runtime identity's Token Creator role on the integration account, and stores none.
- **The boundary moves to the service account's view.** Ancestry walks, shortcut checks and owner checks use the service account, which sees the whole shared root. The user client acts only on files that pass them.
- **The Docs adapter keeps read and append** (page 30). It now runs as the service account for files LifeBuckets did not create.
- **The assistant still holds no credentials.** It reads through the router, which allows reads only (pages 23 and 29).
