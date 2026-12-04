# Sprint 006 alignment, correction round: 05 Architecture

This is ASFG-05's correction round for SPRINT-006. It follows Pablo's decisions of 30 November 2026, relayed by the Team 001 lead, and replaces the verdict of the [first-pass review](10-sprint-006-alignment-review.md).
Pablo's decisions: the Google Picker with `drive.file`, with AC07 reworded to allow a short-lived browser token; a stored refresh token; all 36 scope paths kept; and 03's three defaults (files only, metadata only, disconnect clears approvals).

```mermaid
flowchart LR
    dec["Pablo's decisions"] --> rev["Revised pages 11-14<br/>and decision record"]
    rev --> fit["Fits 02, 03 and<br/>04's revised pages"]
    rev --> p06["Framed for 06:<br/>P1 to P5"]
    pin["Sign-in option,<br/>page 16: not chosen"]
    fit & p06 --> v(["ALIGNED:<br/>stored-token design"])
    pin -.-> v
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class v ok
```

*Figure: What changed in this round. Pablo kept the stored-token design, which fits the other stages' pages; its remaining uncertainty is framed for stage 06.*

## Baseline and sources

- Branch `codex/sprint-006-google-drive-access` at `0ec542d`; `.asfg/sprint.json` still starts `2953d11bbf9b`.
- The other stages' pages, as read in this round, while they were also revising them:
  - 02's [review](../02-purpose/06-sprint-006-alignment-review.md) (`9f7f59fa4303`);
  - 03's [review](../03-system-model-and-use-cases/13-sprint-006-alignment-review.md), [SC-08](../03-system-model-and-use-cases/14-scenario-connect-google-drive.md) and [SC-09](../03-system-model-and-use-cases/15-scenario-disconnect-or-revoke-drive.md) (`61ffe49236b3`, `39bb227ae1ab`, `dbe0508fb630`);
  - 04's pages [10](../04-benchmarks-and-eval-strategy/10-sprint-006-alignment-review.md), [11](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md) and [12](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md) (`55f36fa9f571`, `1b6860bbecef`, `33e06cefec9a`).
- Google pages were read again on 30 November 2026 for the Picker, refresh, revocation, Secret Manager roles and publishing status ([facts](decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md)).

## First-pass findings now

| # | Status after this round |
| --- | --- |
| F1 | Holds. Endpoints go in the existing service under `/api/drive`, in the `server/drive/` package the 36 paths provide |
| F2 | Decided by Pablo: a stored refresh token, kept in one Secret Manager secret |
| F3 | Resolved: 04's AC04 requires a single-use state at the callback |
| F4 | Decided by Pablo: Picker with `drive.file`. AC07 now allows one Picker token, which the server issues |
| F5 | Decided: files only, with folders disabled in the Picker |
| F6 | Handled: connect opens in a popup. The redirect fallback means signing in again, as 03's SC-08 describes |
| F7 | Superseded: the scope stays at 36. No path is missing and six are probably unused ([scope check](14-sprint-006-smaller-scope.md)) |

## Open risks for 06

The approach works only if P1 and P2 hold: the Picker accepts a token the server minted, and a later server token can read the picked file. [What 06 must prove](decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md) also covers the unpicked-file refusal, revocation and reconnection, the effect on Google sign-in, consent and scope, the no-folders setting and the popup. If P2 fails, the choice goes back to Pablo.

## Pablo's later input: the Firebase sign-in

Pablo described his earlier app, where the Firebase Google sign-in also asked for Drive. The [assessment](16-sprint-006-sign-in-token-option.md) found that Firebase documents no Google refresh token, so that design could not keep "connect once", and seven criteria would have had to be rewritten.
**Pablo chose the stored-token design on 30 November 2026**, as relayed by the Team 001 lead. The sign-in option was considered and not chosen, so pages 11 to 14 and 04's criteria stand, and 06 proves P1 to P5.

## For Pablo, and downstream

- **Pablo, in B5:** publish the consent screen "In production", or choose the Personal audience, so the connection is not lost every week. Also approve the Picker API, a restricted API key, the client secret and the grant secret with its IAM.
- **03:** optional. SC-08's warning may not appear, because Google describes that warning only for sensitive and restricted scopes (P5b). SC-09 could mention that Google sign-in may ask for consent again (P4d).
- **07:** record the decisions. **08:** the seven endpoint contracts and the popup. **09:** Docker allowlists, deploy secrets and IAM, a fake Picker. **11:** B5 as above.

Verdict: ALIGNED
