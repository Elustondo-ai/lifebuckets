# Release history, September 2026

Records written in September 2026, in `docs/11-operational-reality/` at commit `5737a9b`, report a read-only preflight and four production releases between 11 and 13 September 2026. This page lists them in order, with the identities needed to roll back.
Every fact here comes from those records. None was re-checked live. The source commits they cite are not in this repository, so we cannot show that the code here is the code that was deployed.

```mermaid
flowchart TB
    pre["11 Sep<br/>Preflight<br/>read-only"]
    r1["R1 · 11 Sep 04:48 UTC<br/>Sprint 002, first release<br/>map and color editor"]
    r2["R2 · 12 Sep 05:27 UTC<br/>Sprint 003<br/>category matrices"]
    r3["R3 · 12 Sep 18:10 UTC<br/>Sprint 004<br/>Assistant and chat backend"]
    r4["R4 · 13 Sep 03:49 UTC<br/>Sprint 005<br/>Assistant dictation"]
    pre --> r1 --> r2 --> r3 --> r4
    r4 -. "rollback target" .-> r3
    r3 -. "rollback target" .-> r2
    r2 -. "rollback target" .-> r1
```

*Figure: Releases in order. Each release record saved the release before it as its rollback target. R1 had none, because it was the first Hosting release ever observed.*

## Release identities

| Release | Source commit cited | Hosting version | Hosting release | Chat backend revision |
| --- | --- | --- | --- | --- |
| R1 · Sprint 002 | `f8c2a48` | `e8605d5a2672eaed` | `1789102092890000` | none |
| R2 · Sprint 003 | `5799be0` | `19ef15029c1f2c67` | `1789190879345000` | none |
| R3 · Sprint 004 | `0d4ccfa` | `85633a9c18db043f` | `1789236640206000` | `lifebuckets-chat-00001-jq4` |
| R4 · Sprint 005 | `a4026bb` | `d369e00b6623fead` | `1789271380259000` | `lifebuckets-chat-00002-t8b` |

Hosting release IDs are microsecond timestamps. The R4 time is **inferred** from its ID, because its record gives only the date. Image digests, Cloud Build IDs and file hashes stay in the original records, readable in Git history at commit `5737a9b`.

## What each release did

- **Preflight (11 September).** The project was active and the Hosting site existed. No web app was registered and Firestore was not enabled. The build at that time was emulator-only, so publishing it would not have produced a working app.
- **R1.** Registered the web app, created Firestore, enabled Google sign-in, created the owner's records, and deployed rules before any personal data. Its build, rules and Hosting logs are kept in this folder: [build](evidence/r1-2026-09-11/build.log.txt), [rules](evidence/r1-2026-09-11/rules-deploy.log.txt), [Hosting](evidence/r1-2026-09-11/hosting-deploy.log.txt). The record says the provisioning script and evidence were not yet committed.
- **R2.** Hosting only. The live `index.html` and service worker matched the local build byte for byte. Rules, data and sign-in settings did not change.
- **R3.** First chat backend. Pablo linked billing and approved moving the OpenAI key into Secret Manager. Only `lifebuckets-bd43d.web.app` was registered with OpenAI's ChatKit domain allowlist. The first Cloud Build attempt was denied permission; an unchanged retry succeeded without broader grants.
- **R4.** New backend revision and Hosting release. Per the record, the runtime identity, owner restriction, model, secret version and scaling settings stayed the same. The record does not say who authorized the release.

## After 13 September 2026

No later operational record exists in this repository. Which release is live now is **unknown**. The old records' status labels and approval statements ("deployed and accepted", "approved") are not carried into this page. [Live checks and acceptance](06-acceptance-evidence.md) shows what was actually observed.

Sources at commit `5737a9b`, in `docs/11-operational-reality/`: `deployment-preflight-2026-09-11.md`, `production-deployment-2026-09-11.md` (R1), `production-deployment-2026-09-12.md` (R2), `sprint-004-hosted-deployment.md` (R3), `sprint-005-hosted-deployment.md` (R4); and `docs/10-qa-review/sprint-003-release.md`. Review status by sprint is in [10 Review and Release](../10-document-review-and-release/02-release-history-by-sprint.md).
