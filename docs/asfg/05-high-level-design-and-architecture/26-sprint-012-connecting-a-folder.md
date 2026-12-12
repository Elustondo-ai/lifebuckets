# SPRINT-012: connecting a folder, and uploading earlier snapshots

This page covers R2 under D2, D3 and D6. A member chooses a LifeBuckets root folder in their own My Drive. LifeBuckets finds what is already inside it, moves their tracker there or keeps the one they have, and then uploads the day snapshots the browser kept. The principals, the full `drive` scope and the root-folder rule are on [page 24](24-sprint-012-user-owned-files.md).

**Status.** ASFG-05's design for SPRINT-012, 11 December 2026. Updated on 12 December for the full `drive` scope (ADR-04). Not reviewed; nothing is built. Google behavior marked **unverified** is listed on [page 27](27-sprint-012-close-into-a-copy.md) for Pablo's live test. Connect first checks the allowlist (page 30).

```mermaid
flowchart TB
    p["Folder browser:<br/>choose the root once"] --> d["List what is inside:<br/>a tracker, History"]
    d --> l{"State"}
    l -->|"local"| c["Adopt a found tracker, or<br/>create one from the local store"]
    l -->|"linked_no_folder (D3)"| i["Keep the recorded tracker,<br/>even outside the root"]
    c --> sw["One transaction:<br/>state = linked"]
    i --> sw
    sw --> up["Upload snapshots one by one,<br/>tagged and verified;<br/>the browser keeps its copies"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class sw ours
```

*Figure: The root is chosen once. The storage switch happens only after the tracker is verified, and the uploads come after it.*

## The root folder

- **Chosen once, with a server-side folder browser.** It shows My Drive folders only, by parent and by name, never shared drives, whose files a member would not own. No Google token reaches the browser, which answers 04's concern about a Picker token carrying `drive` (page 30). A separate `drive.file` token obtained in the browser just for the Picker was set aside, because it would add a second OAuth flow, mixing Google's guides (page 29). The browser can go into subfolders, so the root need not sit at the top of My Drive. The page sends the chosen `{folderId}` to `POST /api/drive/setup`. Changing the root later is a new setup.
- **Files added later are inside the boundary.** Under `drive` the app can reach every file, and the root rule keeps it to the root's contents. So files that the member, ChatGPT or another app adds to the root later are within reach. That reverses the `drive.file` answer to 02's question.
- **Discovery.** At setup the server lists the root's direct children by parent. A Sheet counts as a tracker when its Daily header passes S010-AC20's checks or it carries `lifebuckets.schema`, and a folder named "History" is reused. Files LifeBuckets did not make carry no tags, so they are matched by type, name and header. Other files, such as a ChatGPT document or a bucket README, are found on demand at any depth inside the root, always by parent.
- **History** is the found folder or a new one the server creates. Either way it is tagged in Drive `appProperties` with the regId and its role, so a retry finds it and setup stays idempotent per regId.

## Moving, adopting or keeping the tracker

- **A local member, when trackers are found.** The page shows a `choose-tracker` step: use one of them as it is, or create a new one from this browser's work. A found file's contents are never overwritten with local work. If an existing tracker is chosen, the browser's work stays in the browser, inactive, as D4 keeps it.
- **A local member, creating a tracker.** The page sends the local tracker in the setup request, with a 256 KB limit. The server creates a Sheet named "LifeBuckets" in the root, tagged like History: Drive `files.create` with the root as parent, then one Sheets `batchUpdate`. It reads the tracker back and compares a fingerprint with the local store's.
- **Checks before the switch:**
  - the grant's account is the signed-in one (`account_mismatch` otherwise);
  - History exists and was written;
  - the tracker matches.

  Only then does one transaction record the IDs and set the state to `linked`. Edits pause during the switch, and the queue must be empty first.
- **A linked member (D3).** At their next Close day, the close asks for the root first. The server opens the tracker recorded in `links/{uid}` by its ID; under `drive` no second pick is needed. The tracker stays where it is, as the one allowed file outside the root, and its History and History-Legacy tabs are never changed. Cancel leaves the day open. Pablo's real tracker meets this step at his first production close, which 11 prepares.

## Uploading earlier snapshots (D6)

- **After the switch, one file per snapshot** goes into History, sent one at a time to `POST /api/drive/snapshots` and named like a close copy from its own day and time. Each is tagged with the regId and its snapshot ID. Before creating one, the server searches History for that tag, so a retry finds the earlier file and never duplicates it. A progress list shows each as waiting, uploading, checking or done.
- **Verified, and kept in the browser too.** The server reads each file back and compares its fingerprint. The browser then marks the snapshot uploaded, so it is never sent again. It keeps the snapshot until the user clears browser data, as Pablo chose on 11 December ("Keep in browser too").
- **Pace.** One at a time, at most 10 a minute, which is about 30 of the member's 60 Sheets requests a minute. Progress stays visible and resumes when the app next opens. 07's page 41 names this upload as the first thing to move later if the sprint runs long.
