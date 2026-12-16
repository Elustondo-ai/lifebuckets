# Checking the folder and allowing file creation: steps 3 and 4, and the finish

Step 3 checks the folder the user shared, and each problem gets its own words and one way forward. Step 4 asks Google for the narrow file permission. Then LifeBuckets confirms the folder is the user's, finds or makes the tracker, moves the work, and says Connected. Retrying any part never makes a second tracker or folder. Steps 1 and 2 are on [page 34](34-connect-your-folder-four-steps.md).

**Status.** New on 13 December 2026 for SPRINT-013 planning, with page 34's sources. Pablo authorized SPRINT-013 to start on 13 December (page 46). These are proposed screens: not reviewed, and not built. **Confirmed by Pablo** on 13 December ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the pasted folder URL, and five checks run entirely on the backend as the integration account. The folder exists and is accessible; it's a Drive folder; the account has effective editing capabilities; its owner is the signed-in Google identity; and no other LifeBuckets user has registered it. Having the URL, or the account's access, never proves ownership. Everything else is **Proposed** by GUI Specs or **Open**. Routes and codes are 05's, from its [page 42](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md); the gaps are marked "for 05". The finish reuses [page 28](28-connect-a-folder.md), which stays dev's baseline until experiments A to G pass.

```mermaid
flowchart LR
    l["Pasted folder URL"] --> f{"A Drive folder, not<br/>a file or shortcut?"}
    f -->|no| e1["not_a_folder"]
    f --> v{"Exists, and our<br/>account reaches it?"}
    v -->|no| e2["folder_not_shared:<br/>step 2 again"]
    v --> c{"Effective editing<br/>capabilities?"}
    c -->|no| e3["folder_not_editable"]
    c --> o{"Owner is the signed-in<br/>identity? Shared drives fail"}
    o -->|no| e4["not_folder_owner"]
    o --> b{"Registered to<br/>no other user?"}
    b -->|no| e5["folder_in_use,<br/>folder_nested"]
    b --> ok["Bound once the owner<br/>check is final"]
```

*Figure: Pablo's five checks, all on the backend. If Google hides the owner's email, the owner check finishes after step 4, by permission ID, and the folder is bound only then (05's ADR-12; experiment F decides which path works).*

## Step 3, Enter your folder link

The heading is "3. Enter your folder link". Under it: "Only a folder you own, in your own My Drive, can be connected. In Google Drive, copy your folder's link and paste it here. LifeBuckets confirms the folder is yours once you allow file creation in step 4." Then a text field labelled "Folder link", and **Check folder**, 44 px. It sends `POST /api/drive/folder` with the link. Step 3 checks only that no binding exists, so `folder_in_use` shows here if the folder is already bound to another account. The 15-minute claim is made when step 4 starts; if someone else claimed the folder meanwhile, the same text shows then, and it reveals nothing (05's page 42). On a refusal the field keeps the link, selected, so the next paste replaces it. Check again reruns only the failed check, and passed checks stay passed (03's US08).

| Outcome | Code | Exact text | Button |
| --- | --- | --- | --- |
| Not a Drive folder link | 400 `not_folder_link`, for 05 | That isn't a Google Drive folder link. A folder link looks like drive.google.com/drive/folders/… | **Check folder** |
| A file | 422 `not_a_folder`, reason `file` (reasons for 05) | That link opens a file, not a folder. Copy the link of the folder instead. | **Check folder** |
| A shortcut | reason `shortcut` | That link opens a shortcut. Open the folder itself in Google Drive and copy its link. | **Check folder** |
| In the trash | `folder_trashed`, for 05 | That folder is in your Google Drive trash. Restore it, or choose another folder. | **Check again** |
| Not shared, or not visible yet | 409 `folder_not_shared` | LifeBuckets can't see that folder yet. Check that you shared it with {integration address} as an Editor. Sharing can take a moment to arrive. | **Check again**, with step 2's address and Copy shown again (05). Google answers alike for a folder that isn't shared and one that doesn't exist, so the text covers both, and never calls a late share a failure (US08) |
| Shared, but not to edit | 409 `folder_not_editable` | LifeBuckets can see {folder} but can't edit it or add files to it. Share it with {integration address} as an Editor, not a Viewer, then check again. | **Check again**, with the address and Copy |
| Another account owns it, or it's in a shared drive | 403 `not_folder_owner` | This folder belongs to another Google account, or it's in a shared drive. Use a folder you own in your own My Drive. | **Check folder**. Shown here, or after step 4 when the owner check finishes there. A shared-drive folder has no owner, so it always lands here (05). The owner is never named |
| Registered to another LifeBuckets user, inside such a folder, or holding one | 409 `folder_in_use`, `folder_nested` or `folder_contains_other` | That folder can't be connected to this account. Choose another folder. | **Check folder**. One text for all three, so it reveals nothing about the other account |
| Too many folders inside to check | 409 `folder_too_large` | {folder} has more than 1,000 folders inside it, too many for LifeBuckets to check. Choose a folder with fewer inside, such as a new one just for LifeBuckets. | **Check folder**. The server checks every folder inside for another member's folder, and refuses past 1,000 (05) |
| Anyone with the link can open it | `folder_public`, for 05 | Anyone with the link can open {folder}, and so your tracker. Change general access to Restricted, then check again. | **Check again** · Connect anyway. The warning is drawn as the default (05 recommends it); a block, with no Connect anyway, is **Open for Pablo** |
| Google didn't answer | 502 `drive_unavailable`, for 05 | Google Drive didn't answer. Check again in a moment. | **Check again** |
| Offline | – | Checking needs a connection. | Check folder disabled |
| Found | 200 | "{folder} · Owned by you · LifeBuckets can edit" once the owner check is done; until then "{folder} · LifeBuckets can edit" | **Next**, and step 3 shows ✓. "Use another folder" reopens the field |

## Step 4, Allow file creation

The heading is "4. Allow file creation". Our explanation, in our own words: "Next, Google asks you to let LifeBuckets create files. With it, LifeBuckets can make documents and spreadsheets, such as your tracker and each day's saved copy, and put them in {folder}, and keep working on them. They belong to you. On its own, it gives LifeBuckets no access to your other Drive files." The buttons are **Allow file creation** and Back. Google's approval runs through LifeBuckets' server, Google's web-server flow, as on page 28, asking only `drive.file` and the sign-in scopes (05). No Drive tree and no Google token reach the browser: Pablo ruled out Google's Picker and browser tokens on 13 December (page 46), and S012-AC03 stays. This page never quotes Google's consent wording: §6 records the wording Pablo expects, and experiment C and 11's evidence check the live screen. Whether `drive.file` can create files directly in the registered folder is experiment C1's question. If it can't, the server may make a new LifeBuckets file and then place it in the folder (Q12, experiment C6), with no screen of its own; a step shows ✓ only once the file is in place. The gate's other option, the app-made folder, is on [page 36](36-why-both-permissions-and-recovery.md).

**Google's own screens**, described generically as on page 28: the account choice, then Google's request for the limited permission, in Google's words. 05's [page 47](../../05-high-level-design-and-architecture/47-sprint-013-verification-readiness.md) finds that Google shows its unverified-app screen only for sensitive or restricted scopes, so page 28's row 4a is drawn out. It stays **Open**: 11's two consent screenshots are tasks inside the sprint, and 11 will say when they're taken (11's [page 28](../../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md)).

| Approval outcome, kept from page 28 | Exact text | Buttons |
| --- | --- | --- |
| The pop-up was blocked | Your browser blocked Google's window. Allow pop-ups for LifeBuckets, then try again. | **Allow file creation** |
| Cancelled or denied, `denied` | File creation isn't allowed yet, and nothing changed. If you stop here, you can start again later; nothing is kept for long. | **Allow file creation** · Not now. The folder's provisional claim lapses after 15 minutes (05) |
| The Google Drive box left unticked, `scope_missing` | File creation isn't allowed yet: the Google Drive box on Google's screen was left unticked. Tap Allow file creation, and this time tick the Google Drive box. Nothing changed. | **Allow file creation** · Not now. The server reads the scopes Google granted and stores nothing (US10). Twice after a revoke, the box was left unticked (06's [page 27](../../06-viable-proof-of-concept/27-sprint-013-phase-1-results-d-to-g.md), finding 12). The box is named in our words, never Google's |
| Another Google account, `account_mismatch` | You allowed file creation as a different Google account. LifeBuckets is signed in as {account}; allow it again with that account. | **Try again** · Not now |

## The finish

A progress list replaces the step, as on page 28, with ◷, ✓ and ✕. If the claim lapsed, more than 15 minutes after step 4 began, the server reruns the five checks first, and the list opens with "That took a while, so LifeBuckets checked {folder} again."; a failed check shows its step 3 text and goes back to step 3 (UI Model's page 27). If the owner check didn't finish at step 3, it runs first, as "Checking {folder} is yours": on success step 3's line gains "Owned by you"; on failure step 3's `not_folder_owner` text shows, with **Back to step 3**, and nothing was made. Then the folder is bound, and page 28's steps follow, from creating the History folder to uploading earlier days, with its failure texts. LifeBuckets first looks in the folder, through sharing, for a tracker and a History folder, and reuses a found History folder as page 28 does. A found tracker isn't used as it is: [page 37](37-move-into-a-new-tracker.md)'s offer, to move into a new tracker, replaces page 28's "Use this tracker" (**Confirmed by Pablo**, Q9, 07 page 46). A tracker LifeBuckets made before is reused, with nothing copied. The tracker LifeBuckets makes is created, read and written through the file permission, so it's the user's own file. Sharing is for finding things, and for files LifeBuckets didn't make (05's page 41). Whether the file permission can make the History folder is experiment D's question. **Connected:** "Your tracker is in Google Drive." with "Folder shared ✓ · File creation allowed ✓" (US06), **Open folder in Google Drive ↗**, **Open in Google Sheets ↗** and Continue. **Interrupted:** "Connecting your folder didn't finish. Your buckets are still in this browser. Continuing uses what was already made in {folder}, so you never get a second tracker or History folder." with **Continue setup** and Cancel setup. Every retry finds LifeBuckets' files by their tags, and never makes a second tracker or folder (US09).
