# Connect your folder: the four steps, 1 and 2

SPRINT-013's default Connect asks for two narrow Google permissions instead of one broad approval. The user shares one folder in their own My Drive with LifeBuckets' integration account as an Editor. Through that sharing, LifeBuckets finds, reads and updates what's in the folder. The user then allows file creation, Google's `drive.file` permission, so LifeBuckets can make new files that belong to the user; the integration account has no Drive storage of its own, so it can't own them. This page gives the intro and steps 1 and 2. [Page 35](35-checking-the-folder-and-file-creation.md) gives steps 3 and 4 and the finish, and [page 36](36-why-both-permissions-and-recovery.md) covers why both are needed, how to check them in Google, and recovery.

**Status.** New on 13 December 2026 for SPRINT-013 planning. Sources: 07's [brief](../../07-planning/44-sprint-013-planning-brief.md); §5, §6 and §16 of Pablo's assignment; and his PDF "Your life. Your information. Your control.", page 2. Pablo authorized SPRINT-013 to start on 13 December, with four constraints, word for word: "No Google Picker. No Google access tokens in the browser. No full-Drive OAuth authorization. No production changes." These are its proposed screens: not reviewed, and not built. On 13 December Pablo set the direction, "a hybrid approach to access the user's Google folder, both with service account sharing and OAuth 2", and the baseline, "really liked codex proposal". He then decided Q2 ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)). **Confirmed by Pablo:** the four steps, with explicit sharing and a pasted folder URL; five checks on the backend as the integration account ([page 35](35-checking-the-folder-and-file-creation.md)); folders the signed-in user owns only; and that having the URL, or the account's access, never proves ownership. There is no Drive tree anywhere in the flow. Tester evidence, 13 December: Pablo's son, the first real tester, was uneasy when page 28's folder list showed his Drive's structure, and felt the app was reaching his whole Drive. That list exists only because of the full scope, so his reading was right, and any Drive tree counts as a trust cost. Google's Picker, which shows one, was ruled out by Pablo on 13 December ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)). Everything else here is **Proposed** by GUI Specs or marked **Open**. The model is unproven until 06's experiments A to G pass, so [page 28](28-connect-a-folder.md)'s full-drive Connect stays dev's working baseline. Anyone may still register and work locally, but only allowlisted accounts may connect. Codes and routes follow 05's pages 40 to 44 and 03's US01 to US03 where they exist; the rest are marked "for 05". State names are UI Model's to set.

```mermaid
flowchart LR
    i["Intro: Connect your<br/>LifeBuckets folder"] --> s1["1 Choose your folder<br/>in your own My Drive"]
    s1 --> s2["2 Share it with the<br/>integration address, as Editor"]
    s2 --> s3["3 Enter the folder link<br/>(page 35)"]
    s3 --> s4["4 Allow file creation<br/>(page 35)"]
    s4 --> d["Tracker found or made,<br/>Connected"]
    i -.->|"driveAllowed: false"| no["Isn't open to your<br/>account yet"]
```

*Figure: The four steps in order. An account Drive isn't open to sees one calm line and never reaches step 1.*

## Intro

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Heading | Connect your LifeBuckets folder. | Pablo's words (§5). Opened from the local notice or the profile menu, as page 28 is |
| 2 | Lead | Your information belongs to you and stays in your Google Drive. LifeBuckets only needs access to the information you choose to share. | Pablo's words (§5) |
| 3 | Step list | 1 Choose your folder · 2 Share your folder · 3 Enter your folder link · 4 Allow file creation | Each step shows ◷ to do, ✓ done or ✕ needs attention, with its state in words for screen readers, such as "Step 2, done". The list is a live region, read politely. Only the current step is open, and a done step can be reopened. The PDF calls step 4 "Authorize file creation"; "Allow" is Proposed as plainer |
| 4 | Who can see it | Anyone who can see that folder can see your tracker and every saved day. If the folder is shared with others, they are shared too. | Page 28's row 3 |
| 5 | What moves | Page 28's row 5, unchanged | D6 |
| 6 | Link | Why both? | Opens page 36's explainer |
| 7 | Buttons | **Start** · Not now | Start opens step 1. Not now changes nothing |
| 7a | Drive not open, `driveAllowed: false` | Google Drive isn't open to your account yet. LifeBuckets keeps working in this browser, and your work stays here. | Replaces rows 3 to 7, with **Back to my day** only. Same line as page 28 and page 32 |

## Step 1, Choose your folder

| Element | Exact text | Notes |
| --- | --- | --- |
| Heading | 1. Choose your folder | Focus moves here when the step opens |
| Text | Use a folder you own in your own My Drive: create a new one for LifeBuckets, or choose one you already have. LifeBuckets can't connect a folder someone else shared with you. Once you share it, LifeBuckets can read and update everything inside it, now and later, so a folder used only for LifeBuckets is simplest. | Folders the user owns only (**Confirmed by Pablo**, page 46). The disclosure comes before the share step, as 05's page 42 asks |
| Link | Open Google Drive ↗ | Opens Google Drive in a new tab, with `rel="noopener"` |
| Limit | Use a folder in My Drive, not in a shared drive. | D2: no shared drives. A shared-drive folder has no owner, so step 3 refuses it with `not_folder_owner` |
| Buttons | **Next** · Back | Nothing is checked yet |

## Step 2, Share your folder

| Element | Exact text | Notes |
| --- | --- | --- |
| Heading | 2. Share your folder | – |
| Text | In Google Drive, share your folder with LifeBuckets' integration account, as an Editor: | – |
| Address | {integration address} | The real address, in a monospace field the user can select. The app reads it from the server and never hard-codes it, because dev and prod use separate accounts (11's [page 28](../../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md)). For 05: `integrationAddress` in `GET /api/registration`. If it can't load: "LifeBuckets can't show the address right now." with Try again, and Next stays disabled |
| Copy | Copy | A button 44 px tall. After a copy it reads "Copied" for 2 s, and a polite live region says "Address copied". If the browser refuses the clipboard, the address is selected and the line "Press Ctrl+C or ⌘C to copy." appears |
| Steps | 1. In Google Drive, open your folder's sharing. 2. Add the address above. 3. Choose Editor. 4. Send. | Plain words only. Google's own button and menu names may change, so the page names them only as Google's; experiment A checks them against the live dialog, as page 28 treats Google's screens. Any note Google shows there is recorded by experiment A, not guessed here |
| Keep it private | Keep general access restricted; never make the folder public. | §5. Step 3 checks it |
| Link | Why both? | Opens page 36's explainer |
| Buttons | **Next** · Back | Next checks nothing; step 3 does, and allows for sharing taking a moment |
