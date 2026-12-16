# Connecting in four steps: states and events

SPRINT-013 replaces [page 16](16-connecting-a-folder.md)'s full-Drive Connect with four steps. The user chooses a folder they own, shares it with LifeBuckets' integration account as an Editor, pastes its link for the server to check, and allows file creation. This page names the states and events from the intro to `linked`. The other SPRINT-013 pages cover step 3's checks and the folder binding ([page 27](27-checking-the-folder.md)), the two permissions after connecting ([page 28](28-two-permissions-after-connecting.md)), Disconnect ([page 29](29-disconnect-and-sharing.md)), the move off full Drive ([page 30](30-moving-off-full-drive.md)), the routes and codes ([page 31](31-sprint-013-routes-and-codes.md)), and copying a tracker into a new one ([page 33](33-copying-into-a-new-tracker.md)).

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013, "Constrained Google Drive Integration". Planning only: not reviewed, not built. It follows GUI 34 and 35, 05's pages 41 to 44, 03's S013-US01 to US10, and 04's S013-AC01, AC02, AC06 and AC15. Updated the same day for 05's revised pages 41 and 42: the claim now comes when consent starts, a found tracker gets page 33's offer, and the member's grant reads and writes the tracker LifeBuckets created. 05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md) then settled the fields, routes and codes.

**Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the four steps, with explicit sharing and a pasted folder URL; five checks on the backend, as the integration account; folders the signed-in user owns only, and no Drive tree; one sprint in seven phases; Q12's narrow create-then-place exception, only if experiment C6 shows it is needed; and his start terms: "No Google Picker. No Google access tokens in the browser. No full-Drive OAuth authorization. No production changes." No state on these pages shows a Picker. Everything else is **Proposed** by 08 or **Open**. The model is unproven until experiments A to G pass (S013-AC20), so page 16 stays dev's working flow. It builds on pages 14 to 25, written for SPRINT-012 on Pablo's D1 to D8 of 11 December. Sprint 010 built the earlier version, last at `7a338b8`.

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
| `link`, step 3 | The folder link field, Check folder | Check folder or Check again → `checking`. That leads to `found`, `warned` or one refusal ([page 27](27-checking-the-folder.md)). Use another folder | `POST /api/drive/folder` keeps the member's check record for 15 minutes; it makes no claim |
| `allow`, step 4 | GUI 35's own words; Allow file creation | → `consenting` (pop-up) → `finishing`. Or one of: `popup-blocked`; `not-allowed` (`denied` for a cancel or a denial; `scope_missing` for an unticked Google Drive box, where GUI 35 says which box to tick); `mismatch` (`account_mismatch`); `too-broad` (`scope_refused`: nothing is stored or used; it arises only from an old full-Drive grant, so the page returns to [page 30](30-moving-off-full-drive.md)'s `revoking`, which runs only after the member confirms). Each keeps steps 1 to 3 | Consent start needs a live check record or a binding, else 409 `folder_needed`, and makes the 15-minute claim. The static page POSTs the code (ADR-15) |
| `finishing` | GUI 35's progress list | `owner-check` (if still pending), then `binding`. Then `offer` if a tracker was found ([page 33](33-copying-into-a-new-tracker.md)), `creating`, `verifying`, `switching`, `uploading` | `POST /api/drive/setup`, with no folder ID: the server uses the member's claim |
| `interrupted` | "Connecting your folder didn't finish…" | Continue setup → `finishing`, reusing what was made (US09). Cancel setup → `intro` | Cancel drops the claim and revokes the grant just given, unless the member holds another live grant for our client (Proposed by 08; 05's page 48) |
| `connected` | "Folder shared ✓ · File creation allowed ✓" (US06) | Open folder ↗, Open in Google Sheets ↗, Continue | `registration.state` is `linked` |

**What `creating` makes.** It makes the tracker with the member's `drive.file` grant, so the user owns it and LifeBuckets reads and writes it through that grant; History too, if experiment D allows. `drive.file` can't reach a tracker found in the folder, so the finish offers to copy its data into a new tracker and leaves the found one untouched, or with Not now keeps using it through our account ([page 33](33-copying-into-a-new-tracker.md); Q9, **Confirmed by Pablo**). Other found files are read through the share (05's page 41).

**Under Q12's exception,** a file made at the top of My Drive and then moved in counts as created only once it is verified inside the folder. If the move fails, the page says where the file is, and a retry finds it by its tag (05's page 40; the wording is GUI Specs').

## Which flow the page shows

- `GET /api/registration` adds two fields, as GUI 34 asks, settled on 05's page 48. `flow`, either `four_steps` or `legacy`, is set per account on the allowlist entry, by 11. `integrationAddress` is the integration account recorded on the membership, sent only with `four_steps` and `driveAllowed: true`.
- The page never chooses. `legacy` never starts a full-Drive consent: it only keeps an already-linked member's grant working until their move, so new connects wait for `four_steps`, and a `local` member on `legacy` sees `notopen`'s line (Proposed by 08). Pablo's start terms rule out full-Drive consent, which 00 reads as Q4 answered (07's page 46).

## Across a reload or a second tab

- **Steps 1 and 2 leave nothing on the server.** The tab's session storage keeps only the open step, keyed by uid and `regId` (Proposed by 08).
- **From step 3, the server decides,** through `connect` in `GET /api/registration` (05's page 48). `checked` or `claimed` reopens step 4, with the folder found; `granted` or `setup` opens `interrupted`; no claim reopens step 3 with an empty field, and a line that the check lapsed (the wording is GUI Specs').
- **The browser never stores** the link, a folder ID, the code or a token (S013-AC11). The local store and its queue stay as [page 15](15-local-storage.md) says, so local work is never at risk.
- **A pop-up left open across a reload** still POSTs its code, and the reloaded page finds `granted`. **A second tab** shares the same claim and grant, and its buttons are disabled while a request runs.
- **An unfinished grant,** stored at the callback but never set up, is kept at most 24 hours, then deleted at the member's next request. It is revoked only if the member holds no other live grant for our client, since revoking may end the whole grant (experiment G checks). A daily cleanup job is backlog for production (05's page 48).
