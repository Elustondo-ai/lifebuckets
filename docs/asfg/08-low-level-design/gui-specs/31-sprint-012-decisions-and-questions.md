# SPRINT-012: Pablo's decisions, what is still open, and questions

SPRINT-012 adds registration, local mode, a Drive folder, a copy at Close, account closure and reversible daily choices. This page lists Pablo's eight decisions and the pages that apply them. It then lists what 05 or the UI model still has to settle, what GUI Specs proposes on its own, and the questions for Pablo.

**Status.** New on 11 December 2026 for SPRINT-012, on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11". Not reviewed. Skip to Do and the R5 composer wait for the sprint after. Updated on 12 December 2026 for Pablo's Drive architecture and full `drive` scope of that day.

```mermaid
flowchart LR
    d["D1 to D8,<br/>11 December"] --> p26["26 Register"] & p27["27 Local mode"] & p28["28 Connect a folder"] & p29["29 Close copy"] & p30["30 Close account"]
    d --> r6["02, 08, 09, 18 to 21, 23:<br/>choices and counts"]
    o["05 pages 24 to 27,<br/>UI model names"] -.-> p26 & p27 & p28 & p29 & p30
```

*Figure: Where the decisions land, and the design and names each page follows.*

## Confirmed by Pablo, 11 December

| # | Decision | Pages |
| --- | --- | --- |
| D2 | Files in the user's own My Drive, chosen once in LifeBuckets' own folder list; from 12 December, the full `drive` scope, kept inside the chosen folder by LifeBuckets' own rule | [28](28-connect-a-folder.md), [29](29-close-copy-and-recovery.md) |
| D3 | Linked users pick a folder at their next Close day; the History-tab close retires for everyone | [29](29-close-copy-and-recovery.md), [09](09-close.md) |
| D4 | Local work always kept in the browser, with the persistent notice; sign-out keeps it; a browser without the tracker only explains ("Explain only") | [27](27-local-mode.md) |
| D5 | Not today is a white square; Still to do today restores the earlier color, or yellow | [02](02-shared-layout-and-states.md), [09](09-close.md), [20](20-bucket-workspace.md), [21](21-detailed-thinking.md) |
| D6 | Connecting uploads the tracker, the open day and every earlier local snapshot; each earlier day's browser copy stays after its upload ("Keep in browser too") | [28](28-connect-a-folder.md) |
| D7 | Close account offers a download and guidance, and changes no file or sharing. A local-only account's browser copy is deleted after the download is offered ("Delete after download"). Closing also revokes LifeBuckets' Google access, Calendar and Tasks included ("Yes, revoke") | [30](30-close-account.md) |
| D8 | The assistant stays owner-only and is blocked in local mode | [27](27-local-mode.md) |
| – | Close's tiles: planned, done, under control, not today, to resolve; green has its own count and doesn't block ("Own count (Rec.)", [07 page 41](../../07-planning/41-sprint-012-backlog.md)) | [09](09-close.md) |

D1 names the sprint. The brief's wording is used as given: the local notice, the copy's name, and the four recovery cases.

## Pablo's Drive architecture, 12 December

**Confirmed by Pablo**, after an external review. Connect Google Drive is its own step after the LifeBuckets sign-in: the server's consent pop-up, then LifeBuckets' own folder list (which replaced Google's Picker), with no browser-only Drive mode (28). The three controls are kept apart, each with a line saying what it does: Disconnect Google (named for all of Google, since its revoke ends every scope, 05), Sign out and Close account (32, 30). "Drive needs approval" appears on every screen that needs Drive, and Close keeps the day open (32, 29). A different Google account is refused with its own message (28).

**No consequential operation without explicit authorization, and none silently** (**Confirmed by Pablo**, 12 December): [page 33](33-consequential-operations.md) lists each one with its confirmation. Who may use it (**Confirmed by Pablo**, 12 December, "Anyone locally"): anyone may register and use local mode, and only allowlisted Google accounts may connect Drive. The others see one calm line and keep working in the browser; `GET /api/registration` says so with `driveAllowed` (27, 28, 32). An unlisted linked user isn't migrated; their tracker stays untouched (29).

**Future agents, a note only:** under the full `drive` scope, Google's permission covers the whole Drive, so LifeBuckets' own root-folder rule is the main guard. Agents will stay inside the configured folder and delete nothing without the user's approval. SPRINT-012 has no screens for them.

## The full `drive` scope, 12 December

**Confirmed by Pablo** ("i agree with gpt general direccion"): the personal LifeBuckets asks for the full `drive` scope, and LifeBuckets' own rule keeps the backend inside the folder the user picks once. Applied:

| Page | What changed |
| --- | --- |
| [28](28-connect-a-folder.md) | "What approving allows" says plainly that Google's permission covers every Drive file, and that LifeBuckets works only inside the chosen folder, files added later included, and in a linked user's existing tracker where it already is (D3). A new line explains Google's "unverified app" warning before the pop-up: why it appears, that it's expected for now, and that the user can stop. "Who can see it" stays beside it |
| [32](32-account-menu-and-drive-approval.md), [30](30-close-account.md) | Disconnect Google and Close account end LifeBuckets' access to Drive, and to Calendar and Tasks once built |
| [29](29-close-copy-and-recovery.md), 32, 28 | Settled by 05: the folder is chosen in LifeBuckets' own folder list, not Google's picker; D3's step needs only the folder, and the recorded tracker opens by its ID where it is; Reconnect resumes with no picking; a tracker found in the folder can be used as it is, never overwritten; a copy that fails its check is kept as "(not verified)", never trashed |

11 owns Google's verification; page 28's warning line goes once Google has verified the app.

## Settled by 05 and the UI model

05's pages [24](../../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md) to [27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md) settle the membership, the local store, the folder and its checks, the upload, the close record, D3's single picker session, the challenge and the download. UI model pages [14](../ui-model/14-registration-states.md) to [22](../ui-model/22-accounts-api-proposal.md) name the states and screens, and the screens use those names and texts. Phase buttons work offline in local mode, since the same events and guards run on the browser's store.

**Every code has its text.** 26: `not_registered`, `already_registered`, `membership_changed`, `tracker_too_new`, `grant_ended`. 28: `not_invited` for Drive only, and `account_mismatch`, shown as `refused`. 29 and 03: `folder_needed`, `copy_failed`, `close_in_progress`, `changed_during_close`. 33: `outside_root`, `operation_not_allowed`. 30: `recent_sign_in_needed`, `challenge_invalid`, `challenge_expired`, `revoke_failed`. These are 05's names, which the UI model's pages 18, 19 and 22 use; the UI model's earlier names are retired.

## Still to confirm

- **11:** the exact address of Google's "Third-party apps with account access" page (30).
- **Pablo's dev walkthrough (S012-AC16)**, which replaced 06's Drive proof on 12 December: Google's unverified-app screen, the folder list, a found tracker, a copy and its "(not verified)" case, and Reconnect, checked live on dev.

## Proposed by GUI Specs

- The overview marks Not today with a grey dash (18), and Close's rows stay in place after a choice (09).
- CLOSE is accepted in any letter case (30), and "Reconnect Google" is the button for expired access (26, 29).
- **Still to do after Done** restores the color before Done while that change still waits on the device, and yellow otherwise, following the brief's "restore the previous red or yellow mark when known" (02).

## Questions for Pablo

GUI Specs has none of its own. Pablo answered the last one on 11 December: closing an account also revokes LifeBuckets' Google access (30). He also chose "Explain only" for a browser that doesn't hold the local tracker: no "Start again here" and no Connect a folder there (27).
