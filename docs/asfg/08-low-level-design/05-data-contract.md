# Stored data contract: profile and hierarchy rows

LifeBuckets stores each owner's map in Cloud Firestore as one small document per row, never as one large hierarchy document. The client reads all of an owner's rows at once and groups them in memory.
This page states each field as the code actually writes and checks it. It replaces the field list in the September data contract proposal, `docs/05-high-level-architecture/data-model.md` at commit `5737a9b`, which included fields that nothing uses.

```mermaid
flowchart LR
    subgraph row["Each row document in luckets"]
        used["ownerId, itemId, kind, category, bucket,<br/>subBucket, subSubBucket, name, sortOrder,<br/>status, actionDay, actionStatusDay, description"]
        unused["currentFocus, updatedAt"]
        ver["schemaVersion"]
    end
    init["initialize-owner.mjs<br/>real owner"] --> used
    seed["seed.mjs<br/>emulator fixtures"] --> used
    seed --> unused
    init --> ver
    seed --> ver
    used --> client["makeView<br/>app/data/model.ts"]
    classDef idle fill:#fef3c7,stroke:#b45309,color:#1f2937
    class unused,ver idle
```

*Figure: Who writes each field and who reads it. Amber fields are written but never read by the client; production rows do not have `currentFocus` or `updatedAt` at all.*

## Hierarchy row (`luckets` collection)

| Field | Contract as enforced by the client |
| --- | --- |
| document ID | `{ownerId}-{code}` in both scripts. The client uses it as the stable row key, including for local edits. |
| `ownerId` | Must equal the signed-in user's ID; otherwise the map shows an error. The rules enforce the same. |
| `itemId` | Non-empty code such as `C` or `C1`; unique among the owner's rows. |
| `kind` | `category` or `lucket`. |
| `category` | Non-empty path such as "C — Work"; unique among category rows. Luckets join their category by exact match. |
| `bucket` | Empty on a category row; required on a lucket row, such as "C1 Work-Plan". |
| `subBucket`, `subSubBucket` | Optional and unused. A deeper level requires every level above it. |
| `name` | Non-empty display name. |
| `sortOrder` | Finite number. Rows sort by `sortOrder`, then by `itemId`. |
| `status` | Condition: one of five colors, or null for "not recorded". Any other value displays as unknown. |
| `actionDay` | Null or a valid `YYYY-MM-DD` date; any other value is an error. |
| `actionStatusDay` | Action color for `actionDay`, with the same values as `status`. Shown only when `actionDay` equals the open day. |
| `description` | Optional text shown under the lucket name. |
| `schemaVersion` | 1. Written by both scripts, not read. |
| `currentFocus`, `updatedAt` | In the old proposal and the fixtures only. **Proposed:** drop them from the contract until a feature needs them. |

## Profile (`users/{uid}`)

`openDay` is a valid `YYYY-MM-DD` date or absent; an invalid value is an error, and absence means "no open day". The client never creates or advances it.
Owner set-up writes `schemaVersion: 1`. Fixture profiles carry `fixture: true`, which shows a "Sample data" note.

## Rules carried over

- Dates are calendar strings: the client checks them at noon UTC and formats them in UTC, so no time zone can change the day.
- The action fields describe the current view only, not a history. Date-keyed history and conflict rules (OD-05) come before any server write.
- A future write must change only the intended field and never overwrite another day's action on reconnect.
- Renaming or moving a branch must update every denormalized path. No rename feature exists yet.
