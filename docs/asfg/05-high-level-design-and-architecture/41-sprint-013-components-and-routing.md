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
| List and discover descendants of the root | Service account | By parent only; inherited sharing (A). Whoever owns an item, except another member's registered root or a limited folder the member doesn't own (page 44) |
| Read and write the tracker LifeBuckets created, including its schema check | User OAuth | The member's own file, under the member's own `drive.file` grant. The integration account writes it only once, when an adopted tracker's tabs are copied in before the switch ([page 49](49-sprint-013-adopted-tracker-migration.md)). As a benefit, Sheets counts each member separately (11's page 28). Setup's header read of a found Sheet uses the account |
| Read other existing Docs and Sheets | Service account | Files the user or another app made, including an adopted tracker inside the folder before its migration (A) |
| Update another existing Sheet; append to a Doc | Service account | The account keeps its full capability to read and modify authorized documents in the root, as Pablo requires; only the tracker LifeBuckets made uses the member's grant. The user stays the owner (B) |
| Create the tracker, a Close copy target, a snapshot, a report | User OAuth | Owned by the user; parent is the root or a subfolder (C, D) |
| Native copy at Close (`files.copy`) | User OAuth | Needs `drive.file` access to the source, which a tracker LifeBuckets created has. An adopted tracker is first migrated into a LifeBuckets-made one (page 49) |
| Create a subfolder | User OAuth, if `drive.file` allows it inside the root | Unproven (D); never the service account, whose folders would belong to LifeBuckets, not the user |
| Move a file | None by default | Consequential; only if D shows a safe move inside the root, and with explicit authorization |
| Delete, trash, change sharing or ownership | None | Page 30's closed list stays |
| Revoke at Disconnect or Close account | User OAuth (revoke endpoint) | The service account's share: page 43 |

**The integration account never creates or copies a Drive item.** Google allows it: in 06's D4 the account created a folder in T1's root and owns it, although Google's docs say service accounts own no files. An item the account owns inside a member's tree keeps its access after the member unshares the root, because the account owns it rather than being a sharee, and so does everything later placed inside it (T18). So its client has no `files.create` or `files.copy` path, a code test proves that, and its one copy is `copyTo` into a member-owned tracker (page 49), which creates no Drive item.

**Order within one request:** the boundary walk runs first, as the integration account, and only a file that passes reaches the member's grant. So a revoked grant stops the tracker at once with `grant_ended`, while a removed share shows as `folder_unshared` at the next walk (09's note).

## Reusable beyond the tracker (Pablo's A3, aligned with 09's [page 18](../09-build-and-test-cycle/18-sprint-013-a3-generic-integration.md))

**Close to generic** (`server/gwi/`): creating any file type with tags, copying, Sheets values, `batchUpdate` and metadata, the boundary check, the audit and credentials. New tabs and charts already pass; only deleting tabs and inserting, deleting or moving rows and columns are refused, a tracker rule (S012-AC08) applied to every Sheet. **Partly generic:** finding by tag works within one folder only, and Docs can only append, up to 1000 characters.

**Tracker-specific:** `Principal.tracker_id` inside `gwi`; the D3 `allow_tracker` exception goes, since nothing outside the folder is read (Pablo's Q9b). So does `tracker.resolve`'s older `linked_no_folder` path, which reads a shared tracker outside any folder through the runtime identity (`LIFEBUCKETS_TRACKER_SHARE_WITH`); it ends with T8's migration. A rollback that would read through that share is Q14, for Pablo; 05 agrees with local mode only. Above it: `drive_setup` (names, starter, discovery), `day_copy` (the Close copy and its checks), `tracker.resolve` (one tracker per member), and the membership's fixed `rootId`, `historyId` and `trackerId`.

**05's view on candidate 4.** Keep the seam in the backlog, as Pablo asked, but let candidate 4 shape two things at little or no cost while it reopens `MemberDrive`:
- record new artifact IDs in a registry shape (kind, file ID, folder, schema), instead of adding more fixed fields like `trackerId`;
- give router operations kind-neutral names.

Docs writes, cross-folder find and general snapshots stay future work (09's 3–5 days). Two guardrails: kind-neutral names never open new operation classes, since page 30's closed list still applies; and any future artifact that needs another Google API, such as Calendar, has its scope checked first, because a sensitive scope brings verification back.

## Quota: why the tracker uses the member's grant

The tracker is the member's own file, under their own grant. Google's Sheets limit is why that matters. Its [Sheets API usage limits](https://developers.google.com/workspace/sheets/api/limits) allow 60 reads and 60 writes a minute per user per project, and 300 a minute per project; 11 read these live values on lifebuckets-dev (its page 28). Google states that "API calls by a service account are considered to be using a single account", so the integration account would give every member one shared 60 a minute. The tracker, which is read and written all day, therefore uses each member's own grant, while the account keeps every other file in the root (Pablo's Q9 decision).

## What changes from SPRINT-012

- **Two clients, one router.** `credentials` keeps the user's refresh token. A new service-account client gets short-lived tokens through the IAM Credentials API, using the runtime identity's Token Creator role, and stores none. Ancestry, shortcut and owner checks use the service account; the user client acts only on files that pass them.
- **Docs read and append** run as the service account for files LifeBuckets did not create. **The assistant** still holds no credentials and reads only (pages 23 and 29).
- **Production refuses the constrained flow until Pablo's release** (15 December, asked by 09). His sprint rule is no production changes, so two checks are needed. The server refuses to start on lifebuckets-bd43d with `LIFEBUCKETS_DRIVE_FLOW=constrained`, as it does for the proof flag, so the previous revision keeps serving. The release script also refuses to set the flow for production. The integration account must also belong to the runtime's own project (ADR-11). Only a reviewed code change lifts the check, made at Pablo's release, and both checks read the same list of released projects. A setting can't lift it, because whoever sets the flow could set that too. 11's [page 34](../11-operational-reality-devops-and-user-acceptance/34-sprint-013-production-release-preconditions.md) names the change and what it needs first, with google-verification's items. SPRINT-012's legacy Connect stays as it is.
