# SPRINT-012 Drive proof: accounts, Google setup and evidence

This page lists what [page 13's proof](13-sprint-012-drive-proof-plan.md) needs. Everything goes in the dev project, whose ID and number are in the dev target of `scripts/chatkit/deploy.py` (*code shows*). The Picker's app ID is that project number, and `drive.file` grants belong to that app (*inferred*). Pablo approved this setup on 11 December 2026, as 00 relays. The look-only result and Pablo's steps are on [page 15](15-sprint-012-drive-proof-steps.md), and each change is still shown to Pablo before it happens.

```mermaid
flowchart TB
    subgraph now["Before the yes"]
        direction LR
        g0["G0 Look only:<br/>consent, APIs, clients"] --> yes{"Pablo's yes"}
    end
    subgraph setup["Pablo, after the yes"]
        direction LR
        acc["Accounts<br/>A and B"] --> g["G1 to G4"] --> data["Proof folder and<br/>proof tracker in A"]
    end
    subgraph proof["The proof"]
        direction LR
        page["06 writes the<br/>local page"] --> run["Pablo runs it:<br/>A, then B"] --> ev["06 records<br/>the result"]
    end
    now --> setup --> proof
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class yes wait
```

*Figure: The order of work. Only G0 can happen before Pablo's yes.*

## Accounts and proof data

| Account | Role | Holds |
| --- | --- | --- |
| A | The user | Pablo's main account, as Pablo chose on 11 December, so it holds Pablo's real data. `drive.file` still limits the app to the items it creates or Pablo picks. In its My Drive: an empty folder "LifeBuckets proof", and a "Proof tracker" outside it |
| B | The second identity | Pablo's test account from 4 December, new and empty; it is shared one blank sheet from A |

Pablo creates both accounts; agents never create accounts or enter credentials. The proof tracker has the real structure: Daily, LifeBuckets and History tabs, conditional colors, and a few formulas, including one across tabs and one volatile `TODAY()`. Its values are dummy ones. Pablo chose to build it from Pablo's own tracker with the values replaced, so its layout and formulas are real. On 11 December the method changed from a copy edited by hand to a script that sanitizes an `.xlsx` download; page 15 gives the steps that keep Pablo's data out.

## Google setup in the dev project

| # | Change | Kind | Approves |
| --- | --- | --- | --- |
| G0 | Google Auth Platform: whether a consent configuration exists, its user type, publishing status, test users and scopes; enabled APIs; existing OAuth clients. Firebase's Google sign-in on dev suggests one exists (*inferred*) | Look only | None; 11 or Pablo looks |
| G1 | Add `drive.file` under data access. If the status is Testing, add A and B as test users | Change | Pablo |
| G2 | A new Web OAuth client, "LifeBuckets Drive proof", with the JavaScript origin `http://localhost:8765`. No redirect, and its secret is never used | Change | Pablo |
| G3 | Turn on the Google Picker API; Drive and Sheets are already on (page 15) | Change | Pablo |
| G4 | A new API key, restricted to the Picker API and the sites `http://localhost:8765/*` and `https://docs.google.com/*`, as for Sprint 006's spike | Change | Pablo |

The proof needs no Cloud Run, Firestore, IAM, secret, billing, deploy or repository code. `drive.file` is a non-sensitive scope, so the proof needs no Google verification (*inferred*; 11 confirms for production). Team 002's user OAuth for Calendar and Tasks may share this consent screen. Pablo chose not to raise it with Team 002 now, so page 15 notes the risk.
A local page in the same project stands in for the dev website, which would need repository code and a deploy before the sprint starts. If 05 later keeps refresh tokens on the server, the per-file results still hold, because grants attach to the user and the app, not to one token (*inferred*).

## Who does what, and the evidence

- **Pablo:** approves the accounts and G1 to G4, makes them, creates the proof data, and runs the session in Pablo's own browser, signing in as A and then B.
- **ASFG-06:** once Pablo approves, writes the page: static HTML and JavaScript of about 200 lines, in a new folder outside the repository, served by `python3 -m http.server 8765`. It never sees a credential, then reads the results and writes the result page.
- **11:** may make the G0 look and records the setup; 00 relays every approval.

The result page records the date, the page's SHA-256, the browser, the operating system and the account types, with no addresses. For each of P0 to P6 it gives the verdict and the observed fields: HTTP status, `ownedByMe`, MIME type, tab and formula counts, and differences by cell reference. It holds no file ID, email, token or tracker value. Pablo's screenshots, with emails hidden, show the consent, the folder picker, the new items in Drive, the copy's tabs and B's refusal.
Afterwards both grants are revoked and Pablo may delete the proof folder. Pablo decides whether to keep the G2 client, the G4 key, and A and B for SPRINT-012's dev work and walkthrough.
Handoffs: **05**, the token design; **11**, consent and clients on dev and production; **02**, P6's answer. The consent screen shared with Team 002 stays a noted risk.
