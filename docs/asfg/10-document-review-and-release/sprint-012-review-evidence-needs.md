# SPRINT-012: what 10 needs to review it

This note answers 07's question on [page 42](../07-planning/42-sprint-012-owner-questions.md): what evidence ASFG-10 needs to review SPRINT-012 independently. The sprint covers registration, local mode, a My Drive folder with user OAuth (`drive.file`), Close day into a verified copy, Close account and R6's outcome fixes ([page 40](../07-planning/40-sprint-012-decisions-and-scope.md)). It applies the lessons of Sprint 010's [R1](sprint-010-r1-review.md). The rule is the same as in R1: suites and code reading can show an implementation, but only real Drive files or Pablo's own use can show what Google does.
**Status.** ASFG-10, 11 December 2026. A list of needs, not a review. It approves nothing.

```mermaid
flowchart LR
    docs["Owner documents and 04's<br/>criteria, each with a method"] --> rev["10's review:<br/>repeat, read, compare"]
    sim["Suites with a simulated Drive<br/>and failure injection"] --> rev
    proof["06's Drive proof and<br/>11's records on dev"] --> rev
    rev --> rec["Findings and a<br/>recommendation"]
    pablo["Pablo's own walkthrough"] -.-> acc["Criteria that only<br/>he can show"]
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class proof,pablo wait
```

*Figure: Three inputs 10 can check, and one only Pablo can give. Amber items happen on dev, outside the suites.*

## Always

- **A bound revision.** The commit, a clean tree, the sprint state's SHA-256 and its scope list. The sprint must be started before the code is written, so Git shows the order; in Sprint 010 it did not.
- **Criteria with methods.** 04's rows each name a test or a human check, and 02, 03, 05 and 08's pages are final for the sprint.
- **Suites I can repeat as written.** I need 09's logs with versions. The Python and browser suites need a simulated Drive and OAuth provider that holds owners, folders, copies, versions and failures, so that no test calls Google.
- **No personal data.** Accounts are named by role ("owner", "disposable B"). File and folder IDs are shortened, and screenshots are cropped.

## By area

| Area | Evidence 10 needs | From |
| --- | --- | --- |
| OAuth, `drive.file` | 05's design for the exact scopes, the state and PKCE checks, where tokens live, refresh and revocation, and one design shared with Team 002. Tests: a denied or cancelled consent changes nothing; a canary test shows no token in any answer, log or browser store; tokens are bound to the account, so B cannot use A's. On dev, a screenshot of the consent screen listing only the approved scopes, and 11's record of the consent configuration. | 05, 09, 11 |
| Drive ownership | 06's proof: a folder picked; a Sheet and a History subfolder created; the user as owner; access to the existing tracker through the picker; a second identity refused. Tests: the picked file must be the original tracker's file ID before any copy, and a wrong file, a trashed folder or a full quota are refused with no write. | 06, 09 |
| Close recovery | 05 and 08's table of each step (copy, verify after recalculation, recheck, reset), with the result of a failure or timeout at each. One test per row, with failures injected: the day stays open, nothing is reset early, and a retry after an unconfirmed copy never makes a second file. The close record must survive a restart and more than one instance. 06 shows on dev that formatting, custom tabs and formulas survive the copy. | 05, 08, 09, 06 |
| Existing linked users (D3) | A test that the folder step comes first and that cancelling leaves the day open. The History and History-Legacy tabs must be unchanged, compared cell by cell before and after. A dry run on dev with a copy shaped like Pablo's real tracker, and 11's plan for his first production close. | 09, 06, 11 |
| Snapshot upload (D6) | Tests that each snapshot carries its ID, that a retry never duplicates a file, that a partial upload resumes, and that a local copy stays until its file is verified. Also that uploads stay within Google's request limits. | 09 |
| Close account | Two confirmations, the download and the guidance. Before and after closing: each Drive file's ID, version and modified time, unchanged. The simulated Drive must record no write during closure. The app's stored tokens and membership must be removed, and a re-registration must get a new generation. | 09, 06 |
| Regression | Every Sprint 010 test that still holds keeps passing, with 04 naming the replaced rows. The D5 counts and outcome store pass, and the 20-squares check shows no 429. 11's record of Pablo's dev use for S010-AC14 and AC33 sets the baseline. | 04, 09, 11 |

## What would block a review

Missing items leave those criteria UNVERIFIED, not failed. Three things would block a review outright:
- no simulated Drive, which leaves only live calls;
- tokens in logs or test output;
- Team 002 changing `server/app.py` or `scripts/chatkit/deploy.py` in an order nobody has recorded. Then I can't tell which combined state I am reviewing.
