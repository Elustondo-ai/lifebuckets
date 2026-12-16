# SPRINT-013: trust boundaries, and the root-folder rules for two identities

This page is deliverable 7, the security and trust-boundary diagram. It also covers §9.2 to §9.4: tenant isolation, root-folder enforcement and consequential operations. [Page 30](30-sprint-012-root-boundary-and-risk.md)'s boundary carries over; this page says what changes when one service account reaches every user's folder.

**Status.** ASFG-05, planning only, 13 December 2026. Experiment F proves the negative cases.

```mermaid
flowchart LR
    subgraph user["Controlled by the user, in Google"]
        sh["Folder sharing"]
        cs["OAuth consent: drive.file"]
        dr["The user's Drive"]
    end
    subgraph ours["LifeBuckets, trusted"]
        be["Cloud Run backend:<br/>binding, router, boundary"]
        st[("Firestore and KMS")]
    end
    br["Browser: untrusted"] -->|"Firebase ID token"| be
    be --> st
    be -->|"integration account"| sh --> dr
    be -->|"user grant"| cs --> dr
    be -->|"owner-only assistant"| oa["OpenAI: external"]
    classDef ext fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class oa,br ext
```

*Figure: Google enforces sharing and consent; LifeBuckets enforces which user's folder a request may touch.*

## The boundaries

- **The user and Google.** Sharing and consent are independent controls the user can inspect and revoke in Google, outside LifeBuckets (the PDF's page 2).
- **The browser and the backend.** The browser is untrusted. It sends a Firebase ID token and a request, never a credential or an identity choice.
- **Between tenants, inside the backend.** One integration account can reach every member's folder, so Google cannot keep members apart. Every request resolves the member's bound folder from Firestore by uid, and nothing outside it is touched. A folder ID that the client supplies is only a choice among that member's own files. The integration account never lists or searches its "shared with me", because anyone can share a folder with it; it reaches folders only through a bound ID.
- **The backend and its stores.** Only the runtime identity reads Firestore and uses KMS. The integration account has no Firestore or KMS role.

## Root-folder enforcement, now seen by the service account

- **Ancestry** is checked with the service account, which sees the shared tree. Parents are walked up to the member's bound root, at most 20 levels, failing closed. A walk that meets another member's registered root first refuses the file, and discovery skips such subfolders. That keeps nested registrations apart in both directions (page 42's `folder_nested`).
- **The root is the boundary, not Drive ownership.** An unregistered item another member placed in the root, such as phase 1's "T2 Inside" (06's row 19), is in the member's map: the member shared the root with that person and can open it in Drive. LifeBuckets never shows or stores its owner's name or email, and never changes its sharing. Items the integration account owns are flagged instead (T18). Ownership is compared by `owners(permissionId)` only, and no walk asks for `lastModifyingUser`, `sharingUser` or permissions with names. The same commitments cover every file in the folder, whoever owns it. The privacy policy and the Connect screen say LifeBuckets reads files other people put there, and may send their content to OpenAI when the member uses the assistant. Whether the assistant skips files the member doesn't own is Pablo's product choice.
- **Limited-access folders.** In My Drive an owner can turn off inherited access on a folder (`inheritedPermissionsDisabled`), and then only its owner and direct sharees can open it (Google's limited-access guide). Our account could still reach it through a direct share while the member can't, which would leak it to the member. So the walk skips such a folder, and everything under it, unless the member owns it, as with another member's root (T19). Google doesn't say whether the parent's owner keeps access, so 05 assumes not.
- **Shortcuts:** both the shortcut and its target must be inside the root.
- **Moved files:** ancestry is checked again at each operation, never cached across requests. A file moved out is refused with 403 `outside_root`.
- **Explicit file IDs and destinations** must pass the same check, whichever client acts. A file is not trusted just because the user's `drive.file` grant can reach it.
- **External sharing changes:** a share removed or narrowed is seen on the next call, as `folder_unshared`. A folder shared with "anyone with the link" gets a warning (page 42).
- **Fail safe:** when ancestry or binding cannot be established, the answer is a refusal, never a wider retry. Registration refuses overlap in both directions (page 42), and every later operation checks isolation again, so a folder moved after registration cannot open another member's files.

## Consequential operations

As page 30 says, nothing is deleted, trashed, re-shared or re-owned. The Editor role lets the integration account do all of those, but no code path in the component calls them. A Close copy that fails its check is kept and marked (page 27). Moving a file stays off unless experiment D shows a safe move inside the root and Pablo authorizes it. Agents get no credentials and no write path (§9.4).
