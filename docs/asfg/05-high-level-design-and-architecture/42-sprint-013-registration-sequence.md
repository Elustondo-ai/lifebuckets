# SPRINT-013: the registration sequence, four steps

This page is deliverable 5: the default registration of assignment §5, in four steps. Register and local mode stay as SPRINT-012 built them ([page 25](25-sprint-012-membership-and-local-store.md)). This sequence replaces "Connect Google Drive" for allowlisted accounts.

**Status.** ASFG-05, planning only, 13 December 2026. The steps marked C and D depend on 06's experiments. 08 owns the screens and copy.

```mermaid
sequenceDiagram
    actor U as User
    participant P as Page
    participant S as Backend
    participant G as Google
    U->>G: 1 create or choose a folder in Drive
    U->>G: 2 share it with the integration account, as Editor
    U->>P: 3 paste the folder link
    P->>S: POST /api/drive/folder {link}
    S->>G: as the service account: folder, owner, sharing
    S-->>P: folder name, checks passed, or the failed check
    U->>P: 4 authorize file creation
    P->>G: consent to drive.file (web-server flow)
    G->>S: code, by the callback page's POST (ADR-15)
    S->>G: find or create the tracker (C, D)
    S-->>P: connected, open the folder in Drive
```

*Figure: The user acts in Google twice, sharing and consent, and LifeBuckets checks both before it registers anything.*

## What the backend checks at step 3: Pablo's five checks (ADR-12)

- **The link names a folder.** It extracts the ID and confirms the type is a Drive folder, not a file or a shortcut. Otherwise: 400 `not_folder_link` for text that is no Drive folder link, or 422 `not_a_folder` with `reason` `file` or `shortcut`. A shared-drive folder passes here and fails the owner check with `not_folder_owner`, since it has no owner.
- **It exists and our account can reach it.** Otherwise: 409 `folder_not_shared`, and the page shows step 2 again with the account's address.
- **Our account has effective editing capabilities.** The folder's `capabilities` as the account sees them, such as `canEdit` and `canAddChildren`, not only its role. Otherwise: 409 `folder_not_editable`.
- **The owner is the signed-in Google identity, compared in one namespace only.** Pablo asks that Firebase UIDs, Google subject IDs and Drive permission IDs never be treated as interchangeable. So no emails are compared, and both sides are Drive permission IDs taken from Google. The integration account reads the owner's permission ID at this step. The check completes after step 4, against the user's `permissionId` from `about.get` on their `drive.file` token, and the binding is final only then (experiment F). Page 47 confirms that `about.get` accepts `drive.file` and that a user's permission ID is the same across all files. LifeBuckets asks only for `user/permissionId`, compares the IDs for equality only, stores the ID only in the binding record, and deletes it at Close account. The account reads only `mimeType`, `capabilities(canEdit,canAddChildren)`, `owners(permissionId)` and, for the general-access warning, `permissions(type)`. Otherwise: 403 `not_folder_owner`, and only folders the user owns pass.
- **It is bound to no one else.** Step 3 checks that no binding exists. The provisional claim is made when step 4's consent starts, and it expires after 15 minutes, so nobody who merely knows a folder ID can block it. After the owner check, one transaction makes it final: `folders/{folderId}` holding the uid and regId. A folder bound to another user answers 409 `folder_in_use`. As 09 found, an Editor of someone else's folder owns the subfolders they make there, so the check also walks up the parents as the integration account. A folder inside another member's registered folder answers 409 `folder_nested`. The walk stops where the account loses sight, which is always above any registered root, since roots are shared with it. The reverse direction is checked too, as Pablo requires: the account scans the new folder's subfolders by parent and compares them with the registered roots. Containing another member's root answers 409 `folder_contains_other`. A tree too large to scan, beyond 1,000 folders, fails closed with 409 `folder_too_large`.
- **The disclosure comes before the share step**, not only before consent, because the service account reads user data too (page 47). A shared-drive folder has no owner, so it can never pass; the copy should say so.
- **Its general access is restricted.** If anyone with the link can open it, the page warns and asks the user to restrict it. 05 recommends a warning, not a block; Pablo may choose to block.

## Step 4 and completion

- **Consent** is the web-server flow of page 29, asking only `drive.file` and `openid`, with `account_mismatch` if the consenting account differs, judged by Google subject IDs (page 43). If experiment C1 shows that `drive.file` cannot create in the registered folder, the evidence and options go back to Pablo (decision a). No Drive tree and no browser token appear in this flow.
- **Find or create the tracker.** The service account looks among the root's direct children for a valid tracker (page 26's discovery). If there is none, the user's OAuth client creates "LifeBuckets" in the root and the service account reads it back (C). A tracker outside the root is never read (Pablo's Q9b): the user moves or copies it in first. Pablo chose Q9 option A: LifeBuckets then offers to migrate it into a new tracker it creates, keeping formulas and formatting, and validates the result before switching ([page 49](49-sprint-013-adopted-tracker-migration.md)), never with a Picker. Its Close copies are then native, and its daily reads and writes use the member's own Sheets quota (page 41). 09 sizes the offer screen and its confirmation at half a day to a day on top of T6.
- **Register.** One transaction records the folder, tracker, account and grant on the membership, and sets the state to `linked`. The page then opens the folder in Drive.
- **Idempotent.** Created files carry `appProperties` with the regId and role, and the folder binding is one document. A retry finds both and creates nothing twice. A step that fails leaves earlier steps in place, and the page resumes at the failed one.
- **Allowlist.** Steps 3 and 4 still require an allowlist entry (page 30). The invitation is matched by email, which is used only there and for display, and the entry is then tied to the uid and the Google subject. Anyone may stay in local mode.
