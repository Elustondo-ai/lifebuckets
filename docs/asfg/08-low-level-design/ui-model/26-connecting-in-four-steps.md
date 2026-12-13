# Connecting in four steps: states and events

SPRINT-013 replaces [page 16](16-connecting-a-folder.md)'s full-Drive Connect with four steps. The user chooses a folder they own, shares it with LifeBuckets' integration account as an Editor, pastes its link for the server to check, and allows file creation. This page names the states and events from the intro to `linked`. The other SPRINT-013 pages cover step 3's checks and the folder binding ([page 27](27-checking-the-folder.md)), the two permissions after connecting ([page 28](28-two-permissions-after-connecting.md)), Disconnect ([page 29](29-disconnect-and-sharing.md)), the move off full Drive ([page 30](30-moving-off-full-drive.md)), and the routes and codes ([page 31](31-sprint-013-routes-and-codes.md)).

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013, "Constrained Google Drive Integration". Planning only: not reviewed, not built. It follows GUI 34 and 35, 05's pages 41 to 44, 03's S013-US01 to US10, and 04's S013-AC01, AC02, AC06 and AC15.

**Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the four steps, with explicit sharing and a pasted folder URL; five checks on the backend, as the integration account; folders the signed-in user owns only, and no Drive tree; one sprint in seven phases; and Q12's narrow create-then-place exception, only if experiment C6 shows it is needed. Everything else is **Proposed** by 08 or **Open**. The model is unproven until experiments A to G pass (S013-AC20), so page 16 stays dev's working flow. It builds on pages 14 to 25, written for SPRINT-012 on Pablo's D1 to D8 of 11 December. Sprint 010 built the earlier version, last at `7a338b8`.

```mermaid
stateDiagram-v2
    direction LR
    intro --> choose: Start
    intro --> notopen: driveAllowed false
    choose --> share: Next
    share --> link: Next
    link --> link: a check fails, Check again
    link --> allow: folder found, Next
    allow --> allow: blocked, cancelled, other account
    allow --> finishing: file creation allowed
    finishing --> interrupted: a step fails
    interrupted --> finishing: Continue setup
    finishing --> connected: state linked
```

*Figure: The connect's states, called `connecting` as a whole. Back reopens the step before, and a done step can be reopened. Until `finishing` switches storage, the browser stays the live source.*

## The states

| State | Shows (GUI) | Events, and where they lead | Server |
| --- | --- | --- | --- |
| `intro` | GUI 34's intro, Why both? | Start → `choose`; Not now changes nothing | – |
| `notopen` | "Google Drive isn't open to your account yet." | Back to my day; the member stays `local` | `driveAllowed: false`; any later step answers 403 `not_invited` |
| `choose`, step 1 | Use a folder you own in My Drive; Open Google Drive ↗ | Next → `share`; Back | Nothing. Only the tab keeps the step |
| `share`, step 2 | `{integration address}`, with Copy | Next → `link`; it checks nothing. Back. While the address can't load, the state is `address-missing`, with Try again, and Next stays disabled | The address comes from `GET /api/registration` |
| `link`, step 3 | The folder link field, Check folder | Check folder or Check again → `checking`. That leads to `found`, `warned` or one refusal ([page 27](27-checking-the-folder.md)). Use another folder | `POST /api/drive/folder` makes or renews the member's 15-minute claim |
| `allow`, step 4 | GUI 35's own words; Allow file creation | → `consenting` (pop-up) → `finishing`. Or one of: `popup-blocked`; `not-allowed` (`file_permission_missing`); `mismatch` (`account_mismatch`); `too-broad` (`scope_too_broad`, for 05). Each keeps steps 1 to 3 | Consent start needs a live claim or a binding, else 409 `folder_needed`. The static page POSTs the code (ADR-15) |
| `finishing` | GUI 35's progress list | `owner-check` (if still pending), then `binding`. Then page 16's `choose-tracker`, `creating`, `verifying`, `switching`, `uploading` | `POST /api/drive/setup`, with no folder ID: the server uses the member's claim |
| `interrupted` | "Connecting your folder didn't finish…" | Continue setup → `finishing`, reusing what was made (US09). Cancel setup → `intro` | Cancel drops the claim and revokes the grant just given (Proposed by 08) |
| `connected` | "Folder shared ✓ · File creation allowed ✓" (US06) | Open folder ↗, Open in Google Sheets ↗, Continue | `registration.state` is `linked` |

**What `creating` makes.** It makes the tracker with the member's `drive.file` grant, so the user owns it, and History too if experiment D allows. What discovery finds is read and updated through the share (05's page 41).

**Under Q12's exception,** a file made at the top of My Drive and then moved in counts as created only once it is verified inside the folder. If the move fails, the page says where the file is, and a retry finds it by its tag (05's page 40; the wording is GUI Specs').

## Which flow the page shows

- `GET /api/registration` adds two fields, for 05, as GUI 34 asks: `flow`, either `four_steps` or `legacy`; and `integrationAddress`, sent only with `four_steps` and `driveAllowed: true`. The page never chooses. `legacy` opens page 16, unchanged, until Pablo retires full Drive (Q4).
- **Open for 05:** one setting per environment, or one per account. Recommended: per account. Then the test accounts reach the four steps, while dev's working registration stays as it is for everyone else (S013-AC20, AC22).

## Across a reload or a second tab

- **Steps 1 and 2 leave nothing on the server.** The tab's session storage keeps only the open step, keyed by uid and `regId` (Proposed by 08).
- **From step 3, the server decides,** through `connect` in `GET /api/registration` (for 05). `claimed` reopens step 4, with the folder found; `granted` or `setup` opens `interrupted`; no claim reopens step 3 with an empty field, and a line that the check lapsed (the wording is GUI Specs').
- **The browser never stores** the link, a folder ID, the code or a token (S013-AC11). The local store and its queue stay as [page 15](15-local-storage.md) says, so local work is never at risk.
- **A pop-up left open across a reload** still POSTs its code, and the reloaded page finds `granted`. **A second tab** shares the same claim and grant, and its buttons are disabled while a request runs.
- **Open for 05:** how long a grant whose setup never finished is kept. GUI 35's "nothing is kept for long" needs a number.
