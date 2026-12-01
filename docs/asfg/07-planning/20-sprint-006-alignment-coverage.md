# Sprint 006 alignment report: coverage per commitment

This continues the [Sprint 006 alignment and readiness report](18-sprint-006-alignment-report.md). For each of the twelve commitment IDs it shows where every stage covers it, first upstream (02 to 05), then downstream (06 to 08). "Not framed as uncertain" means 05 named no proof for that ID and 06 added none. Each 08 scenario checks one criterion, and the IDs follow 04's mapping from criteria to IDs.

```mermaid
flowchart LR
    ids["12 commitment IDs"]
    a["02 purpose: 12"]
    b["03 scenario: 8,<br/>4 with no owner step"]
    c["04 criterion: 11,<br/>1 review check"]
    d["05 support: 12"]
    e["06 proof: 7,<br/>5 not uncertain"]
    f["07 tasks: 12"]
    g["08 scenarios: 11,<br/>1 review check"]
    ids --> a & b & c & d & e & f & g
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class a,b,c,d,f,g ok
    class e wait
```

*Figure: How many IDs each stage covers. Every gap is justified on the owner's page. Only 06 (amber) still waits, for the spike; 07's and 08's coverage is complete but not yet reviewed.*

## Upstream: 02 to 05

| S006- | 02 purpose | 03 scenario | 04 criterion | 05 support, quoted from its [trace](../05-high-level-design-and-architecture/13-sprint-006-commitments-traced.md) |
| --- | --- | --- | --- | --- |
| CONNECT | D2 | SC-08 steps 1, 2 | AC01, AC13 | "Only `POST /api/drive/connect` builds a consent address" |
| MINIMUM-SCOPE | D2 | SC-08 step 2 | AC02 | "One fixed scope, `drive.file`" |
| APPROVED-ONLY | D2 | SC-08 steps 4 to 6 | AC03 | "The picked list is checked before any Drive call" |
| OWNER-ONLY | Personal; A1 for the Assistant | SC-08 alternatives | AC04, AC12 | "The shared owner check on every browser call" |
| DISCONNECT | D2 | SC-09 flow A | AC05 | "Revoke the refresh token, then destroy the stored grant and picked list" |
| REVOKE | D2 | SC-09 flow B | AC06 | "A refresh answering `invalid_grant` clears the grant and the list" |
| SECRETS | Personal | None: no owner step | AC07, AC13 | "Client secret and refresh token only on the server and in Secret Manager" |
| READ-ONLY | Writes not decided | SC-08 outcome | AC08 | "The server calls only `files.get` for metadata" |
| REGRESSION | Existing workflows | None: no owner step | AC09 | "The chat code paths stay as they are" |
| HOSTED | Existing workflows | SC-08, then SC-09 flow A | AC10 | "The real OAuth client, Picker key and grant secret in production" |
| RELEASE-BRANCH | ASFG rules | None: no owner step | AC11 | "`deploy.py` accepts the named Sprint 006 branch" |
| COMPANIONS | ASFG rules | None: no owner step | Review check | "A companion for each changed source file" |

## Downstream: 06 to 08

| S006- | 06 proof ([P1 to P5](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md)) | 07 tasks ([page 22](22-sprint-006-tasks.md)) | 08 scenarios ([AC01 to AC06](../08-low-level-design/20-sprint-006-scenarios-ac01-ac06.md), [AC07 to AC13](../08-low-level-design/21-sprint-006-scenarios-ac07-ac13.md)) |
| --- | --- | --- | --- |
| CONNECT | P1 in the spike; P5d later | T04, T05, T08, T10, T13 | D01 to D04; D35 to D37 |
| MINIMUM-SCOPE | P5a in the spike; P5b at AC10 | T03, T05, T08, T13 | D05 to D08 |
| APPROVED-ONLY | P2, P3 and P5c in the spike | T03, T05, T06, T08, T10, T11, T13 | D09 to D13 |
| OWNER-ONLY | Not framed as uncertain | T05, T06, T08, T10, T13, T16 | D14 to D16; D33, D34 |
| DISCONNECT | P4a in the spike | T04, T05, T08, T10, T13 | D17 to D19 |
| REVOKE | P4b at AC10; P4c record only | T05, T08, T10, T13 | D20 to D22 |
| SECRETS | P1 and P2: the token design AC07 and AC13 rely on | T02 to T04, T06 to T08, T11, T13, T14, T16 | D23 to D26; D35 to D37 |
| READ-ONLY | Not framed as uncertain | T02, T03, T08, T13 | D27, D28 |
| REGRESSION | Not framed as uncertain | T01, T12, T16 | D29 |
| HOSTED | P4b and P5b fall to AC10 | T09, T14, T15, T17 | D30 |
| RELEASE-BRANCH | Not framed as uncertain | T09, T14 | D31, D32 |
| COMPANIONS | Not framed as uncertain | T01, T16 | None: the review check in T16 |
