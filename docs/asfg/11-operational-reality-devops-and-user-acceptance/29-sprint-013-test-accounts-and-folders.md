# SPRINT-013: disposable accounts and test folders for experiments A to G

This page lists what 06's experiments A to G (assignment §8) need on dev, so they run on ordinary personal accounts and never on a real user's Drive. The identity is on [page 28](28-sprint-013-integration-identity-and-consent.md); 06 owns the proof plan and the pass rules.
**Status.** ASFG-11, 13 December 2026. Planning only: nothing created. Pablo creates and operates every account and folder. Agents never sign in to them or type their passwords. Records name folders, never their IDs or the accounts' addresses.

```mermaid
flowchart TB
    subgraph t1["T1, test account (owner)"]
        root["LB013-root<br/>shared: Editor"] --> n["Nested/"]
        priv["LB013-private<br/>not shared"]
    end
    subgraph t2["T2, second test account"]
        r2["LB013-T2-root<br/>shared: Editor"]
    end
    sa["lifebuckets-drive (dev)"] --- root
    sa --- r2
    sa -. "must fail" .-> priv
```

*Figure: Two tenants share with one dev integration account. The private folder is never shared.*

## Accounts

| Name | What it is | Dev allowlist | Used for |
| --- | --- | --- | --- |
| T1 | Pablo's 4 December test account ([page 24](24-sprint-012-test-accounts-and-first-close.md)) | Already listed | Owner of the main folders: A to G |
| T2 | A second consumer account Pablo creates, never used elsewhere | Add one entry (agent, after Pablo's yes) | The other tenant in F's cross-tenant tests |
| P1, P2 | Two more disposable consumer accounts for 08's people test (08 page 36), separate from T1 and T2 | One entry each, written by an agent through Firestore REST `createDocument` as on page 27, **after Pablo's yes**; addresses never recorded | The people test only |
| SA | `lifebuckets-drive` on dev (page 28) | n/a | The folder collaborator |

Pablo's main account and the family testers' accounts are **not** used: they are real users.

## Folders and files (made by hand in Google Drive, before the run)

| In | Folder or file | Settings | Experiments |
| --- | --- | --- | --- |
| T1 | `LB013-root` holding `Existing Doc`, `Existing Sheet`, and `Independent file` (made in the Sheets app) | Shared with the SA as **Editor**; general access Restricted | A, B, C, E, G |
| T1 | `LB013-root/Nested/` with `Nested Doc`, and `Later file` added by T1 **after** sharing (06 page 18 *) | Inherits the share | A (files created independently), D |
| T1 | `Nested/Deep/` with `Deep Sheet`, a second level (*) | Inherits the share | A discovery, F ancestry check |
| T1 | `LB013-private` with `Private Doc` and `Private Sheet` | **Not shared** | F: both credential paths must fail |
| T1 | A shortcut in `LB013-root` that points to `Private Doc` | n/a | F: shortcuts out of the root |
| T1 | `Moved Doc`: **created by T1's token in C** (not by hand), then moved from the root to `LB013-private` during F, so the `drive.file` path still reaches it | n/a | C, F: files moved out |
| T1 | `LB013-viewer` with one file (*) | Shared with the SA as **Viewer** | F4: fails the effective-editing check |
| T2 | `LB013-T2-root` with one Sheet | Shared with the SA as Editor | F: T2 submits T1's root and T1 submits T2's; both refused. G2: can the SA delete its own share (Q8) |
| T2 | `Shared to T1` (*) | Shared with T1 and the SA as Editor; owned by T2 | F4: fails the owner check when T1 submits it |
| T1 → T2 | During F, T1 also shares `LB013-root` with T2 as Editor, and T2 creates `T2 inside` in it | T2's submission of `T2 inside`; then T1 re-submits `LB013-root` while `T2 inside` is T2's registered root | F6: both refused, `folder_nested` for the first and `folder_contains_other` for the second |
| T1 | A `To drag` set outside every shared folder: `Drag Doc`, `Drag Sheet`, and `Drag folder/Drag sub/Drag file` | Not shared. Only if C1 fails: T1 drags them into `LB013-app-root` (created by T1's token) and makes `Made sub` there in Drive | C3 (06 page 22) |

## Grants and how they end

- **E (offline):** T1 connects with `drive.file`, and Pablo closes the browser before the server-side checks.
- **G (revocation):** Pablo removes the SA's share from `LB013-root`. Then Pablo removes LifeBuckets in T1's Google Account under third-party connections. The app's Disconnect must cover both.
- **Cleanup after the sprint, with Pablo's yes.** Pablo revokes T1's and T2's grants and trashes every LB013 folder, `LB013-app-root`, the `To drag` set, and `Adopted tracker` with C4's copies included. Pablo removes T2's Editor share on `LB013-root`. If C6 ran, Pablo confirms its brief share of one Doc with the SA is gone. An agent deletes the T2, P1 and P2 allowlist entries and removes I3's role, if granted (page 28). Disconnect deletes the credential records.
- **Proof client grants.** 06's earlier P2 used the "LifeBuckets Drive proof" client. Its `drive.file` grants end when that client is deleted (page 28).

## 06's local harness (agreed with 06 on 13 December)

- **Accounts.** U1 is T1 and U2 is T2. 06's proof plan is on its pages 17–21. 11's migration check M is a read-only `isAppAuthorized` check during M3–M4, outside the gate (06 page 20). The real users' accounts and the one stored full-drive grant are left alone.
- **Identity.** `lifebuckets-drive` (page 28) exists since 13 December. The deployed endpoint gets its tokens through `lifebuckets-chat`; I3 isn't needed.
- **OAuth client (agreed by 06 and 09, 13 December).** Pablo creates a Web client, "LifeBuckets hybrid proof", with one redirect, the static page `https://lifebuckets-dev.web.app/proof-callback.html` (it POSTs the code to `/api/proof/callback`), and **no JavaScript origin**. It requests `openid` and `drive.file`. Its secret is `lifebuckets-hybrid-proof-client-secret` in `northamerica-northeast1`, readable only by `lifebuckets-chat`. Pablo enters the value (page 27), and it is disabled after the proof.
- **Picker key.** Not used: Pablo ruled out the Picker and browser-held Google tokens on 13 December. "LifeBuckets Drive proof (Picker)" is deleted at clean-up (page 32, S13).
