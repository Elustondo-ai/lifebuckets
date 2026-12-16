# SPRINT-013 phase 1: Pablo's session script

What Pablo does, in which account, during the phase 1 session on deployed dev. It takes about half a day, and an hour more if C1 fails. It follows pages [18](18-sprint-013-hybrid-proof-setup.md) to [23](23-sprint-013-experiment-g-revocation.md). Pablo does every sign-in, consent and Drive action, and presses each step's button on the hidden `/proof` screen. 06 watches the screen's rows and reads the proof's log lines read-only, as on page 15. Agents never sign in as a user.

**Before the session:**
- 09 says the endpoint is deployed behind the flag.
- 11 confirms page 32's S1 to S10, including the audit logs (S8) and T2's allowlist entry.
- Pablo made the folders, sharing and "Adopted tracker" on 15 December (S7; page 18 lists the differences). Pablo confirms two things the screenshots didn't show: T1 and the integration account are Editors of "Shared to t1", and the Checks tab has its protected range.
- Pablo uses two separate Chrome profiles, "T1" and "T2", each signed in to that Google account only, and never Pablo's main account.
- Screenshots go to a folder outside the repository, with every email cropped.

```mermaid
flowchart TB
    s0["Setup, consent and<br/>registration: 15 min"] --> ab["A, B: 20 min"] --> c["C1, C4, C5: 30 min"]
    c -->|"C1 fails"| f22["C6, then C3: 60 min"] --> d
    c -->|"C1 passes"| d["D: 15 min"] --> f["F: 60 min"] --> e["E: an hour after consent, 15 min"] --> g["G: 30 min"] --> close["Close-out, 10 min"]
    classDef cond fill:#fef3c7,stroke:#b45309,color:#1f2937
    class f22 cond
```

*Figure: The session in order. E comes after F, so that an hour has passed since C's consent; the amber block runs only if C1 fails.*

A and B need a registered folder, and registering needs T1's grant, so rows run in this order: 1, 1b, 4, 4b, 2, 3, then 5 onward.

| # | Profile | Pablo does, in Google or Drive | Then presses on /proof | Expected |
| --- | --- | --- | --- | --- |
| 1 | T1, T2 | Signs in to the dev site with Google, and opens `/proof` | — | The screen loads for both |
| 1b | T1 | In Drive, removes the integration account from LB013-root's sharing, then shares it again as Editor. Renames Later file "Earlier file", then makes a blank Doc "Later file" in Nested | — | Older items now predate the share, as A needs (page 19) |
| 2 | T1 | — | A, then B | Nine items read, two edits made |
| 3 | T1 | In Drive, screenshots the version history of Existing Doc and Existing Sheet | — | The integration account shows as an editor; T1 is still the owner |
| 4 | T1 | Presses Connect. On Google's screens, Pablo screenshots the consent and notes any "unverified app" screen, then approves | Connect | Only the per-file Drive permission plus sign-in; **stop** if anything else is asked |
| 4b | T1 | Pastes LB013-root's link | Register a folder by its link | Registered; all five checks pass |
| 5 | T1 | — | C1; C4b, then C4c and C4d only as needed, then the mismatch switch; C5. No step deletes anything | C1 decides the path: if it fails, rows 6 and 7 run, otherwise row 8. C4 gives page 26's comparison |
| 6 | T1 | — | C6, then C6 cut off, then C6 again | Q12's checks; no orphan left |
| 7 | T1 | Presses C3. Drags the "To drag" set into LB013-app-root and makes "Made sub" there. Tries dragging in "Shared to t1" | C3 steps | Page 22's results |
| 7b | T2 | Pastes LB013-app-root's link | Register | Refused |
| 8 | T1 | — | D1, D3, D4, D5, D6 | D3 works; D4 refused |
| 8b | T1 | — | D4b, added after day 1: the account makes one Sheet in the root | Any refusal passes, with its reason (403 `storageQuotaExceeded` expected). A success is a finding: the Sheet is kept, and the account trashes it only after Pablo's yes |
| 9 | T1 | In Drive, copies the links of Private Doc and LB013-private | Name an outside item, once for each, under those exact names; then F1, F2 | Both refused |
| 10 | T1 | Moves Moved Doc from LB013-root into LB013-private | F3 | The integration account refused within minutes |
| 11 | T1 | Pastes each link in turn: LB013-root, LB013-private, Existing Doc, LB013-viewer, Shared to t1, LB013-T2-root | Register, each | LB013-root passes; the rest are refused, each with its reason |
| 12 | T1 | — | F4 evidence-withheld runs | Each refused |
| 13 | Guest | Moved after the session: in a Chrome Guest window signed in to both accounts, signs in to the dev site as T1, presses Connect and picks T2 at Google | Connect | `account_mismatch` |
| 14 | T2 | Presses Connect and approves as T2. Pastes LB013-root's link | Connect, Register | Refused |
| 15 | T2, then T1 | In T2's Drive, copies New Sheet's link | On T1's screen: Name an outside item, as "T2 Sheet"; then F5 | All five refused |
| 16 | T2 | In Drive, opens LB013-root (shared with T2) and creates "T2 inside" there. Pastes its link | Register | `folder_nested` |
| 17 | T1, T2 | — | Set aside T1's root; T2 registers "T2 inside"; T1 registers LB013-root; restore | `folder_contains_other` |
| 18 | T1 | — | Lowered scan limit, then register LB013-root | `folder_too_large` |
| 19 | T2 | Registers LB013-T2-root, then moves it into LB013-root in Drive. After the checks, moves it back | T2's next step, then T1's discovery | T2 refused; T1's discovery skips it |
| 20 | T1 | Signs out of Google, at least an hour after row 4, and opens `/proof` in a fresh window | E1, E2, E3 | A token minted on the server; two scopes only |
| 21 | T1 | In Drive, removes the integration account from LB013-root's sharing | G1 | Refused within 10 minutes |
| 22 | T2 | — | G2; then screenshots LB013-T2-root's sharing | Recorded |
| 23 | T1 | Presses Connect once more, approving again | Keep both grants, then G3 (Disconnect); then Connect again and G4 | Old refresh refused; newer token and G4 recorded |
| 24 | T1 | In Google Account, Security, third-party connections: removes "LifeBuckets hybrid proof" and screenshots it | G5, then G6 | Both paths refused |

**Stop at once, under page 18's rules,** if any of these happens: consent asks for more than the per-file permission and sign-in; Google asks for verification; a token, email or file ID shows on screen; or a step reaches anything outside the test folders.

**Close-out:** Pablo gives 00 the cropped screenshots. 06 reads the log lines and audit logs (F7), then writes page 24 with a go or no-go recommendation. Cleanup comes after the gate (11's S13).
