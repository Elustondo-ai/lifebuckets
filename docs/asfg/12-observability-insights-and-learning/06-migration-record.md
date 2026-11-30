# Migration record: old Stage 12 material

This page records what moved into this folder from the old `docs/` tree, what stayed behind and why. The old files are unchanged. Every page here cites its sources by path as they stood at commit `5737a9b`, so the citations still work after the old tree is deleted. To read a source, run `git show 5737a9b:<path>`.
These pages display no images and depend on no evidence files, so nothing had to be copied.
The old Stage 12 folder contained only an empty README, so almost everything here was taken from other stages' records.

```mermaid
flowchart LR
    o12["docs/12-observability-insights<br/>README, no content"]
    tpl["docs/templates/learning.md<br/>empty template"]
    o10["docs/10-qa-review<br/>3 review and release records"]
    o11["docs/11-operational-reality<br/>6 records and raw logs"]
    o09["docs/09-build-and-test and<br/>09-engineering reports"]
    o05["docs/05 cloud-run-scaling<br/>proposed note"]
    nR["README"]
    n1["01 Observability today"]
    n2["02 Owner feedback"]
    n34["03–04 Lessons L1–L9"]
    o12 -.->|"purpose only"| nR
    o05 --> n1
    o10 --> n2
    o11 --> n2
    o10 --> n34
    o11 --> n34
    o09 --> n34
    tpl -.->|"format only"| n34
```

*Figure: Solid arrows show content that was rewritten here. Dotted arrows mean only the purpose or the structure was reused.*

## Migrated

- **Feedback** from the Sprint 003–005 release and deployment records → [owner feedback](02-owner-feedback.md).
- **Corrections and limits** from the Sprint 001–005 reports, rewritten as lessons → [L1–L4](03-lessons-delivery-and-verification.md), [L5–L9](04-lessons-tooling-and-operations.md).
- **The monitoring aim** in the Cloud Run scaling note (`docs/05-high-level-architecture/cloud-run-scaling.md`), compared with the code → [observability today](01-observability-today.md).

## Skipped

| Source | Reason |
| --- | --- |
| Old Stage 12 README, `docs/12-observability-insights/README.md` | No content beyond the stage's purpose, which the [README](README.md) now states |
| Learning template, `docs/templates/learning.md` | Empty. Its fields (evidence, interpretation, follow-up) became the lesson format |
| Release IDs, hashes, revisions and rollback steps in `docs/11-operational-reality/` | Operations evidence; cited, not copied |
| Raw production logs, `docs/11-operational-reality/production-evidence/` | Raw deployment evidence for Stage 11 |
| Test results, screenshots and `docs/09-engineering/sprint-004/live-result.json` | Build and Test evidence; the JSON is a test chat transcript |
| Status labels such as "DEPLOYED" or "ACCEPTED FOR DEV INTEGRATION" | Old approvals do not carry over; nothing here claims acceptance |

## Disagreements with the code

The only stated monitoring aim (latency, failures and spending) has no implementation. The server's own log lines are probably never written; see [observability today](01-observability-today.md). Nothing was run to confirm either.

## Handoffs

- **11 Operations:** the deployment records and raw logs belong to Stage 11's [own migration](../11-operational-reality-devops-and-user-acceptance/08-migration-record.md). Open production checks are in C3.
- **10 Review and Release:** the three review records; whether independent review happens (C5).
- **09 Build and Test:** the logger-level fix, if C1 confirms the lines are missing; a preflight for the environment (C6).
- **07 Planning:** the stale sprint registry; candidates C2 and C7.
- **00 Governance:** the future of the old learning template; review receipts were deferred, so none was written.
