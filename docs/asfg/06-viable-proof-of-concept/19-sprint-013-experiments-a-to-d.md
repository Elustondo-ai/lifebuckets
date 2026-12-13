# SPRINT-013 hybrid access proof: experiments A to D

[Page 18](18-sprint-013-hybrid-proof-setup.md) has the folders, names and evidence rules. "The SA" is `lifebuckets-drive`, and "T1's token" is T1's `drive.file` access token from the real consent on deployed dev. Every step runs from the proof screen on deployed dev. These steps test Pablo's baseline: a folder T1 owns, registered by its pasted URL, with no Picker. The follow-up steps for the case where C1 fails are on [page 22](22-sprint-013-if-c1-fails.md). Every result is recorded, whether it passes or fails.

```mermaid
flowchart TB
    subgraph c["C: T1's token, in the registered LB013-root"]
        direction LR
        c1["C1 create a Doc<br/>and a Sheet"] ~~~ c4a["C4 copy Existing<br/>Sheet, T1's token"] ~~~ c4b["C4 the same copy,<br/>by the SA"]
        c5["C5 appProperties,<br/>across identities"]
    end
    subgraph d["D: nested folders"]
        direction LR
        d1["D1 create in<br/>Nested"] ~~~ d3["D3 new subfolder,<br/>T1's token"]
        d4["D4 new subfolder,<br/>by the SA"] ~~~ d5["D5 the SA moves<br/>a file into Nested"]
    end
    c --> d
    classDef no fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef unk fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef yes fill:#dcfce7,stroke:#15803d,color:#1f2937
    class c4b,d4 no
    class c1,c4a,c5,d1,d5 unk
    class d3 yes
```

*Figure: The attempts in C and D. Red is expected to fail and green to work, from Google's pages or inferred from them. Amber is unknown, and is the reason the gate exists. D3 is green only if C1 works.*

## A. Existing folder discovery (confirms documented behaviour)
- **Setup:** T1 makes page 18's folders, then shares LB013-root with the SA as Editor. After that, T1 adds Later file to Nested.
- **Steps:** the SA lists LB013-root's children down to Deep (`files.list` with a parent query). It reads Existing Doc with the Docs API, Existing Sheet with the Sheets API, and Independent file. It also reads LB013-root's owner (`owners`, with `emailAddress` and `permissionId`). Then it runs one `files.list` with no query.
- **Evidence:** the names found against the nine expected items; each read's status; whether the owner's email is present, as yes or no, never its value; and what the unfiltered list contains. That list should show every folder shared with the SA, both tenants', which is F's concern.
- **Pass:** all nine items are listed and read, Later file and Deep Sheet included, and nothing from LB013-private appears. The owner's email is only observed: the owner check uses permission IDs (F4).
- **Failure means:** sharing doesn't reach the SA as documented. The hybrid premise fails, so the run stops for Pablo.

## B. Existing file modification (confirms documented behaviour)
- **Setup:** A's tree.
- **Steps:** the SA adds a line to Existing Doc (Docs `batchUpdate`) and writes one cell in Existing Sheet (Sheets `values.update`). Before and after, it reads each file's owner (`owners[].permissionId`) and its revision count.
- **Evidence:** the statuses, a short hash of the owner's ID before and after, the revision counts, and Pablo's screenshots of the version history as T1, emails cropped.
- **Pass:** both edits succeed, the owner is unchanged, and no copy appears.
- **Failure means:** an SA with Editor access can't update user files. Updates would then need T1's token, which can't reach files LifeBuckets didn't create, so the run stops for Pablo.

## C. User-owned file creation (unknown; Pablo's question)
- **Setup:** T1 consents on the proof screen to `openid` and `drive.file` only, through the real callback, with offline access. Pablo screenshots the consent screen and records whether an "unverified app" screen appears. LB013-root is registered only by its pasted URL, so nothing is picked.
- **Steps:**
  - C1: T1's token creates a Doc and a Sheet in LB013-root (`files.create` with a parent). The SA then lists and edits them, as in B.
  - C4: T1's token copies Existing Sheet into LB013-root (`files.copy`), and the SA tries the same.
  - C5, for 09's risk 3: T1's token sets an `appProperties` key on a C1 file, and the SA reads it and queries for it. The SA sets one on another C1 file, and T1's token reads and queries it. If either side can't see the other's key, the same runs with public `properties`.
- **Evidence:** for each attempt, the status and error reason; `isAppAuthorized` and `canAddChildren` on LB013-root, as T1's token sees it; `ownedByMe` on each new file; the SA's list and edit statuses; what each side's reads and queries return; the screenshots.
- **Pass:** C1 creates both files, with `ownedByMe` true, and the SA then finds and edits them. C4 and C5 are recorded. Only T1's copy counts in C4: a copy by the SA is expected to fail, because an SA can't own files, and if it works it is still not acceptable, since T1 would not own it.
- **Failure means:** if C1 fails, `drive.file` can't create in a folder registered by URL, so Pablo's four steps can't work as decided. Page 22's follow-up steps then run, and the evidence goes back to him. If T1's copy fails, a native Close copy of an adopted tracker needs one of 05's two options (05 page 42). If `appProperties` don't cross identities, 09's lookups move to `properties` or to Firestore IDs, which 09 already recommends.

## D. Nested folders (unknown, except D4)
- **Setup:** C's grants, with nothing picked. T1 made Nested and Deep.
- **Steps:** D1: T1's token creates a Doc in Nested. D3: T1's token makes a subfolder, with a Sheet inside it, in LB013-root. D4: the SA tries to make a folder in LB013-root; it should fail, since an SA can't own files. D5: the SA reads `canMoveItemWithinDrive` on Existing Doc, then moves it into Nested (`files.update`, `addParents`/`removeParents`), and T1's token tries the same with a file it created. D6: the SA lists everything D1 to D5 made.
- **Evidence:** statuses and reasons; the owner of each new item; the move capability against the actual outcome; and whether the SA still reaches moved files.
- **Pass:** D3 works, T1 owns everything, and the SA reaches it all. D1 and D5 are recorded; they choose page 21's nested-folder option and don't block the gate.
- **Failure means:** if D3 fails while C1 passes, LifeBuckets can't make its own subfolders, such as History, so the run stops for Pablo. If D4 succeeds, its owner is recorded, but the SA still never creates anything, because T1 must own every file.
