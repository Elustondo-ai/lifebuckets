# Proof endpoint (SPRINT-013 phase 1)

[Source: proof.py](proof.py) runs 06's experiments A to G on deployed lifebuckets-dev (06's pages 18 to 26; 09's page 19). It exists only with `LIFEBUCKETS_PROOF=on`, which the server accepts on lifebuckets-dev and in local runs only, and answers only the Firebase uids in `LIFEBUCKETS_PROOF_UIDS`. Today's registration, Connect and Close don't use it.

```mermaid
flowchart LR
    screen["/proof screen<br/>Firebase sign-in"] --> routes["/api/proof/*"]
    routes -->|"walks, reads, updates"| sa["Integration account<br/>(integration.py)"]
    routes -->|"creates"| grant["drive.file grant<br/>proof_credentials"]
    consent["Google consent"] --> page["/proof-callback.html"] -->|"POST code"| routes
    routes --> rows["One row and log line per call"]
```

*Figure: Two identities into one folder, every step through folders.py's checks.*

| Route | Contract |
| --- | --- |
| `GET /api/proof/status` | Consent state, the root's name, item names, the steps, and the account's peak calls a minute (06's F7). |
| `POST /api/proof/start` | The consent URL: `openid` and `drive.file`, no email, no `include_granted_scopes`, and always `prompt=consent` (05's page 43, finding 9). `{second: true}` stores a second grant for G. |
| `POST /api/proof/callback` | From the static page, with the state only. Answers `{outcome}`: `connected`, `denied`, `account_mismatch`, `scope_refused`, `scope_missing`, `state_invalid`, `consent_needed` or `google_unavailable`. Only a drive.file grant of the member's own account that isn't kept while none is stored is revoked ([oauth.md](gwi/oauth.md)); a mismatch never is. |
| `POST /api/proof/run` | One step: `bind`, `aside`, `root`, `discover`, `name`, A, B, C1, C5, D1, D3 to D6, E1 to E3, F1 to F3, F5, G1 to G6, page 22's C6, C3, C3-list and C3-create, and C4b, C4c and C4d (not built unless both others fail). Switches: `withhold`, `scanLimit`, `aside`, `cutAfterCreate`, `mismatch` (C4). Answers the verdict, the step's facts and the rows. |
| `POST /api/proof/disconnect` | Revokes and forgets the first grant, or the second with `{grant: 2}`. |

Every row and log line carries the step, the identity, the call, the item's name, the status, Google's reason, `ownedByMe`, `isAppAuthorized` and capability flags, never a token, secret, code, email or file ID. `proof_items` keeps names to IDs on the server; an outside item enters it by name only (`name` step) and never the tenant map. The start reads the Google subject from the Firebase ID token's identity claim ([auth.md](auth.md)) and answers 403 `account_mismatch` without one, before any state. The callback compares it with the OAuth ID token's `sub`. One log line, `proof step=subject grant=… claim_sub=… claim_recorded=…`, and the status's `subjectCheck` report, as booleans only, whether it also equals the subject Firebase records. Every proof request deletes the member's expired consent states. D4b has the account make one Sheet in the root: any refusal passes with its status and reason, and a success is a finding whose Sheet is kept until 00 confirms Pablo's yes to trash it. G3 keeps its result when the root refuses after G1, and `createdAfterRevokeReason` says why it created nothing (`folder_unshared` or `grant_ended`). A grant refusal before any call (`grant_ended` once G3 revoked) is a row with that code as its reason; G3, G4 and G6 record that identity as not reached instead of losing their maps. T19 (06's page 29) reports, as booleans only, for the items named "T19 folder" and "T19 Doc": whether the account's listing of the root shows the folder, whether the account opens each, whether its inherited access reads off, and whether it is in the member's items; it passes when neither is. Discovery skips another person's limited-access folder ([folders.md](gwi/folders.md)). C4's evidence adds `afterCopy`, a diagnosis of what the tab copy kept by itself in counts, lengths and key paths, and `restored`; a mismatch adds `diagnosis`. Writing the About tab never decides the "(not verified)" mark: `aboutWritten` and `aboutAdded` report it. The deployed run uses `GoogleRest`; local runs use `SimulatedProofDrive`, where the member's identity (`GrantBound`) also takes a token from the stored grant first, so an ended grant refuses it there too (07's page 54, step 1b). C4 runs [the tracker copy](gwi/sheet_copy.md) on "Adopted tracker", inside the root only (Q9b): it never switches a member's tracker, and a mismatch marks the new file "(not verified)" without deleting it. A local run's test-only `POST /api/proof/simulated` builds 06's folders for an account. Tests: [test_proof.md](tests/test_proof.md).
