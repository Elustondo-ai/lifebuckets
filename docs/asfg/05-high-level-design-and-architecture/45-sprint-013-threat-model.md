# SPRINT-013: the threat model for hybrid access

This page is §9's threat model for the hybrid design of pages [39](39-sprint-013-hybrid-access-alternatives.md) to [44](44-sprint-013-trust-boundaries.md). Each threat names its control and the experiment or test that shows it works. Residual risks carry over from page 30, with one difference: the full `drive` grant's Drive-wide reach goes away.

**Status.** ASFG-05, planning only, 13 December 2026. 04 turns the "shown by" column into criteria; 06 runs experiments A to G.

```mermaid
flowchart LR
    t["Threat"] --> c["Control in<br/>LifeBuckets code"]
    t --> g["Control in Google:<br/>sharing or consent"]
    c --> e["Shown by an experiment<br/>or unit test"]
    g --> e
```

*Figure: Each threat needs at least one control, and every control needs evidence.*

## Threats and controls

| # | Threat | Control | Shown by |
| --- | --- | --- | --- |
| T1 | A user pastes another user's folder that is shared with our account | Owner check by permission ID, plus a unique folder binding (ADR-12) | F (cross-tenant), unit tests |
| T2 | A request names another member's file ID | Resolve the bound root by uid, then check ancestry; client IDs only choose among the member's own files | F |
| T3 | A shortcut or moved file leads outside the root | Shortcut and target checked; ancestry checked at each operation | F |
| T4 | The callback is forged, or a code is replayed or bound to the wrong account | State in the database, single use, bound to uid and regId; `account_mismatch`; immediate exchange | Unit tests |
| T5 | OAuth codes appear in request logs (F5) | Static callback page with a body POST, plus a log exclusion (ADR-15) | 11's log check |
| T6 | A refresh token is stolen from Firestore | KMS encryption bound to the uid; the client secret is needed too; the reach is only `drive.file` files | Unit tests; 11's IAM review |
| T7 | The backend is compromised | The integration account reaches every shared folder; the runtime identity reaches tokens. Mitigations: least privilege, audit, revoke, the allowlist. Residual: all shared folders until users unshare | Accepted risk, documented |
| T8 | The integration account is misused, say by a key leak | No keys exist; only the runtime identity may impersonate it | 11's IAM review |
| T9 | A user shares the folder publicly, exposing it beyond LifeBuckets | Warning at binding and when it is found later; never advised | Page 42, 08's copy |
| T10 | A document carries a prompt injection to the assistant | No tools or write path; a named screen is recommended practice (page 47 lowered page 38's fail once full drive is retired) | Held until after the dev test, per 00 |
| T11 | Consequential operations through the Editor role | No code path for delete, trash, sharing or moves (page 44) | Unit tests on the closed list |
| T12 | A grant or share ends silently, or one revoke ends another (a revoke ends every grant the account holds for our project: Google's web-server guide, and G3) | `invalid_grant` gives `grant_ended` and deletes the record; 403 or 404 gives `folder_unshared`, including a share a move dropped (06's finding 10); nothing falls back to the other identity; a refused callback revokes only the member's own grant when none is stored, never on `account_mismatch` (page 43) | G, unit tests |
| T13 | A broad grant survives migration | Revoke the full-drive grant before re-consent, and confirm only `drive.file` is stored | Migration check, with 11 |
| T14 | Data goes to OpenAI beyond the feature | Owner-only, screen-scoped, `store=False`, disclosed (page 31) | Existing tests |
| T15 | An Editor of one member's folder registers a subfolder they own, and the two roots overlap (raised by 09) | `folder_nested` at registration; ancestry walks stop at another member's root; discovery skips it | F, unit tests |
| T16 | Strangers share folders with our account, or abandoned registrations leave shares | Never list the account's shared-with-me; reach folders only through a bound ID; remove its own permission from unbound folders if G allows | F, G |
| T17 | A new root contains another member's existing root | Registration scans the new root's subfolders and refuses with `folder_contains_other`, failing closed beyond 1,000 folders; every later walk stops at another member's root | F6, unit tests |
| T18 | An item the integration account owns inside a member's tree keeps its access, and inherited access to everything later placed inside it, after the member unshares; only the account can trash it (06's D4; Google's docs say service accounts own nothing, so this is undocumented) | The account's client has no create or copy path, proved by a code test; a walk that meets an item the account owns flags it in the audit, and nothing is created or moved into it; its removal by the account needs Pablo's yes | D4, unit tests |
| T19 | Another person makes a folder in a member's root limited (inherited access off) and shares it directly with our account, so LifeBuckets could show the member a folder they can't open (google-verification, from Google's limited-access guide) | The walk skips any folder with `inheritedPermissionsDisabled` true that the member doesn't own, with everything under it, as T15 does (page 44) | Unit tests; a dev check in phase 2 |

## At scale: one integration account for 10,000 users (Pablo's A2)

- **Blast radius.** Anyone who can mint the account's tokens, through the runtime identity or a wrong IAM grant, can read and edit every file in every member's shared folder. Unless an owner has turned re-sharing off, they can also share those files onward. That is all members at once, with nothing outside their folders.
- **Detection.**
  - Token requests are Data Access audit logs, which are off by default. 11 turns them on for `iam.googleapis.com` and alerts on any caller but the runtime identity, or on unusual volume.
  - LifeBuckets' own audit records flag spikes of reads, `outside_root` refusals and unbound folder IDs.
  - Drive has no Cloud Audit Log, and none is documented for personal accounts. But each user can see our account's edits, moves and shares in Drive's Activity panel, so the help page says so.
- **Response.**
  - Disable the account, which is 11's kill switch, and remove Token Creator from the runtime identity.
  - Tell members.
  - Moving to a new account means every member shares their folder again, which is the real cost at scale.
- **Evolution, with no redesign.** From day one, the membership records which integration account the member shared with, and step 2 shows that one. Sharding later means more accounts, one per cohort, assigned at registration. The router already picks the account from the membership, so the component interface stays the same.
  - **Quota is a separate limit.** Sheets counts the integration account as one user for every tenant, so tracker calls use each member's own grant (page 41). Drive does the same for its per-user quota units, which the account's discovery across all tenants shares; on the Standard tier, Drive grants more only through the Scaled Tier. The project-wide caps limit all members together, and 11 reads the project's actual quotas rather than assuming them. Only Google raises a cap, through a reviewed quota request that needs a paid billing account and isn't guaranteed, never through more projects or accounts. Batching (page 21) lowers use meanwhile.
  - **Limits of sharding.** It is for isolation, never for quota: Google's Terms forbid getting around documented limits, so more quota is asked of Google. 11 checks the project's service-account quota first.
  - **What a shard contains.** A mis-grant or the misuse of one account touches one cohort. A full backend compromise still reaches every cohort while the runtime identity holds Token Creator on all of them, unless each cohort gets its own impersonator.

## What gets better, and what gets worse

- **Better:** a stolen refresh token or a backend bug no longer reaches the whole Drive, only `drive.file` files and the shared root, which Google enforces. Users can see and end both grants in Google.
- **Worse:** one integration account is shared across all members, so a backend compromise reaches every shared folder at once (T7). Tenant isolation now depends on our binding and checks (T1, T2), so 04 should give them the strongest tests.
