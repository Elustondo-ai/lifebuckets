# Sprint 006 alignment brief: what 02, 03, 04 and 05 review

This is the one brief that 02 Purpose, 03 Use Cases, 04 Benchmarks and 05 Architecture each receive for the SPRINT-006 alignment. The sprint lets the LifeBuckets owner connect Google Drive and have the server read only what they approve.
Pablo called the sprint "very easy" and asked to run alignment "just in case", so keep each review proportionate.
This page holds the snapshot, the direction and the commitments. [Part 2](14-sprint-006-alignment-questions.md) holds each stage's question, the constraints and the sources.

## Bound snapshot, observed 2026-11-30T21:43:17Z

- **Sprint:** `SPRINT-006`, active. `.asfg/sprint.json` SHA-256 `2953d11bbf9b8db5a612b61b2586ea53c7f87e99b13ee21c145971e622bd383b` (uncommitted, as expected). Read it with `python3 asfg/scripts/cli.py sprint status --json`.
- **Git:** branch `codex/sprint-006-google-drive-access`, cut from `asfg/team/001`, at `0ec542dfd1a032621a68dd1e4c07f57a4b6449ab`.
- **Definition:** 36 scope paths, the 30 in the [scope proposal](09-sprint-006-scope.md) plus its six taxonomy-fix paths. Criteria S006-AC01 to AC10 match the [draft criteria](10-sprint-006-acceptance.md) word for word; Planning checked this.
- **Record note:** the stored objective rewords Pablo's goal ("The signed-in LifeBuckets owner connects Google Drive explicitly, and the server reads only the resources the owner approves."). The meaning appears unchanged. Review against Pablo's words below.

## Pablo's direction, 30 November 2026, through the Team 001 lead

- Goal: "The goal is for the signed-in LifeBuckets owner to connect Google Drive explicitly and for the server to read only the resources the owner approves. Google Sheets synchronization is planned separately for Sprint 007."
- D2: "Yes, Drive read is in scope", that is, "Drive read access to resources you approve is part of the purpose. Sheets is decided with Sprint 007." This decision is the authority; 02 is recording it.
- The definition is approved as written, with 04 refining the criteria during alignment. The base branch is `asfg/team/001`, and the taxonomy-path fix is inside Sprint 006.
- Still open: Google OAuth setup and any production deployment need Pablo's later approval, and where Sprint 006 merges is undecided.
- Added after the alignment request: "I think there is too much coding, but yes, please."
- *The Team 001 lead's interpretation, not Pablo's words:* with "very easy", this signals concern that the approved scope is heavier than the goal needs. The 36 paths are 18 existing files, 1 existing directory, 3 new directories and 14 new files; 13 of those new files are the Markdown companions ASFG requires. [Part 2](14-sprint-006-alignment-questions.md#could-a-smaller-scope-meet-every-commitment) asks every reviewer about it.

## Material commitments

```mermaid
flowchart TB
    obj["Objective<br/>owner connects Drive;<br/>server reads only<br/>approved resources"]
    life["Connection lifecycle<br/>S006-CONNECT, AC01<br/>S006-MINIMUM-SCOPE, AC02<br/>S006-APPROVED-ONLY, AC03<br/>S006-DISCONNECT, AC05<br/>S006-REVOKE, AC06"]
    always["Always true<br/>S006-OWNER-ONLY, AC04<br/>S006-SECRETS, AC07<br/>S006-READ-ONLY, AC08"]
    deliver["Delivery<br/>S006-REGRESSION, AC09<br/>S006-HOSTED, AC10<br/>S006-RELEASE-BRANCH<br/>S006-COMPANIONS"]
    obj --> life & always & deliver
```

*Figure: The twelve commitment IDs, grouped by what they protect. Each review cites these IDs.*

| ID | Commitment | Criterion |
| --- | --- | --- |
| S006-CONNECT | Drive access starts only by the owner's explicit choice and Google consent | AC01 |
| S006-MINIMUM-SCOPE | Consent asks only for the scopes 05 records | AC02 |
| S006-APPROVED-ONLY | The server reads only resources the owner approved | AC03 |
| S006-OWNER-ONLY | Only the signed-in owner reaches the Drive endpoints | AC04 |
| S006-DISCONNECT | Disconnect deletes the credential and revokes the grant | AC05 |
| S006-REVOKE | Access revoked at Google leads to a clear reconnect state | AC06 |
| S006-SECRETS | Client secret and owner tokens never leave the server | AC07 |
| S006-READ-ONLY | No Drive or Sheets writes; map data and colors unchanged | AC08 |
| S006-REGRESSION | Existing suites pass, including the taxonomy-path fix in the three code files | AC09 |
| S006-HOSTED | Pablo's hosted check, recorded with build, revision, date and device | AC10 |
| S006-RELEASE-BRANCH | `scripts/chatkit/deploy.py` no longer accepts only the Sprint 004 branch, so S006-HOSTED can be released | None yet; supports AC10 |
| S006-COMPANIONS | Each changed source file gets its Markdown companion, as ASFG requires | None yet |

## How to report

Each reviewer works read-only against this baseline, writes only in its own `docs/asfg/` stage folder, and finishes its first-pass report before reading the others' new conclusions.
The report states the reviewed baseline, the commitment IDs covered, the source sections and revisions used, anything missing, contradictory or ambiguous, the amendments required or an evidenced no-change finding, and the downstream effects.
It ends with one verdict: `ALIGNED`, `CHANGE_REQUIRED`, `NEEDS_DECISION` or `MISSING_EVIDENCE`. No reviewer changes the sprint, code or another stage's files.
