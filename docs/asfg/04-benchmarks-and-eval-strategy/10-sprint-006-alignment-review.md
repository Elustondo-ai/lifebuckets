# Sprint 006 alignment review: how each commitment is shown to hold

This is 04 Benchmarks' answer to the [SPRINT-006 brief](../07-planning/13-sprint-006-alignment-brief.md) and [part 2](../07-planning/14-sprint-006-alignment-questions.md), written on 30 November 2026. The first pass was written before reading any other stage's review. The correction round then folded in Pablo's choices and the other stages' amendments.
**Status.** Proposed by ASFG-04. Nobody has reviewed it. Nothing was built or run. It is kept proportionate to a sprint Pablo called "very easy".

## Reviewed baseline and sources

- `SPRINT-006` is active. `.asfg/sprint.json` has SHA-256 `2953d11b…`, on branch `codex/sprint-006-google-drive-access` at `0ec542d`. The brief's SHA-256 values are `79b44123e47b` and `8e80deec4e4e`.
- **First pass:** Planning's pages 08 to 12, the backlog, `07-deferred-evaluations.md`, `server/app.py`, `server/auth.py`, `firebase.json` and `deploy.py`, all matching the brief's hashes. Also `server/tests/test_hosted.py`, `e2e/serve.mjs`, `vite.config.ts`, `e2e/chatkit/assistant.spec.ts` and the three taxonomy readers, at `0ec542d`.
- **Correction round, read at 22:39 UTC (uncommitted pages):**
  - 02's review `9f7f59fa4303`.
  - 03's review and scenarios SC-08 and SC-09: `7db1c36fbfd3`, `8d46aadee5d8` and `46852528ea5a`.
  - 05's pages 10 to 14 and the decision package (Google facts `eae444538241`). These still describe 05's first-pass design, option A.

```mermaid
flowchart LR
    keep["Stays<br/>AC01"]
    rev["Changed<br/>AC02–AC10"]
    new["Added<br/>AC11–AC13"]
    chk["Review check<br/>companions"]
    keep & rev & new & chk --> all["All twelve commitment IDs<br/>have a criterion or check"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class keep,all ok
    class rev,new,chk warn
```

*Figure: How the [final criteria](11-sprint-006-drive-criteria.md) compare with the stored sprint record. Amber items need Pablo's approval.*

## First-pass findings, and how each was settled

| # | First-pass finding | Settled by |
| --- | --- | --- |
| 1 | Google's return after consent carries no sign-in token, so AC04's 401/403 cannot protect it. | 05's F3 agrees. AC04 now requires a single-use state value |
| 2 | The Assistant browser check skips silently (`assistant.spec.ts:5`), so AC09 could pass without it. | AC09 revised |
| 3 | AC10's refused read had no path for the owner. | 03 added "Read a file by link", so AC10 keeps the refusal |
| 4 | AC02's "broader", AC06's "clear" and "stale", and AC08's Sprint 007 clause were not observable. | Reworded |
| 5 | Nothing said what an approval covers, whether approvals outlive a disconnect, or what follows a failed revocation. | 03's defaults, which Pablo kept: files only, facts not contents, disconnect clears approvals |
| 6 | S006-RELEASE-BRANCH had no criterion. | AC11 added |
| 7 | Refresh tokens expire under Google's Testing status. | 05's Google facts confirm 7 days. AC06 covers an expired grant, and AC10 notes the window |

## Correction round

- **Pablo's choice of Picker with `drive.file`.** AC02 asks for `drive.file` only. AC07 now allows one short-lived browser token, handed over in a single `no-store` response, and the canary scan shows where it may appear. Google allows a `drive.file` token to modify files the owner picks, so AC08 now checks the browser as well as the server.
- **Pablo's choice of a stored refresh token.** AC13 is added: the token sits in one server-side store and is never logged or returned, and the connection survives expiry and a restart. AC05 and AC06 delete the token and the approvals.
- **02's A1 and 03's A2.** AC12 is added: Drive details are never saved on the device and never reach the Assistant. AC03, AC05 and AC06 gain the refusal by link, the clearing of approvals and the message when Google does not confirm revocation.
- **Final check against 05's pages 11 to 13 and 15 and 03's SC-08 and SC-09 (23:11 UTC).** The criteria match. Five were tightened. AC02 now covers consent only, since the server mints the Picker token from the same grant, and it tolerates sign-in scopes that Google may merge in (unverified). AC06 starts at the first request Google refuses, because Google says revocation "might take some time". AC07 allows the token inside Google's Picker. AC10 records how long that took. AC13 names the Secret Manager secret.
- **Uncertainty framed for 06.** It is unverified whether the server's token can read a file picked through the Picker, which Pablo noted as "Needs proving". If it cannot, AC03 and AC13 cannot pass, though their wording stays.
- **Scope.** Pablo kept all 36 paths, which settles the shared scope question.
- **Design chosen.** On 30 November 2026 Pablo chose the stored-token design. The sign-in alternative on [page 13](13-sprint-006-sign-in-design-criteria.md) is kept as a record and was not chosen. 02's fix to AC02 was already in place: no criterion requires `drive.file` to be read-only, and AC08 alone covers writing.

## Downstream effects

- **07 Planning:** copy the final list once Pablo approves it, and add the companions check to the definition of done.
- **05 Architecture:** if Google merges sign-in scopes into the grant, the callback's scope check must accept them, as AC02 does.
- **06 Proof of concept:** prove that the server can read a file picked through the Picker, and that the refresh works.
- **08 Detailed Design:** the handoff contract, the state value, and a refresh log entry with no token value.
- **09 Build and Test:** the [methods](12-sprint-006-evidence-methods.md).
- **11 Operations:** B5, including the Picker API key restriction, and the hosted record.

**First-pass verdict:** CHANGE_REQUIRED. **Final verdict: ALIGNED**. The criteria are final and agree with 02, 03 and 05. They take effect when Pablo approves them into the sprint record, and 06 still has to prove P1 and P2.
