# 09: SPRINT-013, A3: is the Google layer generic beyond the tracker?

Planning only. 09 read the code at e7eb7f9 on 13 December 2026 to answer Pablo's A3 ([07 page 46](../07-planning/46-sprint-013-pablos-decisions.md)) from the code; 05 answers it from the architecture. It changes no scope.

```mermaid
flowchart TB
    subgraph tracker["Tracker-specific, above the Google layer"]
        setup["drive_setup.py<br/>names, starter, discovery"]
        close["day_copy.py<br/>Close copy, fingerprint"]
        resolve["tracker.resolve<br/>one tracker per member"]
    end
    subgraph gwi["server/gwi: mostly generic"]
        drive["MemberDrive<br/>create, list, find, copy, tag"]
        sheets["MemberSheets<br/>values, batchUpdate, metadata"]
        docs["MemberDocs<br/>read, append only"]
    end
    seam["Possible seam, not planned<br/>artifact registry and kinds"] -.-> gwi
    tracker --> gwi
```
*Figure: the tracker is baked in one layer above `server/gwi/`. A registry seam would let other artifacts use the same layer.*

## Generic today
| Capability | Where | Generic for other artifacts? |
| --- | --- | --- |
| Create | `MemberDrive.create` | Yes. Any type (Sheet, Doc, folder, converted upload) into any folder inside the root, tagged `lifebuckets=<regId>` plus the caller's own properties, such as `role`. |
| Read, update | `MemberSheets`, `MemberDocs` | Sheets, mostly: new tabs and charts pass through batchUpdate, but the tracker's structure rule (below) applies to every Sheet. Docs, only partly: `docs.append` adds at most 1000 characters at the end, with no create-with-content and no section replace. |
| Find | `children(parent, prop=…)`, `find(name, mime)` | Partly. Tag filters work within one folder; the walk across subfolders matches name and type, not tags. |
| Copy | `MemberDrive.copy` | Yes as a call: any file inside, to any folder inside. Under the hybrid model it works only on files the member's grant reaches ([page 16](16-sprint-013-feasibility-code-and-risks.md), risk 4). |
| Boundary, audit, credentials | `check`, `AuditManager`, `CredentialManager` | Yes. None of them knows a file's content or kind. |

## Where the tracker is baked in
- **Inside `server/gwi/`, four spots** (05's page 41 found the last two). `Principal.tracker_id` and `check(allow_tracker=True)` carry the D3 exception, which ends with D3. `MemberSheets.schema` and `set_schema` hard-code `lifebuckets.schema`; `metadata(key)` beneath them is generic. `batch_update` refuses removing tabs and inserting, deleting or moving rows and columns on every Sheet, the tracker's S012-AC08 rule. `MemberSheets.inflight` is the tracker lock's map.
- **Names and discovery.** `drive_setup.py` fixes "LifeBuckets", "History", the starter xlsx, `_is_tracker` (the Daily header) and choose-tracker. Setup looks only at the root's direct children.
- **The Close copy.** `day_copy.py` copies and fingerprints the Daily and LifeBuckets ranges, and snapshots do the same. The copy-then-verify pattern is general; each check is tracker-shaped.
- **Routing and records.** `tracker.resolve` builds one `MemberSheets` for the member's one tracker. Membership holds `rootId`, `historyId` and `trackerId`, and nothing records any other artifact.

## A generic seam, sized but not planned (S under a day, M 1–2 days)
| Piece | Size | Already in SPRINT-013? |
| --- | --- | --- |
| An artifact registry in Firestore: kind, file ID, folder, creator, schema | M | Mostly: page 16's risk 3 already moves lookups to Firestore IDs |
| A `MemberWorkspace` facade: create, find, read and update by kind; the tracker becomes one kind | M | No |
| Docs: create with content and replace a marked section, two new operations in the closed list | M | No |
| `find` by tag across subfolders; `ensure_folder` for a kind's folder, once experiment D answers | S | No |
| Generic metadata; the structure rule as a tracker-kind policy; the lock map out of `MemberSheets`; the D3 exception removed with D3 | S | Partly, with migration |
| A snapshot of any artifact: native copy when the grant reaches the source, else create and fill by type | M | The Sheet case, inside candidate 6 |
| Simulator depth for Docs writes | S | No |

**Together: L to XL, about 5–8 days; beyond what SPRINT-013 already plans, about 3–5 days (L).** It is cheapest alongside candidate 4, which already reopens `MemberDrive`; later it reopens the same code and tests.
**Answer to A3:** at the Drive level the Google layer is close to generic. The tracker lives one layer up, and Docs is the thin spot.
