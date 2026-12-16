# SPRINT-013: automating Pablo's regression sessions (options)

On 15 December Pablo asked to automate their regression testing: each manual T1 and T2 session takes about an hour and now holds up the build more than the coding does. Pablo then set the shape, through 00: Pablo signs in to Google and does the few strategic steps when asked, and automation does everything else. The limits hold: agents never sign in as a user, type a password or create an account; no Picker, no Google token in the browser, no full-Drive consent and no production change; and the public repo holds no email or ID.
**Status.** Proposal, ASFG-04, 15 December 2026, revised the same day for Pablo's input. Planning only: no code and no cloud change. Minutes and days are estimates. Row numbers are [06 page 25](../06-viable-proof-of-concept/25-sprint-013-session-script.md)'s.

```mermaid
flowchart LR
    commit["Every commit<br/>1: every row on<br/>simulated Google"] --> job["Each dev deploy<br/>2a: server job,<br/>about 15 rows"] --> gui["Then 2b: the runner<br/>drives the screens<br/>on dev"] --> report["Report: passed,<br/>or the one step<br/>Pablo must do"]
    pablo["Pablo, when asked:<br/>sign in, consent,<br/>strategic steps"] -.-> job
    pablo -.-> gui
    classDef auto fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef human fill:#fef3c7,stroke:#b45309,color:#1f2937
    class commit,job,gui,report auto
    class pablo human
```

*Figure: Green runs unattended. Amber is Pablo, only when the report asks: a sign-in, a consent or a strategic step, after which the run continues.*

## Options

| Option | What it covers | Cost | Pablo decides | Fits SPRINT-013 |
| --- | --- | --- | --- | --- |
| 1. Every row on simulated Google, each commit | Each pass rule on 06 pages 19, 20, 23 and 26 becomes an assertion; `test_proof.py` already runs the steps on `simulated.py`. Catches our logic, not Google's behaviour | 09, about 2 days | Nothing | Yes: the test files are in its list |
| 2a. A dev-only server job, after each dev deploy | The server runs the rows as T1 and T2 with the grants it stores, as Close day does offline: A, B, C1, C4, C5, D1 to D6, E, F1, F2, F4, F5 and three F6 cases. No sign-in and no new HTTP route. A missing or revoked grant stops the job, and its report asks Pablo for that one consent | 09 about 2 days, 11 half a day | The dev cloud change: the job and CI's right to start it | No: new files outside the list. A scope addition, or the next sprint |
| 2b. Screens on dev, in sessions Pablo signed in | Pablo signs in to the dev site once, as T1 and as T2, in a dedicated Chrome profile for each. The runner then attaches to that Chrome and drives the four steps, the tracker and Close on dev, reusing the existing browser specs. No custom token and no exception: Pablo does every sign-in | 09 about 2 days, 05 a threat entry | Accepting that the runner acts in sessions Pablo signed in (Pablo's input suggests yes) | As 2a |
| 3. Fixtures without Pablo | See below: possible inside the root only | Half a day, with 2a | Only the items marked below | With 2a |
| 5. 04's own: keep the simulator honest | Each live run records Google's answer shapes (fields and statuses, never values); a commit test compares `simulated.py` with them. It would have caught D4 early | 09, about 1 day | Nothing | With 2a |

Firebase custom tokens, in the first version of this page, are no longer needed, since Pablo signs in.

## Fixtures (option 3), honestly

- **Possible within the rules:** T1's grant creates files and subfolders inside the registered root (C1, D3) and moves what it made (D5); the account edits and moves inside the shared tree. Each run writes into its own dated subfolder and deletes nothing.
- **Not possible with drive.file:** sharing or unsharing a folder the user made, or moving a user-made item out of the root (F3, row 19). The runner could click through Drive's own pages in Pablo's signed-in profile, but that is brittle and changes sharing, so it needs Pablo's explicit yes. 04 recommends against it: these steps are rare.
- **Possible only by Pablo's decision:** sharing an app-made folder through T1's grant (a permission change), trashing old run folders (a deletion), or the account making fixture folders (against finding 7's rule). An app-made tree would also hide what C1 proved, since drive.file reaches everything it made.
- **So:** Pablo's LB013 tree stays as a standing fixture, made once, and every automated row leaves it as it found it.

## What stays with Pablo (option 4)

- **Routine release, about 2 to 5 minutes:** read the report, plus any consent or sign-in it asks for. The consent screen is In production, so grants don't expire weekly (11 page 26).
- **When sharing or revocation code changes, about 15 minutes:** unshare and re-share in Drive (G1), the moves in F3 and row 19, and removal in Google Account (G5). Each revoke (G3, G5) ends a grant, so the report then asks for a fresh consent, and the run goes on.
- **Once:** row 13's wrong-account pick in a Guest window (AC29's condition). AC22's walkthrough stays Pablo's, and agent runs never count as acceptance.

## Recommendation

1. Start option 1 now in SPRINT-013. It needs no decision, and phase 5 plans it already ([page 22](22-sprint-013-testing-strategy.md)).
2. Pablo decides 2a and 2b, with 5 alongside. If the answer is yes, 07 places them: in SPRINT-013 as a scope addition, since phases 5 to 7 are where the sessions recur, or else first in the next sprint.
3. **Guards:** dev project and the allowlisted uids only; nothing logged but booleans and counts; never run on a pull request, since CI logs of a public repo are public. For 2b, use one dedicated profile folder per test account, never Pablo's main profile, with the debugging port on localhost only and closed after each run. AC24 switches the proof path off at sprint close, so a job that outlives the proof needs its own criterion and 05's design.
