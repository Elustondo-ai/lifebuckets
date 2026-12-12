# Accounts, copies and outcomes: test scenarios

These scenarios check pages 14 to 20 for SPRINT-012, continuing [page 08](08-test-scenarios.md)'s numbering from DC-32. They are written for 04, which owns the criteria, and 09, which writes the tests. "Python" and "Browser" mean what page 08 says. "Dev" means Pablo's dev walkthrough (S012-AC16), with a disposable Google account and never his real tracker; Pablo dropped 06's proof on 12 December.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D1 to D8 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief's acceptance walkthrough, aligned with 05's pages 24 to 27. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): DC-54 to DC-56. DC-58 to DC-62 were added on 12 December for authorized users, existing files and consequential operations. Sprint 010 built tests for the earlier version, last at `7a338b8`. Not reviewed; no test exists yet.

```mermaid
flowchart LR
    w1["Register, plan locally"] --> s1["DC-32 to DC-38"]
    w2["Connect a folder"] --> s2["DC-39 to DC-42"]
    w3["Close the day, open its copy"] --> s3["DC-43 to DC-46"]
    w4["Close account, register again"] --> s4["DC-47"]
    w5["Correct a choice"] --> s5["DC-48 to DC-50"]
```

*Figure: The brief's walkthrough, step by step, and the scenarios behind each step. DC-51 covers the assistant, DC-52 the schema version, DC-53 an old tab, DC-54 to DC-56 Drive access, DC-57 the root folder, and DC-58 to DC-62 authorized users, existing files, consequential operations and the closed operation list ([page 23](23-drive-access-events.md)).*

| ID | Given, when, then | Level |
| --- | --- | --- |
| DC-32 | Unknown identity taps Log in: `no-account` offers Register, and no membership exists afterwards. | Python, Browser |
| DC-33 | A new user's Register sent twice with one request key gives one `regId`. A linked user's Register answers 409 `already_registered`, and the link, History and open day stay unchanged. | Python, Browser |
| DC-34 | Register, then every phase locally from the starter, with the local notice on every screen; offline, Register and Log in are disabled. | Browser |
| DC-35 | Close account, then register again: a new `regId` and the starter. An old tab's change answers 409 `membership_changed`, or 403 `not_registered` before the new Register, and the page signs out. | Python, Browser |
| DC-36 | Sign out on a trusted and an untrusted device: the local store stays and reopens after sign-in; the trusted copy and queue are gone. | Browser |
| DC-37 | A membership whose counts show a local close, in a browser with no store or an older one: `local-missing` explains only, with no Connect a folder and no new tracker. | Browser |
| DC-38 | The store refuses a write: "Not saved", the download offered, the day unchanged; a local close then changes nothing. | Browser |
| DC-39 | Connect a folder: one Sheet and History subfolder, values equal to the local tracker, state `linked`, the local tracker read-only; after relaunch, the same file ID and open day; a second identity is refused. | Python, Dev |
| DC-40 | Back to safety on Google's warning, cancel, denied consent, `account_mismatch`, and an interruption during `creating` lead to no change, or to one working Sheet after the retry, found by its tags. A retry after success creates nothing. | Python, Browser |
| DC-41 | Seven snapshots, interrupted after three: the upload resumes, seven files, no duplicate; each browser copy stays after its file verifies. | Python |
| DC-42 | Linked without a folder, Close day: the folder step comes first. The server opens the recorded tracker by ID with no second pick, and a close that skipped the step answers 409 `folder_needed`. Cancel leaves the day open, and the History tabs are unchanged. | Python, Dev |
| DC-43 | A linked close: the copy's name, folder, tabs and values verified, C and D included, then the reset; no History-tab write; Closed names the copy. | Python, Dev |
| DC-44 | Double tap, lost response, reset failure, and a second device during the lease (409 `close_in_progress`) give one copy and one reset. A failed or mismatched copy leaves the day open, and a mismatched one is kept with "(not verified) " in its name. | Python |
| DC-45 | An edit during the copy: the copy is kept and marked, and the close runs once more. A second edit answers 409 `changed_during_close`, with nothing reset. | Python |
| DC-46 | A local close: the snapshot and the reset in one write; Closed says "Saved in this browser". | Browser |
| DC-47 | Close account: cancel, wrong text, expiry, a sign-in older than 5 minutes, another identity and a replay change nothing. A refused revoke leaves the account open. Completed: the grant revoked, no Drive file or share changed (IDs, parents, permissions, tabs, values), the day still open, signed out, and a service-account share named in the guidance. A local-only account's store is deleted only after the server confirms; a failed deletion shows `delete_failed`, and another account's store stays. | Python, Browser, Dev |
| DC-48 | Done, Not today and Still to do on a red, a yellow and two adjacent items, before saving, while pending, and after reload: one selected choice; D's color or yellow restored; reflections unchanged. | Browser |
| DC-49 | Done, Not today, Done before a batch: three changes in tap order, the square blue, C and D clear. | Python, Browser |
| DC-50 | Counts: 12 · 3 done · 9 not today · 0 to resolve; with 8 deferred and 1 open, Close day disabled; 1 done and 11 deferred; a blue circle on a white square in no count. Undo opening is refused while an outcome is kept. | Python, Browser |
| DC-51 | Local mode: the assistant bar shows why it is unavailable, and the ask route refuses a `local` member. | Python, Browser |
| DC-52 | A tracker whose schema version is newer than the code answers 422 `tracker_too_new`, with no write. | Python |
| DC-53 | An old A1:B1 tab holding Dec 1, linked without a folder: Open today answers 409 `folder_needed`. After the folder step it copies the Sheet with no `still_open` check, resets, and opens Dec 9; no History row. | Python |
| DC-54 | Disconnect Google with two queued marks: the marks go first, the grant is revoked, and the membership keeps its IDs. The next read answers 403 `grant_ended` with reason `disconnected`, every Drive file and share is unchanged, and Reconnect resumes the same tracker. | Python, Browser |
| DC-55 | "Drive needs approval" on a trusted device: the saved copy shows, a mark queues, and Close day is disabled with Reconnect; the day stays open. An untrusted device shows only Reconnect. A `linked_no_folder` member without a grant keeps working, and only Close answers 409 `folder_needed`. | Python, Browser |
| DC-56 | Sign out revokes nothing: the stored grant still works after the next sign-in, with no consent. | Python |
| DC-57 | Root-folder rule: a tagged file outside the root is never found by a search, and a Drive call on a file outside the root is refused, with nothing written. | Python |
| DC-58 | A signed-in account missing from the allowlist registers and works locally. Connect Google Drive's consent and setup answer 403 `not_invited`; it stays `local`, with no grant or Drive file, and its local work is unchanged. A `linked_no_folder` member removed from the allowlist gets `not_invited` at D3's step, keeps the day open, and keeps saving through the share. | Python, Browser |
| DC-59 | A root holding no tracker, one, and two: setup creates "LifeBuckets"; `choose-tracker` lists one; it lists both and changes neither until the user taps one. | Python, Browser |
| DC-60 | S012-AC18: a test document placed in the root beforehand is found by parent and read for a known value. A tracker-shaped Sheet, once chosen, is changed once by a mark; a Doc gets one appended text; its copy outside the root is never listed, and a call on it answers 403 `outside_root`. | Python, Dev |
| DC-61 | Each row of page 25: nothing runs without its named tap, a cancel changes nothing, the result is reported on screen, and the audit records kind and outcome only. No background job or agent starts one. | Python, Browser |
| DC-62 | Any Drive operation outside 05's closed list, such as delete, trash or a sharing change, answers 403 `operation_not_allowed`, with nothing changed. | Python |
