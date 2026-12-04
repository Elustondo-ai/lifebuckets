# Sprint 006 alignment report: conflicts and resolutions

This continues the [Sprint 006 alignment and readiness report](18-sprint-006-alignment-report.md). It lists each disagreement the reviews raised, who owned it and how it was settled, then the small fixes and 08's review questions still open.

```mermaid
flowchart LR
    all["12 disagreements<br/>raised in alignment"]
    pablo["5 settled by<br/>Pablo's decisions"]
    stage["5 settled by the<br/>owner's amendment"]
    none["1 needed<br/>no change"]
    open["1 open: 7-day expiry,<br/>Pablo at H1"]
    all --> pablo & stage & none & open
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class pablo,stage,none ok
    class open wait
```

*Figure: How the twelve disagreements ended. Only one is still open, and it blocks Pablo's hosted check, not the start of code.*

## Disagreements

| # | Disagreement | Raised by | Owner | Resolution |
| --- | --- | --- | --- | --- |
| 1 | A Picker token in the browser breaks AC07 as drafted; approving by link needs a broader scope | 03 finding 5, 05 F4 | Pablo | Picker with `drive.file`; AC07 allows one short-lived `no-store` token, passed only to the Picker. P1 and P2 must prove it |
| 2 | Where the Google credential is kept | 05 F2 | Pablo | A stored refresh token in one Secret Manager secret (AC13) |
| 3 | Google's return after consent carries no Firebase token, so 401 and 403 cannot guard it | 04 finding 1, 05 F3 | 04 | AC04 requires a single-use, unexpired state value |
| 4 | AC10's refused read had no path for the owner | 03 finding 2, 04 finding 3 | 03 | SC-08 step 6, "Read a file by link"; AC10 keeps the refusal. Planning added it to the browser row of the [scope page](09-sprint-006-scope.md) (03's A4) |
| 5 | What an approval covers, and what disconnecting leaves | 02, 03 findings 3 and 4, 04 finding 5 | Pablo | 03's defaults kept: files only, facts not contents, disconnect clears approvals (AC03, AC05, AC06) |
| 6 | Nothing made the Assistant exclusion observable | 02 A1 | 04 | AC12 |
| 7 | The scope looks heavier than the goal needs | Pablo's remark; 05 proposed 23 paths, 03 four fewer | Pablo | All 36 kept. 05 now finds none missing and six probably unused |
| 8 | Request Drive at Firebase sign-in instead | Pablo's input; 05 page 16, 04 page 13 | Pablo | Stored-token design chosen; the sign-in design is kept as a record |
| 9 | Under Google's Testing status a stored grant ends after 7 days | 02, 03, 04 finding 7, 05 | Pablo | **Open.** At H1, publish "In production" or choose the Personal audience, or finish AC10 inside the window |
| 10 | A full-page trip to Google signs the owner out on an untrusted device | 05 F6 | 05 | Connect opens in a popup; SC-08 describes the redirect fallback |
| 11 | The stored objective rewords Pablo's goal | 07 brief | Coordinator | No change: 02 found the meaning unchanged |
| 12 | S006-RELEASE-BRANCH and S006-COMPANIONS had no criterion | 07 brief, 04 finding 6 | 04 | AC11 added. Companions are a sprint-review check in the [definition of done](15-sprint-006-plan.md#definition-of-done) |

## Freshness fixes still open

None of these changes a commitment, but each should be fixed by its owner before the readiness check.
- **03:** the [catalogue's](../03-system-model-and-use-cases/02-use-cases.md) UC-10 row still cites "S006-AC01 to AC10"; the record now holds AC01 to AC13.
- **05:** the B5 list on [page 15](../05-high-level-design-and-architecture/15-sprint-006-correction-round.md) names the Picker API only, but `files.get` also needs the Drive API, as 06 found.
- **08:** its [task table](../08-low-level-design/22-sprint-006-tasks.md) names the spike only for T06 and T11, but its [overview](../08-low-level-design/11-sprint-006-drive-specs.md#if-the-spike-fails) says a P2 failure also changes T03, T05 and T13.
- **06, 04, 05 and 08:** feed the spike's findings back. If P5a shows sign-in scopes merged into the grant, 04's AC02 and 08's D06 already allow them.

## 08's review questions, still open

From 08's [overview](../08-low-level-design/11-sprint-006-drive-specs.md#review-questions). None leaves a commitment without a task or scenario.
- **R1** is H2: the release branch name, for Pablo. Until he names one, 08 proposes the current sprint branch.
- **R2, R3 and R5**, for Pablo: disconnect is the only way to forget a picked file; "reconnect needed" shows only on the request that found it; revoking a grant that has already ended reads "did not confirm".
- **R4**, for 11: Cloud Run's request log keeps the callback's single-use code, which AC07 does not list.
- **R6**, for 04 and 00: six configuration files in scope have no companion paths; 08 assumes configuration files need none.
