# SPRINT-013 user stories: connect a folder in four steps

Someone connecting LifeBuckets to Google Drive should share one folder, not their whole Drive, and be able to check both permissions in Google themselves. These stories are deliverable 9 of Pablo's hybrid-access assignment, for 04's criteria, 08's onboarding spec and 07's package. [Page 23](23-sprint-013-disconnect-and-move.md) covers disconnecting, revoking, moving from full Drive and which use cases change.
**Status.** Proposed by ASFG-03 on 13 December 2026 and aligned the same day with Pablo's decisions on Planning's [page 46](../07-planning/46-sprint-013-pablos-decisions.md) (`7e77882bd429`); nothing is built, and the hybrid model stays unproven until 06's experiments A to G pass. Sources: Planning's [brief](../07-planning/44-sprint-013-planning-brief.md); the assignment's §5 to §7 and §16, copied in 00's note `next-sprint-assignment-hybrid-access.md`; Pablo's PDF "Your life. Your information. Your control."; the baseline, pages [19](19-sprint-012-register-and-connect.md) and [20](20-sprint-012-close-and-leave.md); and 05's [registration page](../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md) (`48b341d8b99c`), whose checks and codes these stories use, and [page 48](../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md) (`bbeb6feaa26c`) for the tracker copy. 08's GUI pages 34 to 36 hold the real screens. Google's consent wording is never written in advance: it is recorded from the real screen (§6).

![Concept mockup of three phone screens. Step 2 of 4, Share your folder: a placeholder for the integration account's address, a Copy button showing Copied, and bullets for Editor, general access kept Restricted and not making the folder public. Step 3 of 4: a pasted folder link and four checks, three passed and one failed, with a red card saying the folder was shared as Viewer, to change it to Editor and check again, and that nothing was created. Step 4 of 4: the folder shown as shared, then Allow file creation, saying the permission covers only files LifeBuckets creates or the user opens with it, that Google shows its own screen next, and that both permissions can be checked in Google.](images/sprint-013-connect-mockup.svg)

*Concept mockup drawn by 03; not the app and not 08's onboarding spec. The real page shows the integration account's actual address. "Owned by your Google account" is Pablo's Q2 decision.*

```mermaid
flowchart LR
    accTitle: The four-step connect, its failures and retries
    accDescr: The user chooses a folder, shares it as Editor, pastes its link for LifeBuckets to check, then allows file creation. A failed check says why and returns to the step to fix. A cancelled or refused permission keeps the earlier steps. Finishing creates or finds one tracker, whatever is retried.
    s1["1 Choose<br/>a folder"] --> s2["2 Share it as Editor<br/>with LifeBuckets"]
    s2 --> s3["3 Paste the link;<br/>LifeBuckets checks it"]
    s3 -- "a check fails" --> fix["Say why;<br/>fix, check again"]
    fix --> s3
    s3 --> s4["4 Allow file creation,<br/>drive.file only"]
    s4 -- "cancelled or refused" --> keep["Steps 1 to 3 kept;<br/>nothing created"]
    keep --> s4
    s4 --> done["One tracker, created<br/>or found; folder shown"]
```

*Figure: The four steps of §5. Registration finishes only when both the share and the file permission are confirmed.*

**Carried from UC-20:** Connect is open only to allowlisted accounts (`not_invited`); consent from another Google account is refused (`account_mismatch`); a found tracker is never overwritten, and is now copied once (US21); local work and snapshots upload and stay in the browser (D6); AC18 now reaches existing documents through the share. **Dropped:** the full-Drive consent, LifeBuckets' own folder list and any Google Picker (Pablo, 13 December).

## The four steps (S013-US01 to US06, and US21)

| ID | As a member connecting Drive, I want… | Done when |
| --- | --- | --- |
| US01 | to know why there are two permissions before I start | the page says the share lets LifeBuckets find, read and update what is in the folder, files added later included, and the file permission lets it create files I own and keep the tracker it made up to date; that the file permission is per file, not a folder grant; and where in Google I can check each |
| US02, step 1 | to create or pick a dedicated folder, with a link that opens Drive | Drive opens in a new tab; the page recommends a folder used only for LifeBuckets and warns that everything in it, now and later, is visible to LifeBuckets; shared drives are not offered |
| US03, step 2 | to share the folder as Editor with LifeBuckets' integration account | the actual address is shown and copied in one tap, confirmed with "Copied"; the page says Editor and keep general access Restricted, and never asks to make the folder public |
| US04, step 3 | to paste the folder's link and see it accepted | LifeBuckets checks that it is a folder, that the integration account reaches it as Editor, that the signed-in Google account owns it (Pablo's Q2) and that no other account has it or a folder above or below it; then shows the folder's name and that it is shared. A folder open to anyone with the link gets a warning and how to restrict it |
| US05, step 4 | to let LifeBuckets create files that belong to me, without full Drive | consent opens in a pop-up from LifeBuckets' server and asks for `drive.file`, with no full-Drive, Docs or Sheets scope, as the same Google account; no Google Picker and no Google token in the browser (Pablo, 13 December); if `drive.file` can't create in the folder, the gate decides what replaces it |
| US06, finish | to see my folder connected, once | the tracker is created under my account from the starter, or a found one is handled as US21; the page shows the folder, Open in Drive, Open in Sheets, and both permissions as granted |
| US21, an existing tracker | to bring my own tracker in once, losing nothing | a tracker LifeBuckets didn't make, found in the folder (one linked before, D3, once I have moved or copied it there: Pablo's Q9b), is offered as a one-time copy into a new tracker LifeBuckets makes in the folder, keeping data, formulas, formatting and history; the original stays untouched; the copy is checked before it becomes the tracker, and is not switched in if the original changed meanwhile (`changed_during_copy`); Not now keeps the old one working, with values-only Close copies, and asks again at the next Close; reconnecting reuses the registered tracker (Pablo's Q9) |

## Failures and retry (S013-US07 to US10)

| ID | As a member connecting Drive, I want… | Done when |
| --- | --- | --- |
| US07 | a plain reason when my link fails | one message per cause, each with the fix: not a Drive link, a file, a shortcut or a shared drive (`not_a_folder`); not shared yet (`folder_not_shared`, back to step 2); shared as Viewer or Commenter (`folder_not_editable`, change it to Editor); owned by another Google account (`not_folder_owner`); already connected to another LifeBuckets account, or above or below another member's folder, said without naming it (`folder_in_use`, or 05's code for an overlap) |
| US08 | to fix the cause and carry on where I stopped | Check again reruns only the failed check; steps already passed stay passed; a share Google hasn't applied yet says to wait a moment, not that it failed |
| US09 | no duplicates, whatever is retried | a double tap, two tabs, a lost answer or a retry after an interruption gives one folder registration, one tracker, one History folder and one copy of each snapshot; files a broken attempt made are found and reused first (05's page 42) |
| US10 | to stop at any step and lose nothing | cancelling, or refusing or narrowing consent, creates nothing at that step, keeps local work and the steps passed, and says file creation isn't allowed yet; nothing falls back to broader access (brief) |
