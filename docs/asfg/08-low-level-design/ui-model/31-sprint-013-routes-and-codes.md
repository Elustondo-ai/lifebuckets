# SPRINT-013: routes and codes for the four steps

These routes and codes go beyond [page 22](22-accounts-api-proposal.md)'s. They serve the four-step connect, the two permissions, the sharing check and the move. 05 designs the server on its pages [41](../../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md) to [44](../../05-high-level-design-and-architecture/44-sprint-013-trust-boundaries.md). This page gathers what the screens need, and marks "for 05" whatever 05's pages don't name yet.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. Codes come from 05's pages 42 and 43 and from GUI 35 and 36. The five checks are **Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)); everything else is **Proposed** or **for 05**. Page 22's routes and codes stay for the legacy flow until Q4.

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
| `GET /api/registration` | Adds four fields, all for 05. `flow` is `four_steps` or `legacy`. `integrationAddress` comes only with `four_steps` and `driveAllowed`. `connect` is `{stage, folderName, expiresAt}`, present while a claim or an unfinished setup exists; `stage` is `claimed`, `granted` or `setup`. The fourth is `legacyGrant` | [26](26-connecting-in-four-steps.md), [30](30-moving-off-full-drive.md) |
| `POST /api/drive/folder` | Takes `{link}`. A 200 gives `{folderName, owner, warning, expiresAt}`: `owner` is `passed` or `pending`, and `warning` may be `folder_public`. Otherwise, one refusal. Repeats renew the member's one claim | [27](27-checking-the-folder.md) |
| `POST /api/drive/consent`, for 05 | Returns Google's authorization URL for `drive.file` and the sign-in scopes, with a single-use state bound to the uid and `regId`, valid for 10 minutes. Needs a live claim or a binding | [26](26-connecting-in-four-steps.md) |
| `POST /api/drive/callback` | Comes from the static callback page, which loads nothing from other sites, sends no referrer and clears the code from its address (ADR-15). The page then tells the opener, which also rereads `GET /api/registration`, so a lost message is harmless | [26](26-connecting-in-four-steps.md) |
| `POST /api/drive/setup` | The finish, with a request key: the owner check, the binding, the found-tracker choice, and the local tracker up to 256 KB. It takes no folder ID, since the server uses the claim | [26](26-connecting-in-four-steps.md) |
| `GET /api/drive/access`, for 05 | `{sharing, files}`, for the bands, Check again and the sharing check. It touches only the bound folder | [28](28-two-permissions-after-connecting.md), [29](29-disconnect-and-sharing.md) |
| `POST /api/drive/disconnect` | As on page 22, now revoking the `drive.file` grant. With Q8's version (b), our account also removes only its own share. It answers with `access` | [29](29-disconnect-and-sharing.md), [30](30-moving-off-full-drive.md) |

## Codes beyond page 22

| Code | When | Page |
| --- | --- | --- |
| 400 `not_folder_link`, for 05 | The pasted text isn't a Drive folder link | 27 |
| 422 `not_a_folder`, `reason` `file` or `shortcut` | Check 2 | 27 |
| `folder_trashed`, for 05; 409 `folder_not_shared` | Check 1 | 27 |
| 409 `folder_not_editable` | Check 3 | 27 |
| 403 `not_folder_owner` | Check 4, at step 3 or at `owner-check` | 27 |
| 409 `folder_in_use`, `folder_nested`, `folder_contains_other`, `folder_too_large` | Check 5, or a folder another member claimed | 27 |
| 502 `drive_unavailable`, for 05 | Google didn't answer a check | 27 |
| `file_permission_missing`, for 05 | Consent cancelled or denied, or the permission unticked | 26 |
| `scope_too_broad`, for 05 | Google returned a grant holding broader Drive access; nothing is stored (S013-AC07) | 26, 30 |
| 409 `folder_needed` | As on page 22; also consent started with no live claim or binding | 26 |
| 409 `folder_unshared` | Our account can't reach the folder, or has lost Editor | 28 |
| 403 `grant_ended`, `reason` `ended`, `disconnected` or `move_needed` (for 05) | `ended` refuses creates only; the other two refuse every tracker route | 28, 29, 30 |
| 502 `sharing_remove_failed`, for 05 | Q8's version (b) couldn't remove our share | 29 |

`not_invited` now answers at steps 3 and 4, at setup and at Reconnect (S013-AC01). Logs keep page 22's rule, and carry no code, link or folder name (ADR-15).
