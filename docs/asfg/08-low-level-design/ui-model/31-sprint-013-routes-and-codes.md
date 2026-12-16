# SPRINT-013: routes and codes for the four steps

These routes and codes go beyond [page 22](22-accounts-api-proposal.md)'s. They serve the four-step connect, the two permissions, the sharing check and the move. 05 designs the server on its pages [41](../../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md) to [44](../../05-high-level-design-and-architecture/44-sprint-013-trust-boundaries.md). This page gathers what the screens need, and marks "for 05" whatever 05's pages don't name yet.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. Codes come from 05's pages 42 and 43 and from GUI 35 and 36. The five checks are **Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)); everything else is **Proposed**. 05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md) settled the fields, routes and codes the same day, the `checked` stage included. Page 22's routes and codes stay for the legacy flow until the four steps replace it. Updated the same day for 05's revised pages 41 and 42: the claim comes when consent starts, an ended grant stops the tracker too, and page 33's copy adds one code.

```mermaid
flowchart LR
    p["Browser, with its regId"] --> r["GET /api/registration:<br/>flow, integrationAddress,<br/>connect, legacyGrant"]
    p -- "step 3" --> f["POST /api/drive/folder"]
    p -- "step 4" --> c["POST /api/drive/consent"]
    cb["Static callback page"] -- "code in the body" --> k["POST /api/drive/callback"]
    p -- "the finish" --> s["POST /api/drive/setup"]
    p -- "bands, sharing check" --> a["GET /api/drive/access"]
    p -- "Disconnect, the move" --> d["POST /api/drive/disconnect"]
```

*Figure: What the four steps call. No request carries a Google token, an identity choice, or a folder ID the server trusts (05's page 44).*

## Routes

| Route | What the screens rely on | Page |
| --- | --- | --- |
| `GET /api/registration` | Adds four fields, settled on 05's page 48. `flow` is `four_steps` or `legacy`, set per account by 11. `integrationAddress` comes only with `four_steps` and `driveAllowed`. `connect` is `{stage, folderName, expiresAt}`, present while a claim or an unfinished setup exists; `stage` is `checked`, `claimed`, `granted` or `setup`. The fourth is `legacyGrant` | [26](26-connecting-in-four-steps.md), [30](30-moving-off-full-drive.md) |
| `POST /api/drive/folder` | Takes `{link}`. A 200 gives `{folderName, owner, warning, expiresAt}`: `owner` is `passed` or `pending`, and `warning` may be `folder_public`. Otherwise, one refusal. It keeps the member's one check record for 15 minutes and makes no claim | [27](27-checking-the-folder.md) |
| `POST /api/drive/consent` | Returns Google's authorization URL for `drive.file` and `openid` only, with a single-use state bound to the uid and `regId`, valid for 10 minutes. Needs a live check record or a binding, and makes the 15-minute claim (05's pages 42 and 48) | [26](26-connecting-in-four-steps.md) |
| `POST /api/drive/callback` | Comes from the static callback page, which loads nothing from other sites, sends no referrer and clears the code from its address (ADR-15). The page then tells the opener, which also rereads `GET /api/registration`, so a lost message is harmless | [26](26-connecting-in-four-steps.md) |
| `POST /api/drive/setup` | The finish, with a request key: the owner check, the binding, the choice at page 33's offer, and the local tracker up to 256 KB. It takes no folder ID, since the server uses the claim | [26](26-connecting-in-four-steps.md) |
| `GET /api/drive/access` | `{sharing, files}`, for the bands, Check again and the sharing check. It touches only the bound folder, at most once every 10 seconds per member | [28](28-two-permissions-after-connecting.md), [29](29-disconnect-and-sharing.md) |
| `POST /api/drive/disconnect` | As on page 22, now revoking the `drive.file` grant. With Q8's version (b), our account also removes only its own share. It answers with `access` | [29](29-disconnect-and-sharing.md), [30](30-moving-off-full-drive.md) |

## Codes beyond page 22

| Code | When | Page |
| --- | --- | --- |
| 400 `not_folder_link` | The pasted text isn't a Drive folder link | 27 |
| 422 `not_a_folder`, `reason` `file` or `shortcut` | Check 2 | 27 |
| 409 `folder_trashed`; 409 `folder_not_shared` | Check 1 | 27 |
| 409 `folder_not_editable` | Check 3 | 27 |
| 403 `not_folder_owner` | Check 4, at step 3 or at `owner-check` | 27 |
| 409 `folder_in_use`, `folder_nested`, `folder_contains_other`, `folder_too_large` | Check 5, or a folder another member claimed | 27 |
| 502 `drive_unavailable` | Google didn't answer a check | 27 |
| `denied` | Consent cancelled or denied | 26 |
| `scope_missing` | The Google Drive box left unticked on Google's screen; GUI 35 says which box to tick (06's finding 12) | 26 |
| `scope_refused` | Google returned a grant holding broader Drive access; nothing is stored or used (S013-AC07). It arises only from an old full-Drive grant, so the page returns to the move's `revoking` | 26, 30 |
| 409 `folder_needed` | As on page 22; also consent started with no live check record or binding | 26 |
| 409 `folder_unshared` | Our account can't reach the folder, or has lost Editor | 28 |
| 403 `grant_ended`, `reason` `ended`, `disconnected` or `move_needed` | Each refuses every tracker route and every create, since the member's grant reads and writes the tracker (05's page 41) | 28, 29, 30 |
| 502 `sharing_remove_failed` | Q8's version (b) couldn't remove our share | 29 |
| 409 `changed_during_copy` | The old tracker changed twice during page 33's copy; the new one isn't switched in | 33 |

`not_invited` now answers at steps 3 and 4, at setup and at Reconnect (S013-AC01). Logs keep page 22's rule, and carry no code, link or folder name (ADR-15).
