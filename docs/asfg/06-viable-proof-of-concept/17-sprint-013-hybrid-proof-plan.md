# SPRINT-013 hybrid access proof: the plan

Status: plan only. ASFG-06 wrote it on 13 December 2026 for 07's [brief](../07-planning/44-sprint-013-planning-brief.md), as deliverable 8 of Pablo's assignment. Nothing has run. The experiments are phase 1 of "SPRINT-013 — Constrained Google Drive Integration", run on deployed dev as Pablo decided, and each session starts only after Pablo's yes. Phase 2 is the go/no-go gate with Pablo's review (07's page 46). [Page 18](18-sprint-013-hybrid-proof-setup.md) has the setup, [page 19](19-sprint-013-experiments-a-to-d.md) experiments A to D, [page 20](20-sprint-013-experiments-e-to-g.md) E and F, [page 23](23-sprint-013-experiment-g-revocation.md) G, [page 22](22-sprint-013-if-c1-fails.md) the follow-up steps if C1 fails, [page 21](21-sprint-013-proof-gate-and-options.md) the gate and Pablo's options. [Pages 15](15-sprint-012-drive-proof-steps.md) and [16](16-sprint-012-drive-proof-docs-research.md) are the baseline.

**Pablo's binding decision, 13 December** ([07's page 46](../07-planning/46-sprint-013-pablos-decisions.md)):
- The user pastes the folder's URL. The integration service account (the SA) checks five things on the backend and accepts only folders the user owns.
- Whether `drive.file` can create in that folder is to be found out separately. Pablo's sprint authorization makes four points non-negotiable (07's page 46): no Google Picker, no Google access token in the browser, no full-Drive authorization, and no production change.
So experiment C1 is the central question. Pablo's question A1, creating a file at the root of My Drive and having the SA move it into the folder, is a follow-up step if C1 fails.

**Hypothesis.** On an ordinary personal Google account, a folder shared with the keyless SA lets LifeBuckets find, read and update what is inside it. A `drive.file` grant lets it create Docs and Sheets that the user owns in that same folder, without the Picker. Google enforces both limits, and LifeBuckets' checks stop the access Google would still allow, such as another user's folder shared with the same SA.

**Kept narrow.** On 12 December Pablo dropped proofs of things known to work (page 15). Most of A to G only confirm Google's documentation, so they run once, as one short scripted pass. Page 22's follow-up steps (create then place, and the app-made folder) run only if C1 fails.

```mermaid
flowchart TB
    user["T1, personal<br/>Google account"] -->|"shares folder<br/>as Editor"| sa["Integration SA<br/>keyless"]
    user -->|"consents to<br/>drive.file"| oa["T1's drive.file<br/>token"]
    sa -->|"A, B: read,<br/>update"| chk["LifeBuckets check:<br/>root, tenant, shortcuts"]
    oa -->|"C, D: create<br/>(unknown)"| chk
    chk -->|"F: only inside<br/>the root"| root["T1's LifeBuckets<br/>folder"]
    classDef unk fill:#fef3c7,stroke:#b45309,color:#1f2937
    class oa unk
```

*Figure: The two access paths into one folder, both through LifeBuckets' own check. The amber path, creating files with `drive.file` in a folder the user made, is where Google's pages are silent.*

| Experiment | What it settles | Known or unknown | What it decides |
| --- | --- | --- | --- |
| A, discovery | The SA lists and reads the tree, including files added later | Confirms: permissions flow down from a folder ([manage-sharing](https://developers.google.com/workspace/drive/api/guides/manage-sharing), "How permissions propagate") | The SA does all discovery |
| B, editing | The SA edits a Doc and a Sheet; the owner stays T1 | Confirms an Editor's documented rights | Updates go through the SA |
| C, creation | `drive.file` creates a Doc and a Sheet in the registered folder with no Picker (C1); a native copy of a tracker LifeBuckets didn't make (C4); `appProperties` across the two identities (C5) | **Unknown:** no Google page says an app may create in a folder it didn't make and was never given (page 16) | Whether Pablo's four steps work as decided, or the evidence goes back to Pablo |
| D, nested | Creating in existing subfolders and making new ones; the SA moving a file | **Unknown,** except that an SA can't own files ([errors](https://developers.google.com/workspace/drive/api/guides/handle-errors), `storageQuotaExceeded`) | Where LifeBuckets may write |
| E, offline | With no browser open: SA updates, a token refresh, a create | Confirms SPRINT-012's refresh flow | The credential lifecycle; reusing SPRINT-012's KMS store |
| F, negative | Google denies both paths outside the root; the five checks bind only T1's own folder, with no nesting; LifeBuckets refuses the rest | Google's denials confirm page 16. **Unknown:** whether the owner check by Drive permission ID works, with `about.get` under `drive.file`, and whether Firebase's and the callback's Google subject agree. The owner's email ([User](https://developers.google.com/workspace/drive/api/reference/rest/v3/User), `emailAddress`) is only observed | Pablo's binding as decided; tenant isolation |
| G, revocation | Unsharing and revoking each stop their path | Confirms. **Unknown:** whether the SA can remove its own share, and what a new consent reaches | Disconnect (07's Q8) and migration (§7) |

**Coordination.**
- 11 answered on its [page 29](../11-operational-reality-devops-and-user-acceptance/29-sprint-013-test-accounts-and-folders.md): the accounts are T1 and T2, the SA is `lifebuckets-drive`, and the client is a new one. These pages use 11's names.
- 11's page 29 now lists 06's four extra items.
- 05 confirmed the mapping, and agreed the expected behaviour of the follow-up steps. Its gaps and options ([page 39](../05-high-level-design-and-architecture/39-sprint-013-hybrid-access-alternatives.md), [page 40](../05-high-level-design-and-architecture/40-sprint-013-proposed-adrs.md), [page 42](../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md)) map to C, D, E, F and G.
- 07 added three requests, each now covered: 09's `appProperties` check (C5), nested registrations (F6), and the app-made folder (page 22's C3).
- 11's experiment M is on page 20, outside the gate.
- 09 agreed the proof endpoint and its callback (page 18). Pablo's four requirements on ownership (13 December) are covered: one identity namespace and failing closed (F4), overlap both ways (F6), and isolation on every operation (F5, and F6's moved folder). Pablo's Q12 conditions for create-then-place are C6's pass rule (page 22).
