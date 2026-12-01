# Sprint 006 specifications: Google Drive access

These pages specify SPRINT-006 for 09 Build and Test. The signed-in owner connects Google Drive once, picks files in Google's Picker, and the server reads only their name, type and modified time.
They follow Pablo's decisions of 30 November 2026: a refresh token stored in Secret Manager, the Picker with `drive.file` and a short-lived Picker token issued by the server, files only, facts rather than contents, disconnect clears approvals, and the taxonomy fix inside the sprint.
**Status:** proposed by ASFG-08 on 30 November 2026. Nobody has reviewed it and nothing is built; *actually*, no Drive code exists yet.

```mermaid
flowchart LR
    rules["12 Shared rules"] --> e1["13 Status, connect,<br/>callback"] & e2["14 Picker token, picked,<br/>read, disconnect"]
    flow["15 Connect and<br/>Picker flow"]
    st["16 Grant states<br/>and storage"]
    sim["17 Simulated Google<br/>and settings"]
    page["18 Drive page states"]
    tr["19 Taxonomy and<br/>release script"]
    sc["20, 21 Scenarios<br/>for AC01 to AC13"] --> tk["22 Tasks"]
    e1 & e2 & flow & st & sim & page & tr --> sc
    classDef p fill:#fef3c7,stroke:#b45309,color:#1f2937
    class e2,flow,page p
```

*Figure: How the pages fit together; the scenarios check them all, and the tasks build them. Amber pages hold the parts that depend on the spike's P1 and P2.*

## Baseline and sources

- Branch `codex/sprint-006-google-drive-access` at `c64efe1`. `.asfg/sprint.json` SHA-256 starts `75639fa2`, with 36 scope paths and S006-AC01 to AC13 as on 04's [criteria page](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md).
- **05:** pages [11](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md) `c471018a56af`, [12](../05-high-level-design-and-architecture/12-sprint-006-oauth-and-revocation.md) `c5e6e54d6c8f`, [13](../05-high-level-design-and-architecture/13-sprint-006-commitments-traced.md) `c255e648219d` and [15](../05-high-level-design-and-architecture/15-sprint-006-correction-round.md) `95aa8f7ed92d`. From its decision record: [Google facts](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md) `dc4a4bdabba3` and [what 06 must prove](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md) `cbc3b3154812`.
- **03 and 04:** [SC-08](../03-system-model-and-use-cases/14-scenario-connect-google-drive.md) `59cf983ac5a8`, [SC-09](../03-system-model-and-use-cases/15-scenario-disconnect-or-revoke-drive.md) `36695aa5d422`; 04's pages 11 `11d2c3f98054` and [12](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md) `5fdc92d351a8`.
- **06 and 07:** 06's pages [07](../06-viable-proof-of-concept/07-sprint-006-poc-decision.md) to 09, which 06 was editing at the time (`b2dc2e0bb7cd`, `5b0bff0cff40`, `a2e3f20f2bcc`); 07's brief, pages 13 `79b44123e47b` and 14 `8e80deec4e4e`.
- **Code:** `server/app.py` `d884fb760796` and `scripts/chatkit/deploy.py` `4a7cdfed2a00`. All values are SHA-256 prefixes, read on 30 November 2026.

## If the spike fails

| Result | What changes here | What stands |
| --- | --- | --- |
| P1 fails: the Picker refuses a server token | picker-token (14), the handoff (15), D23, T06 and T11. 05 and Pablo decide whether the browser gets the Picker token from Google's sign-in script instead | Everything else |
| P2 fails: a later server token cannot read a picked file | The scope and its check (13), picked and the Picker (14, 15), the simulated per-file rule (17), Pick on the page (18), D05 to D13, T03, T05, T06, T11 and T13. 04 rewords AC02, AC03 and AC10, and `drive.readonly` is a restricted scope | The owner check, codes, state and callback, storage, disconnect and revocation, `invalid_grant` handling, the page's other states, taxonomy and release script |
| P3 fails | picked loses Google's guard; reads still refuse unpicked files first (AC03) | All |
| P5a, P5c or P5d fails | Already handled: sign-in scopes are allowed (13), the server refuses folders (14), and the page polls instead of watching the popup (15) | All |

## Review questions

- **R1:** AC11 needs the branch Pablo names. The proposal is `codex/sprint-006-google-drive-access` until he names another.
- **R2:** Disconnect is the only way to forget a picked file. Is that acceptable for Sprint 006?
- **R3:** "Reconnect needed" appears on the request that found it; a later visit reads "Not connected". Acceptable?
- **R4:** Cloud Run's request log keeps the callback's single-use code, which AC07 does not list. 11 decides whether to note or limit it.
- **R5:** Only Google's 200 counts as a confirmed revocation, so revoking an already-ended grant shows "did not confirm". Acceptable?
- **R6:** The scope has no companion paths for `server/Dockerfile`, `.dockerignore`, `.gcloudignore`, `server/pyproject.toml`, `server/requirements.lock` or `firebase.json`. These specs assume configuration files need none.
