# SPRINT-013: the information lifecycle, and Drive versus Firestore

This page answers assignment §13 (information lifecycle and meaningful deletion) and §14 (Drive versus Firestore). It proposes the boundaries and future backlog items, and migrates nothing in this sprint. [Page 31](31-sprint-012-verifiable-by-design.md)'s data table is the starting point.

**Status.** ASFG-05, planning only, 13 December 2026. Not reviewed; nothing is built.

```mermaid
flowchart LR
    subgraph drive["Google Drive: the user's, durable, readable"]
        tr["Tracker, copies, snapshots"]
        cx["Future: context documents"]
    end
    subgraph fs["Firestore: application state"]
        mb["Membership, folder binding"]
        gr["Grant, KMS-encrypted"]
        op["Close records, audit"]
    end
    subgraph tmp["Short-lived copies"]
        mem["Server memory, per request"]
        brw["Browser cache and queue"]
        ai["OpenAI abuse logs, up to 30 days"]
    end
    drive -->|"read per request"| mem
    mem --> ai
```

*Figure: Durable user information lives in Drive. Everything else is application state or a short-lived copy.*

## Drive versus Firestore (§14)

| Information | System of record | Why, or the exception |
| --- | --- | --- |
| Tracker, reflections, check-in, outcomes | Drive (the tracker) | Already there since Sprint 006 |
| Day copies, snapshots, future reports and context documents | Drive | User-owned and readable (ADR-16) |
| Membership, regId, folder binding (with the owner's permission ID), allowlist | Firestore | Application identity and security state; the permission ID goes at Close account |
| Refresh tokens | Firestore, KMS-encrypted | Never in Drive or any user-readable document (§14) |
| Close records, audit records, callback state (with the Google subject ID, up to 10 minutes), challenges | Firestore | Operational; deleted at Close account (page 31) |
| Local-mode tracker and snapshots | The browser | Until Connect; D4 keeps them in the browser after that too |
| Assistant threads | Server memory, 30 minutes | Today's ChatKit store; no durable AI memory exists |

**Exceptions to keep visible:** the browser keeps copies of Drive data on trusted devices. Firestore keeps file IDs, which point into the user's Drive. The audit records name files without their contents.

## The information lifecycle (§13)

- **Today, nothing is derived and kept.** There are no embeddings, search indexes or durable AI memory. Each request reads Drive afresh, and the assistant sees only what the screen shows, per request. So a document the user edits or deletes in Drive changes LifeBuckets' view at the next read.
- **What can still outlive a deletion:**
  - the browser's saved copy and local snapshots, until the user clears them;
  - OpenAI's abuse-monitoring logs, up to 30 days;
  - Firestore file IDs and audit records, until Close account; and our account's access to the folder, until the user removes the share;
  - older Cloud Logging lines, which may hold OAuth codes until their retention ends; new lines hold neither codes nor content (ADR-15).
  The product must say so, as the PDF's page 5 promises.
- **When the user removes a file** that LifeBuckets uses, such as the tracker, the next read fails safely and the page asks the user to reconnect or choose again. Nothing is recreated silently from a cached copy.

## Future backlog, for when context documents and AI memory arrive

1. Change detection for the root, using Drive's changes feed or a re-read, so edits and deletions invalidate derived copies.
2. Provenance on every stored statement: user fact, user preference, AI summary, AI inference or uncertain. An inference never becomes a fact silently (§12).
3. Tombstones, so a removed item is not rebuilt from a cache, an index or an embedding.
4. A retention schedule for every derived store, before any embedding or index exists.
5. A "What LifeBuckets keeps" page in the app, generated from this table.
