# 09: SPRINT-013 feasibility, page 2 of 2: sizes

Sizes are 09's build effort, with unit and browser tests, before review. **S** under a day, **M** 1–2 days, **L** 3–5 days, **XL** over a week, or open until an experiment answers. Pablo's decisions and 11's setup aren't counted.

```mermaid
flowchart LR
    gate["Gate: 1 M, 2 S, 3 M<br/>real Google, test accounts"] --> core["Server: 4 L, 7 M, 8 M"]
    core --> flow["Flow: 5 L, 6 L, 9 M, 10 M"]
    q1["Queue part 1, next to the flow<br/>F1 S, F3 S, F5 S"] -.-> flow
    q2["Queue part 2, a parallel app track<br/>R7 M, R3 with R6 M, R2 S, R4 S, F2 S, R8a S, F4a S"]
```
*Figure: the gate comes first. Part 1 of the queue sits next to code the flow changes (dotted: placement, not a dependency); part 2 doesn't.*

## The ten mandatory candidates (§15)

| # | Candidate | Size | Why |
| --- | --- | --- | --- |
| 1 | Hybrid proof of concept | M | A throwaway script for experiments A–G, using the integration account and a drive.file token, run with 06 on disposable accounts. 11's account, consent screen and test users come first. |
| 2 | Service-account folder access | S | Experiments A, B and the account's side of F, on top of 1. |
| 3 | drive.file file creation | M | Experiments C and D. D (nested folders, the Picker) is the open one: XL if a Picker prototype is needed. |
| 4 | Credential routing | L | The integration token, routing per operation, the identity in the audit, the settings, and the two-identity simulator. |
| 5 | Four-step registration | L | Four screens (copy the address, paste the link, validation states, consent), the link-check route and the new state. XL with a Picker. |
| 6 | Tracker creation or discovery | L | Discovery is reused. Creation becomes "member creates, account fills", with Firestore IDs so a retry finds its files. Includes Close day's copy and snapshot uploads, an M of its own. |
| 7 | Root-folder validation | M | The walk and the shortcut rule carry over. Their tests run again as the account, plus the owner check and the claim. |
| 8 | Tenant isolation, negative tests | M | Python and browser cases for both identities: outside files, foreign IDs, shortcuts out, moved files, another member's folder. |
| 9 | Revocation and disconnection | M | A "folder access ended" state; Disconnect handles both mechanisms; the account leaves the folder once 05 decides how. |
| 10 | Migration from full drive | M | A flow marker, revoke then re-consent, D3 trackers moved into the folder, the legacy flow kept behind a setting. |

**Together: XL**, more than SPRINT-012's server work (T4–T6), because registration and the copy path are rebuilt. In days: 13–23 for candidates 4–10 (08's T2–T8), plus phase 1's experiments at 4–6 net of the 3 days they share with T2 and T3: **about 17–29 days for the one sprint**, before the gate, people tests and Pablo's acceptance. With 06's proof switches, the subject check and Q9's working copy (if Pablo agrees) it is 18–31; with 08's queue (Q3): A +1.5 days (19.5–32.5), B +2.5 (20.5–33.5), C +3–4 (21–35); C6 adds about 1 if it runs. Order: 1–3 as the gate, then 4, 7 and 8, then 5, 6, 9 and 10. If C or D fails, stop at the gate, as §15 says.

## 08's dev-test queue

| Item | Size | Note |
| --- | --- | --- |
| F1 | S | Carry `already` into the first `ready`; add the `linked_no_folder` case to DC-33. |
| F3 with R1 | S | SyncChip: no Sync now when local; Connect only when `driveAllowed` and online; one browser check. |
| R7 | M | Close's full-width list with segmented choices, the 320 px labels, and their browser checks. |
| R3 with R6 | M | One naming rule for every mark on every screen. Some marks already follow it; specs that find a mark by name change where the name does. |
| R2, R4, F2, R8a | S each | One line each in ☰ and the overview. F2 once Pablo picks. R8a shows the close's counts. |
| F5 | S | The callback already redirects at once to `/?drive=<outcome>` and logs only the outcome. The code shows only in Cloud Run's request log, so the fix is 11's log exclusion; 09 adds one test. |
| F4a | S | One log line giving why the upload resume stopped. |

**Queue together: M to L, about 3–4 days** (08's finer sizes are in 09's reply to 08). None is redone by the hybrid work: F3's Connect button stays (only the screen it opens changes), F5's callback stays, F4a's client resume stays. F1's `linked_no_folder` test changes only if migration retires that state. F1, F3 and F5 sit next to code the flow changes, so placing them with it saves a round of testing. The rest are daily screens, independent of it: a parallel track for GUI — React, or the next sprint. R5, R8b and R9 are parked and not sized.
