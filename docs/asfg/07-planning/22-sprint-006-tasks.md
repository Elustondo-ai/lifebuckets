# Sprint 006 tasks by work package

These are 08 Low-Level Design's 17 implementation tasks for SPRINT-006, copied unchanged from [08's task page](../08-low-level-design/22-sprint-006-tasks.md) (SHA-256 `788977aeb89a`) under the [work breakdown](16-sprint-006-work-breakdown.md). They are for 09 Build and Test.
**Status.** Copied by ASFG-07 on 30 November 2026. 08's page is the authoritative list: only 08 changes a task, and if this copy differs, 08's page wins. The scope-paths column is left out here; Planning checked by script that each task's paths lie inside its package's paths.

```mermaid
flowchart LR
    tasks["08's 17 tasks<br/>T01 to T17"]
    ids["12 of 12 commitment IDs<br/>have a task"]
    each["Every task names<br/>a commitment ID"]
    paths["30 of 36 paths used,<br/>none outside its package"]
    note["Notes: 6 paths unused;<br/>T06 and T11 wait<br/>for the spike"]
    tasks --> ids & each & paths & note
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class ids,each,paths ok
    class note warn
```

*Figure: What Planning checked against 08's tasks. The green checks hold; the amber box holds notes, not gaps.*

## Tasks, quoted from 08

| ID | Task, done when | WP | IDs (S006-) | Waits for |
| --- | --- | --- | --- | --- |
| T01 | The three taxonomy readers use the file's current path, each with its companion ([page 19](../08-low-level-design/19-sprint-006-taxonomy-and-release.md)); D29 | WP1 | REGRESSION, COMPANIONS | None |
| T02 | Drive settings are read and refused as on [page 17](../08-low-level-design/17-drive-simulated-google-and-settings.md); with Drive off, chat is unchanged; D25, D26 | WP2 | SECRETS, READ-ONLY | None |
| T03 | The Google interface, `GoogleOAuth` and `SimulatedGoogle` with canaries, switches and a call record (page 17) | WP2 | MINIMUM-SCOPE, APPROVED-ONLY, READ-ONLY, SECRETS | None |
| T04 | Both grant stores and the state values ([page 16](../08-low-level-design/16-drive-grant-states-and-storage.md)); D36, D37 | WP2 | CONNECT, DISCONNECT, SECRETS | None |
| T05 | The shared rules, status, connect, callback, read and disconnect ([pages 12](../08-low-level-design/12-drive-endpoint-rules.md) to [14](../08-low-level-design/14-drive-endpoints-files.md)), mounted in `create_app` | WP2 | CONNECT, MINIMUM-SCOPE, APPROVED-ONLY, OWNER-ONLY, DISCONNECT, REVOKE | T02 to T04 |
| T06 | picker-token and picked (page 14) | WP2 | APPROVED-ONLY, OWNER-ONLY, SECRETS | T05; P1, P2 |
| T07 | `httpx` and `google-auth` are declared as direct dependencies; the lock changes only if a library is added | WP2 | SECRETS | None |
| T08 | Every Py scenario on [pages 20](../08-low-level-design/20-sprint-006-scenarios-ac01-ac06.md) and [21](../08-low-level-design/21-sprint-006-scenarios-ac07-ac13.md) except D31 and D32 passes | WP3 | CONNECT to READ-ONLY, OWNER-ONLY, SECRETS | T05, T06 |
| T09 | D31 and D32 pass | WP3 | RELEASE-BRANCH, HOSTED | T14 |
| T10 | The Drive page without the Picker: route, map link, states, connect and fallback, read, read by link, disconnect ([pages 15](../08-low-level-design/15-drive-connect-and-picker-flow.md), [18](../08-low-level-design/18-drive-page-states.md)) | WP4 | CONNECT, APPROVED-ONLY, OWNER-ONLY, DISCONNECT, REVOKE | T05 |
| T11 | Picker loading and the token handoff (page 15) | WP4 | APPROVED-ONLY, SECRETS | T06, T10; P1 |
| T12 | The Vite proxy and preview server pass `/api/drive` to the Python server and serve `/drive` | WP5 | REGRESSION | None |
| T13 | Every Web scenario passes, with the Picker stand-in and the storage scan | WP5 | CONNECT to READ-ONLY, OWNER-ONLY | T10 to T12 |
| T14 | `RELEASE_BRANCH` and the Drive release steps (page 19) | WP6 | RELEASE-BRANCH, HOSTED, SECRETS | Branch name (R1) |
| T15 | The container and upload allowlists include `server/drive/*.py`; Hosting sends `/api/drive` and `/api/drive/**` to the service | WP6 | HOSTED | None |
| T16 | D29 passes, the leak scan holds, skipped tests are listed, and companions are listed from the diff and read | WP7 | REGRESSION, SECRETS, OWNER-ONLY, COMPANIONS | All above |
| T17 | D30, under 04's hosted protocol | WP8 | HOSTED | T16, B5, B9 |

08's note, quoted: "CONNECT to READ-ONLY" is 07's shorthand for the eight IDs from S006-CONNECT through S006-READ-ONLY.
08 also states: "No task authorizes code before readiness, a Google change or a deployment."

## Checks

- Each commitment ID's tasks are listed on [report page 20](20-sprint-006-alignment-coverage.md#downstream-06-to-08).
- No task uses `server/auth.py`, `app/data/client.ts` or `scripts/chatkit/run.py`, or their companions, as 05 expected. They stay in scope unless Pablo changes it.
- 08's [overview](../08-low-level-design/11-sprint-006-drive-specs.md#if-the-spike-fails) says a P2 failure also changes T03, T05 and T13, but the "Waits for" column names the spike only for T06 and T11. No code is affected, because readiness waits for the spike; 08 may align the column.
