# SPRINT-013 hybrid access proof: follow-up steps if C1 fails

These steps run only if C1 on [page 19](19-sprint-013-experiments-a-to-d.md) fails, that is, if `drive.file` can't create in the folder registered by its pasted URL. They gather the evidence for the options Pablo then chooses from on [page 21](21-sprint-013-proof-gate-and-options.md); none of them is the baseline Pablo set. They run in this order: C6, then C3. Pablo ruled out the Google Picker and any Google token in the browser (07's page 46), so there is no Picker step. 05 agreed the expected behaviour (page 40). Names and evidence rules are on [page 18](18-sprint-013-hybrid-proof-setup.md).

```mermaid
flowchart TB
    f["C1 fails"] --> c6["C6 create then place:<br/>My Drive root, share,<br/>the SA moves it in"]
    c6 --> c3["C3 app-made folder:<br/>the token makes it, adds<br/>the share, T1 drags files in"]
    c3 --> p["Evidence and options<br/>to Pablo (page 21)"]
    classDef unk fill:#fef3c7,stroke:#b45309,color:#1f2937
    class c6,c3 unk
```

*Figure: The follow-up steps, in run order. C6 keeps the folder Pablo's user chose; C3 replaces it with one LifeBuckets makes, and needs no Drive view at all.*

## C6. Create, then place (Pablo's question A1; 05 page 40)
- **Setup:** C1 has failed. T1's token and the SA are as in C.
- **Steps:**
  - T1's token creates a Doc and a Sheet with no parent, so they land at the root of T1's My Drive, and the SA asks for them.
  - T1's token shares each with the SA as Editor (`permissions.create`, with no email).
  - T1's token and the SA each read the files' `canMoveItemWithinDrive`, `canAddMyDriveParent` and `canRemoveMyDriveParent`, and the SA reads LB013-root's `canAddChildren`.
  - The SA moves both into LB013-root (`files.update` with `addParents` and `removeParents`). If the SA is refused, T1's token tries the move itself. The same runs for Nested.
  - Afterwards, T1's token deletes the direct share it added, whether or not the move worked, and the SA tries the files again through the folder.
- **Evidence:**
  - each status, and the exact error for any refusal;
  - both identities' capabilities against the outcome;
  - how long each file sat outside the root, and the check refusing it there;
  - the owner and every permission afterwards, and where a file was left if its move failed.
- **Pass (05's rule and Pablo's Q12 conditions):**
  - each file's exact ID is tracked from the create, and it is moved at once;
  - its final folder, owner (T1) and permissions are checked, with no direct share left for the SA;
  - success is reported only once it is in place, and the check accepts it;
  - one run is cut off after the create, and the next run finds that exact file by its tracked ID and finishes or reports it, leaving no orphan;
  - the log shows nothing outside the folder discovered, read or changed.
- **The exception it needs:** the share, the move and deleting the share are on 05 page 30's closed list. Pablo accepted them on 13 December (Q12), for new LifeBuckets files only, if the experiments show they are needed.
- **Failure means:** a non-owner Editor can't move a file out of its owner's My Drive root, so create-then-place is out, and C3 is the remaining option.

## C3. The app-made folder, with no Drive view at all
- **Setup:** C1 has failed. T1 has a set called "To drag", outside every shared folder: Drag Doc, Drag Sheet, and Drag folder, which holds Drag sub with Drag file inside it.
- **Steps:**
  - T1's token creates "LB013-app-root" in My Drive and adds the SA as Editor (`permissions.create`); if that is refused, T1 shares it by hand. The token then creates a Doc and a Sheet inside it.
  - **A for this option:** T1 drags the "To drag" items in and makes "Made sub" there in Drive. The SA then lists the whole tree, Drag file included.
  - **D for this option:** the token tries to create in Drag folder and in Made sub. It also makes its own subfolder, with a Sheet inside.
  - **F for this option:** T1 tries to drag in "Shared to t1", which T2 owns, and T2 submits LB013-app-root.
- **Evidence:** the statuses, the owner of every item, everything the SA lists, and whether `permissions.create` works under `drive.file`.
- **Pass:** the token creates the folder, its files and its own subfolder, all owned by T1. The SA sees every dragged item, including Drag file. T2's submission is refused. The creates in Drag folder and Made sub are recorded, and they are expected to fail (*inferred*). For "Shared to t1", Drive's answer, what the SA then sees and the check's verdict are recorded, and 05 sets the rule for items T1 doesn't own.
- **Failure means:** if the token can't create the folder, this option is out. If only the share fails, step 2 stays a manual share.
