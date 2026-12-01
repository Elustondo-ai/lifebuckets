# Sprint 006 spike: Google setup, approvals and evidence

> **Superseded on 30 November 2026.** Pablo approved these changes, and the [run guide](10-sprint-006-spike-run-guide.md) lists them, but this Drive spike never ran. The rescoped Sprint 006 reads and writes each user's own tracker sheet through the server's service account; see [page 11](11-sprint-006-rescope-proof.md).

The [spike](08-sprint-006-spike-plan.md) needs a few changes in Google Cloud. They go in the production project, `lifebuckets-bd43d` in `scripts/chatkit/deploy.py`, because the Picker's app ID is that project's number; a result from another project might not carry over (*inferred*). Most are also needed for AC10.

```mermaid
flowchart LR
    subgraph spike["For the spike"]
        direction TB
        g0["G0 Look: consent screen,<br/>audience, status"]
        g1["G1 drive.file listed;<br/>test user if Testing"]
        g2["G2 Web OAuth client,<br/>local redirect"]
        g3["G3 Picker API and<br/>Drive API on"]
        g4["G4 API key: Picker only,<br/>local site, docs.google.com"]
        g6["G6 Test folder:<br/>two dummy files, a subfolder"]
        g0 --> g1 --> g2 --> g3 --> g4 --> g6
    end
    subgraph b5["Later, under B5, for AC10"]
        direction TB
        l1["Production redirect<br/>and site on the key"]
        l2["Publishing status"]
        l3["Client and grant secrets<br/>in Secret Manager, IAM"]
        l1 --> l2 --> l3
    end
    spike --> b5
    classDef look fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class g0 look
```

*Figure: The spike's setup in order, and what the sprint adds later. G0 (grey) only looks and changes nothing. Optional G5 is not shown.*

## Setup and approvals

| # | Change | Approves |
| --- | --- | --- |
| G0 | Look, changing nothing: has Firebase's Google sign-in already created a consent screen, and what are its audience and publishing status? | None needed; 11 or Pablo looks |
| G1 | List `drive.file` under the consent screen's data access. If the status is Testing, add the chosen account as a test user. The status itself stays as it is | Pablo |
| G2 | A new Web application OAuth client with the redirect `http://localhost:8765/callback`; remove it afterwards or keep it for later live checks | Pablo |
| G3 | Turn on the Google Picker API and the Google Drive API. 05's B5 list names only the Picker, but `files.get` needs the Drive API | Pablo |
| G4 | A new API key restricted to the Picker API and to the sites `http://localhost:8765/*` and `https://docs.google.com/*` | Pablo |
| G5 | Optional: `http://localhost:8765` as a JavaScript origin on the client, used only if P1 fails | Pablo, before the session |
| G6 | The test folder: two dummy files and one subfolder | Pablo |

Not needed for the spike: Secret Manager, Cloud Run, IAM, Hosting, Firestore, billing or a deployment. No charge is expected, but current prices were not checked. The client secret sits in Pablo's terminal for one session, as the OpenAI key did for Sprint 004's live run, and he may replace it afterwards. Revoking at the end removes every scope that account granted to the project, so his next "Sign in with Google" may ask for consent again.

## Who does what

- **Pablo:** approves G1 to G6 and the session, makes the console changes, and starts the script in his own terminal. He signs in, consents and picks in his own browser, and can stop at any time.
- **ASFG-06:** after both approvals, writes the script outside the repository and reads its output. It never sees or types a Google credential, and it records the result in this folder.
- **11 Operations, with 05:** owns B5 and can turn G0 to G6 into an exact checklist. **The coordinator** passes the result to 05, 04 and 07 before readiness.

## Expected evidence

A result page in this folder records the date and time, the script's SHA-256, the browser, the operating system and the account type (no address). For each check it gives the verdict and the observed value: the HTTP status, the granted scope, and the minutes until the revocation showed.
Pablo's screenshots cover the consent screen, the Picker with its unpickable subfolder, the read, the refusal and the access page after revoking, with email addresses and file IDs hidden. The record holds no token, secret or file content, and it says what each observation does not show.

## Handoffs

- **05:** add the Drive API to the B5 list, and update "Unverified" from the results.
- **11:** make the G0 check and the G0 to G6 checklist under B5.
- **07:** no sprint task for the spike. Product implementation waits for its result, which can arrive while 07 and 08 finish.
- **04:** nothing now. If P5a fails, AC02's "nothing else" may need to allow identity scopes.
