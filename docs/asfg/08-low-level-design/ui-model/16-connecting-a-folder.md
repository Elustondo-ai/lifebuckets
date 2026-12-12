# Accounts: connecting a root folder

Connecting a folder moves a local tracker into the user's own Google Drive. The user picks a root folder once. LifeBuckets creates a History subfolder and one working Sheet in it, verifies them, switches storage, then uploads the earlier days. Today's linked users meet a shorter version of the same step at their next Close day (D3). 05's [page 26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md) designs the server side, and its [page 24](../../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md) the grant.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D2, D3, D6 and "Keep in browser too" of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief's R2. Aligned the same day with 05's pages 24 and 26. Updated on 12 December for two decisions Pablo confirmed that day. The Drive architecture makes Connect Google Drive its own step, through the server's code flow ([page 23](23-drive-access-events.md)). The full `drive` scope comes with a root folder that LifeBuckets never leaves. Also on 12 December: existing trackers in the root ([page 24](24-existing-files-in-the-root.md)). Sprint 010 built the earlier version, last at `7a338b8`, where a user pasted a sheet link shared with the server. Not reviewed; not built. What 05 has not yet settled for the full scope is marked Open.

```mermaid
stateDiagram-v2
    direction LR
    explain --> warning: Choose a folder, app not yet verified
    explain --> consent: Choose a folder, app verified
    warning --> explain: Back to safety
    warning --> consent: continue
    consent --> picking: access granted
    consent --> refused: denied, or another account
    picking --> explain: cancel
    picking --> creating: a root folder picked
    creating --> verifying: History, then the Sheet
    verifying --> switching: the Sheet matches
    switching --> uploading: state linked
    uploading --> connected: every day verified
    refused --> explain: try again
```

*Figure: The setup's states, called `connecting` as a whole up to `switching`. Until switching ends, the browser stays the live source, and an interruption loses nothing.*

## The steps

- **`explain`.** It asks for a folder, never a spreadsheet link. Before anything moves, it says what LifeBuckets will see and who else can: "Choose a folder for LifeBuckets. It will create your tracker and a History folder there, and it can see the files already in that folder and any you add later. It stays inside that folder. Anyone the folder is shared with can see them too." (a draft for GUI Specs).
- **`warning`.** Until Google verifies the app for the full scope, Google first shows that the app is not verified. Leaving there, or Back to safety, is a cancel that changes nothing. Verification is 11's.
- **`consent`.** Connect Google Drive, its own step after the Firebase sign-in: the server's authorization-code flow, then Google's consent for the full `drive` scope (Pablo, 12 December). There is no browser-only Drive mode. The callback refuses an account other than the signed-in one with `account_mismatch`, and a denial changes nothing. An account missing from the allowlist gets 403 `not_invited` at the consent start, callback or setup and stays `local` ([page 25](25-authorized-users-and-consequential-operations.md)).
- **`picking`.** A server-side folder browser, showing My Drive folders only by parent and name, picks the root once, so no Google token reaches the browser (05's page 30). Changing the root later is a new setup. Its ID goes on the membership, and LifeBuckets' own rule keeps every later Drive call inside it ([page 23](23-drive-access-events.md)). The server then lists the root's files; if trackers are found, `choose-tracker` asks which to use or whether to create one ([page 24](24-existing-files-in-the-root.md)).
- **`creating`.** First the "History" subfolder, reusing one found in the root, which proves write access; then, unless a found tracker was chosen, one Sheet named "LifeBuckets". The Sheet is laid out from the starter and filled with the local tracker, the open day included (D6), sent in the setup request up to 256 KB. Both are tagged with the `regId` and their role. Changes pause behind "Connecting…" from here until switching ends, and the queue must be empty first.
- **`verifying`.** The server reads the Sheet back and compares its fingerprint with the local store's.
- **`switching`.** One transaction records the IDs and sets the state to `linked`. From then on the Sheet is the only live source. The local tracker stays in the browser as an inactive copy, never live again (proposed by 08).
- **`uploading`.** Each earlier snapshot becomes one file in History, one at a time and at most 10 a minute, named as a close copy is and tagged with its snapshot ID. Each shows as waiting, uploading, checking or done, with "3 of 7 earlier days uploaded" overall. The upload resumes at the next load, and each browser copy stays ("Keep in browser too").

## Failures and retries

- **Back to safety, cancel, denial or `account_mismatch`.** Nothing is created or changed, and the user stays in `local`.
- **Interrupted.** Before switching ends, the browser is still the live source. A retry finds the earlier attempt's files by their tags, searched only inside the root, so setup never makes a second working Sheet. After switching, only the uploads resume.
- **Retry after success.** Connect a folder is not offered once linked, and a repeated setup finds its tagged files and creates nothing.
- **A second user.** Another signed-in identity has no membership for these files and reaches none of them (Pablo's dev walkthrough (S012-AC16) checks this).

## Linked without a folder, at Close day (D3)

- Close day first shows `explain`, the warning while it applies, `consent` and the folder browser for the root. The server opens the linked tracker by its recorded ID, so there is no second pick, and `wrong_tracker` is retired (05's page 26). It creates only the History subfolder, in the root.
- **A tracker outside the root** stays where it is, allowed as the one recorded exception by ID, which changes no file (05's page 24).
- Cancel or denial leaves the day open and changes nothing. The History and History-Legacy tabs are never changed again.
- Only allowlisted linked users are migrated. A member removed later gets 403 `not_invited` here: the day stays open and the shared tracker keeps working ([page 25](25-authorized-users-and-consequential-operations.md)).
