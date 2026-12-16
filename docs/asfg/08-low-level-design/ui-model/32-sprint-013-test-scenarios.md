# SPRINT-013 test scenarios

These scenarios check pages 26 to 31 and 33, continuing [page 21](21-sprint-012-test-scenarios.md)'s numbering from DC-63. They are written for 04, which owns S013-AC01 to AC24, and for 09, which writes the tests.
- "Python" and "Browser" mean what page 08 says, with simulated Google, both identities and the clock (S013-AC21).
- "Dev" means Pablo's live test on the deployed dev environment (AC22), with a disposable account.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, and no test exists yet. Scenarios that depend on a choice still open for Pablo (Q8, Q10) say so. Updated the same day for 05's revised pages 41 and 42: DC-65, DC-68, DC-69, DC-75 and DC-83 changed, and DC-84 and DC-85 were added for page 33. DC-63 changed and DC-86 was added for 05's page 48. DC-83 to DC-85 follow Pablo's Q9 and Q9b of 13 December.

```mermaid
flowchart LR
    a["Four steps"] --> s1["DC-63 to DC-73"]
    b["Two permissions"] --> s2["DC-74 to DC-76"]
    c["Disconnect, Close account"] --> s3["DC-77 to DC-80"]
    d["The move, D3, the copy"] --> s4["DC-81 to DC-85"]
```

*Figure: The scenarios, grouped by page; DC-86 covers 05's two limits. Each row names the criteria it serves.*

| ID | Given, when, then | Level |
| --- | --- | --- |
| DC-63 | An account the flow setting allows gets `flow: four_steps` and the integration address, and sees GUI 34. Any other account gets `legacy`: an already-linked member's grant keeps working, no full-Drive consent starts, and a `local` member sees `notopen`'s line (AC20, AC22). | Python, Browser |
| DC-64 | With `driveAllowed: false`, the intro shows `notopen` and never step 1. The folder and consent routes answer 403 `not_invited`. The member stays `local`, with local work unchanged (AC01). | Python, Browser |
| DC-65 | Each step stays closed until the one before passes. Step 2's Next stays disabled while the address can't load. Consent with no live check record or binding answers 409 `folder_needed` (AC01, AC15). | Python, Browser |
| DC-66 | Each refusal in [page 27](27-checking-the-folder.md)'s table, from simulated Drive, opens its own state and text within 5 seconds. They come one at a time and in order, and nothing is recorded (AC02, AC15). | Python, Browser |
| DC-67 | After `folder_not_editable`, the role is raised, and Check again reruns check 3 onwards only. Checks 0 to 2 keep their ✓. A browser request claiming a check passed changes nothing (AC15, US08). | Python, Browser |
| DC-68 | Step 3 makes no claim. Starting consent claims the folder for 15 minutes, and a second member's check or consent on it answers `folder_in_use` until the claim lapses or the owner check fails. Consent that returns late reruns the checks (AC02, AC10). | Python |
| DC-69 | The owner is `pending` at step 3, and `owner-check` compares Drive permission IDs only. A mismatch answers `not_folder_owner`, with no file made and no binding. A match binds once. A shared-drive folder always answers `not_folder_owner` (AC02). | Python |
| DC-70 | A double tap on every step, two tabs, a lost answer, and a restart after each `finishing` state all end with one claim, one binding, one tracker, one History and one file per snapshot (AC06, US09). | Python, Browser |
| DC-71 | A reload at each state resumes as page 26 says. Browser storage holds no link, folder ID, code or token (AC06, AC11). | Browser |
| DC-72 | Each of these stores nothing and keeps steps 1 to 3 and local work (AC07, US10): a blocked pop-up; a cancel (`denied`); an unticked Google Drive box (`scope_missing`, whose text names the box); another account (`account_mismatch`); a grant holding full Drive (`scope_refused`). | Python, Browser |
| DC-73 | A folder anyone with the link can open gets `warned`, and Connect anyway goes on. If Pablo chooses to block (Q10), there is no Connect anyway. | Browser |
| DC-74 | The share is removed. The next open or save answers `folder_unshared`, and the call record shows no call through the grant. Marks queue as paused, and Close day is disabled. Sharing again, then Check again, sends the queue (AC12, US12). | Python, Browser |
| DC-75 | The grant is revoked. Every tracker route and every create answers `grant_ended`, `reason` `ended`, and the call record shows our account never reading or writing the tracker instead. Marks queue as paused, Close day is disabled with the day open, and uploads wait. Reconnect asks for step 4 only and makes no second tracker (AC12, US13, US14). | Python, Browser |
| DC-76 | With both missing, the checklist restores one, then the other, each ticked. The queue is sent once both work (AC12). | Browser |
| DC-77 | Disconnect, version (a): the queue is sent, the grant revoked and its record deleted, and the band reads "sharing still on". Check again with the share kept leaves it there; with the share removed, it reads "Fully disconnected". A folder anyone with the link can open stays "still on" (AC12, AC16). | Python, Browser, Dev |
| DC-78 | Only if experiment G passes and Pablo chooses version (b): our account removes only its own permission, then checks. A failed removal answers `sharing_remove_failed` and shows version (a)'s band (AC12, Q8). | Python |
| DC-79 | Google refuses the revoke at Disconnect or Close account: 502 `revoke_failed`, nothing is deleted, and Try again works (US16). | Python |
| DC-80 | Close account checks the folder once before its transaction, and `signed_out` reports the result. The binding and the stored permission ID are gone, and no later call touches the folder (AC12, AC18). | Python, Dev |
| DC-81 | A member with a full-Drive grant, enabled for the move, sees `less` at sign-in, and Not now keeps Drive work paused. Continue sends the queue and revokes before consent, without folding in earlier scopes. The recorded folder is checked, and nothing is made, copied or moved. The scopes read back are `drive.file` and the sign-in scopes only (AC07, AC13). | Python, Browser, Dev |
| DC-82 | The move stops after the revoke: the member is disconnected with nothing lost, and Reconnect resumes at the step reached. A recorded folder that now fails a check stops at step 3 with its refusal (AC13, US20). | Python |
| DC-83 | A `linked_no_folder` member's four steps end at `tracker-outside`, and the call record shows no read of any file outside the folder. After the member moves the tracker in, or copies it in, Check again finds it inside, and page 33's offer follows; an original left outside is never read. Copying makes the member `linked`. A D3 account still on `legacy` keeps SPRINT-012's daily reads until 11 moves it to `four_steps`. Not now keeps the tracker inside on our account's path, with no time limit, and the offer returns at each Close day (AC04, AC13, Q9b). | Python, Dev |
| DC-84 | At connect, a folder holding a valid tracker LifeBuckets didn't create gets the offer, beside "Create a new tracker from this browser's work"; one the member's grant already reaches is reused with no offer. Copying leaves the browser's work inactive and the found tracker unchanged, and the call record shows no write to it. Not now keeps the found tracker on our account's path with values-only Close copies, and the offer returns at each Close day (AC04, Q9). | Python, Browser |
| DC-85 | After `copying` and `restoring` (05's page 49), `verifying` compares both trackers tab by tab before switching. A mismatch switches nothing, keeps the old tracker active and marks the new one "(not verified)"; Try again then starts a new one. The new file's default tab is renamed "About this migration", placed last, skipped by the comparison, and holds the result; nothing is deleted (Pablo's Q9). A copy stopped at any state, a double tap or a second tab resumes with Try again into the same tagged tracker, and the run ends with one new tracker. An old tracker that changes during the copy restarts it once, then answers `changed_during_copy` (AC06). | Python |
| DC-86 | A grant whose setup never finished is deleted after 24 hours at the member's next request, and revoked only if no other live grant exists for our client. `GET /api/drive/access` answers at most once every 10 seconds per member, and Check again stays disabled meanwhile (05's page 48). | Python, Browser |
