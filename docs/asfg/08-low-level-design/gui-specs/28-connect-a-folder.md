# Connect a folder: moving the tracker into Google Drive

When a local user is ready, they connect Google Drive as a step of its own, after their LifeBuckets sign-in. Google asks them to approve LifeBuckets, and then they choose one folder in their own Drive as LifeBuckets' folder. LifeBuckets explains who will be able to see the work, and what Google's permission allows, before anything moves. It then creates the tracker spreadsheet and a History folder, checks both, switches storage and uploads the earlier days. From then on it works only inside that folder; a linked user's existing tracker stays where it is (D3). Nothing leaves the browser before the user agrees, and nothing in the browser is deleted.

**Status.** New on 11 December 2026 for SPRINT-012 (R2), on Pablo's D2 "own My Drive" and D6 "Everything" ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)). Updated on 12 December 2026 for Pablo's Drive architecture: a separate Connect Google Drive step, the server's consent, then the Picker; there is no browser-only Drive mode. This is a GUI Specs proposal: not reviewed, and not built. The design is 05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md), and Pablo checks it in his dev walkthrough (S012-AC16), which replaced 06's Drive proof on 12 December. Updated again on 12 December for the full `drive` scope, **Confirmed by Pablo** that day, with LifeBuckets kept inside the chosen folder by its own rule. Also on 12 December: anyone may use local mode, but only allowlisted Google accounts may connect Drive (**Confirmed by Pablo**, "Anyone locally"). The others are told so before any Google pop-up, in one calm line, and their local work goes on; the wording is Proposed by 08. Also: LifeBuckets' own folder list replaces Google's picker, and a tracker already in the folder can be used as it is. On 13 December 2026, SPRINT-013 planning proposed a narrower default Connect, folder sharing plus `drive.file`, on [pages 34 to 36](34-connect-your-folder-four-steps.md). This page stays dev's working baseline until 06's experiments A to G pass.

```mermaid
flowchart LR
    e["Before you connect:<br/>who can see it"] -->|"Connect Google Drive"| g["Google's approval<br/>pop-up"] -->|"same account"| p["LifeBuckets' folder list"]
    g -->|"cancel, deny,<br/>other account"| e
    p -->|cancel| e
    p --> c["Check write access"] --> m["Create and verify<br/>the Sheet and History"] --> s["Switch storage"] --> u["Upload earlier days,<br/>one file each"] --> d["Connected"]
    c -->|"fail"| x["Explain; nothing moved"]
    m -->|"interrupted"| r["Continue or cancel setup"]
```

*Figure: The order of the steps. Approval comes before choosing the folder; storage switches only after the Sheet and History folder are verified.*

## Before you connect

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Heading | Save your tracker in Google Drive | Opened from the local notice or the profile menu |
| 2 | Where | You choose one folder in your own Google Drive as LifeBuckets' folder. LifeBuckets creates a spreadsheet named LifeBuckets and a folder named History inside it, and works only inside that folder. | Names: 05's. The folder is picked once. For a linked user without a folder (D3), page 29's sheet replaces rows 1, 2 and 5; rows 3, 4 and 4a still show before Google's approval |
| 3 | Who can see it | Anyone who can see that folder can see your tracker and every saved day. If the folder is shared, they are shared too. | **Confirmed by Pablo** (brief: explain before transferring) |
| 4 | What approving allows | Google will ask you to let LifeBuckets see, edit, create and delete all of your Google Drive files: that is Google's wording for the permission. LifeBuckets itself works only inside the folder you choose, including files you add there later[, and in your existing tracker where it already is], and leaves everything else alone. | **Confirmed by Pablo**, 12 December: the full `drive` scope, with LifeBuckets' own folder rule. The bracketed clause shows only to a linked user without a folder (D3, [page 29](29-close-copy-and-recovery.md)), whose recorded tracker is the one file allowed outside it (05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md)); wording Proposed by 08. Beside element 3, so sharing and the app's access aren't confused |
| 4a | Google's warning, said first | Until Google finishes checking LifeBuckets, Google will warn that it hasn't verified the app. That's expected for now. If you're unsure, stop there: nothing changes until you approve. | 11 owns Google's verification; this row goes once it's done |
| 5 | What moves | Your current buckets, today's open day and the {k} earlier days saved in this browser go to that folder. | D6. Without an open day or earlier days, those parts are left out |
| 6 | Buttons | **Connect Google Drive** · Not now | Opens Google's approval pop-up. Not now changes nothing |

**Google's approval** runs through LifeBuckets' server, Google's web-server flow opened as a pop-up or a redirect, never in the browser alone (Pablo, 12 December). **The folder list** is LifeBuckets' own, served by its server, so no Google token reaches the browser (05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md)). Headed "Choose your LifeBuckets folder", it shows a path such as "My Drive › Personal", then the folders there by name, 48 px rows with ›, never files or shared drives. **Choose this folder**, dark, picks the folder shown; Cancel changes nothing. The states follow UI model [page 16](../ui-model/16-connecting-a-folder.md): `connecting` covers `explain`, `consent`, `picking`, `creating`, `verifying` and `switching`; then `uploading` and `connected`.

**Google's own screens**, which LifeBuckets doesn't control and whose words may change: the account choice; then, while LifeBuckets is unverified, a warning page that Google hasn't verified the app, with a way back and a way to continue; then the request to see, edit, create and delete all Google Drive files. Going back at any of them is the "Cancelled" outcome below.

| Approval outcome | Exact text | Buttons |
| --- | --- | --- |
| The pop-up was blocked | Your browser blocked Google's window. Allow pop-ups for LifeBuckets, then try again. | **Connect Google Drive** |
| A Google account Drive isn't open to yet: `driveAllowed: false`, or 403 `not_invited` from the consent or setup | Google Drive isn't open to your account yet. LifeBuckets keeps working in this browser, and your work stays here. | **Back to my day** only: no Retry, and nothing was connected |
| Cancelled, denied, or stopped at Google's warning | Google Drive wasn't connected. Nothing changed. | **Connect Google Drive** · Not now |
| Another Google account, `account_mismatch` | You approved Google Drive as a different Google account. LifeBuckets is signed in as {account}; approve again with that account. | **Try again** · Not now |
| A folder LifeBuckets can't write to, `refused` | LifeBuckets needs access to that folder to save your tracker. | **Choose a folder** |

## Connecting, step by step

A progress list replaces the explanation. Each line shows ◷, ✓ or ✕, and the list is a live region read politely.

| Step | Exact text | If it fails |
| --- | --- | --- |
| 1 | Creating the History folder in {folder} | "LifeBuckets can't create files in {folder}. Choose another folder." Creating it proves write access |
| 2 | Creating the LifeBuckets spreadsheet | "Google Drive didn't create the spreadsheet. Nothing moved; your buckets are still in this browser." with Try again |
| 3 | Copying your tracker, today included | The same |
| 4 | Checking the copy | The same. The Sheet is read back and must match this browser's tracker |
| 5 | Switching to Google Drive | Shown once; after it, saves go to Drive |
| 6 | Uploading earlier days · {i} of {k} | Continues after the switch; see below |

**A tracker already in the folder** (`choose-tracker`). LifeBuckets looks inside the chosen folder first. If it finds a tracker, it asks: "This folder already has a LifeBuckets tracker, "{name}", last changed {date}." **Use this tracker** keeps its contents as they are, and adds "Your buckets in this browser stay here, unused." **Create a new tracker from this browser** makes one beside it. Cancel changes nothing. A found file is never overwritten, and an existing History folder there is reused (05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md); [page 33](33-consequential-operations.md)).

From creating the files to the end of switching, marks and phase buttons are paused behind "Connecting…", as 05's page 26 confirms: the server checks the new Sheet against the tracker as it was sent, so a later change would fail that check or be lost. If setup fails or is cancelled, the user stays in local mode and editing resumes. If the app closes after the switch but before its answer arrives, the next open finds the account linked and reads from Drive, and nothing is lost.

## After the switch

- **Connected:** "Your tracker is in Google Drive." with "Open in Google Sheets ↗" and Continue, which returns to where the user was. The local notice goes, and the chip shows Saved. The local tracker stays in this browser too, as an inactive copy (08's proposal, after Pablo's "Keep in browser too"). Connect Google Drive is no longer offered; the profile menu shows "Saved in Google Drive · {folder}".
- **Earlier days still uploading** (D6): a band where the notice was reads "3 of 7 earlier days uploaded"; the tracker works meanwhile. Each day becomes its own file in History, one at a time and at most 10 a minute. Tapping the band lists each day as waiting, uploading, checking or done, and a failed one as "will retry". Each day's browser copy stays in this browser too, until the user clears browser data: the upload never deletes it (**Confirmed by Pablo**, 11 December, "Keep in browser too"). When all are done, the band reads "All earlier days are in Drive. Their copies stay in this browser too." once, then goes. A partial upload stays visible after a reload and resumes by itself, and a retry never makes a second file.
- **Interrupted setup** (a closed tab or lost connection in steps 1 to 4): on the next load, "Connecting to Google Drive didn't finish. Your buckets are still in this browser." with **Continue setup** and Cancel setup. Continue finds the files already created, by their tags, and goes on; Cancel leaves them in the folder, where a later setup reuses them.
- **Offline:** "Connecting needs a connection." on the Connect Google Drive button.
