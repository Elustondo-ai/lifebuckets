# SPRINT-012 Drive proof: what dev has, and Pablo's steps

Pablo approved the setup of [page 14](14-sprint-012-drive-proof-setup.md) on 11 December 2026 ("Yes, set it up"), as 00 relays. Pablo also chose a proof tracker made from Pablo's own dev copy with dummy values, and not to contact Team 002 now. This page gives the look-only result and the steps in order. Each cloud change is shown here before it happens.
> **Stopped on 12 December 2026.** P0 to P2 passed on 11 December, as 00 relays: the app, acting as A, created a Sheet and a History folder that A owns. Pablo stopped the proof before P3, saying "forget this POC proofs of things that we know will work". Pablo chose the full `drive` scope with the backend enforcing a root folder, and the server's authorization-code flow with a stored key. P3 to P6 were not run; SPRINT-012's unit tests and Pablo's live test on dev replace them. The documentation research on [page 16](16-sprint-012-drive-proof-docs-research.md) stays as reference. The proof's client, Picker key and Drive files are left in place until 00 asks Pablo about cleanup.

## Look only, 11 December 2026

ASFG-06 used Pablo's local `gcloud` to read the dev project; it changed nothing. In the commands below, `DEV_PROJECT` is the dev target's project ID in `scripts/chatkit/deploy.py`; 06 shows Pablo the full command before running it.

| Item | Found |
| --- | --- |
| Project | Active; its number matches the dev target in `scripts/chatkit/deploy.py` |
| APIs | Drive and Sheets are already on, so G3 needs only the Google Picker API. Identity Toolkit, Firestore and Firebase Hosting are on |
| API keys | One: "Browser key (auto created by Firebase)", 4 December, limited to Firebase's APIs. No Picker key |
| Consent screen and OAuth clients | 00's read-only look in Pablo's Chrome, 11 December, done (step 2). Audience: External, In production, user cap 0 of 100. Data access: no scopes listed at any level. Clients: one, "Web client (auto created by Google Service)", a Web application created on 5 December. There is no "LifeBuckets Drive proof" client yet |

```mermaid
flowchart TB
    subgraph before["Before any change"]
        direction LR
        s1["1 Pablo:<br/>creates B"] --> s2["2 Pablo:<br/>looks (G0)"]
    end
    subgraph changes["The four changes"]
        direction LR
        s3["3 06: Picker<br/>API (G3)"] --> s4["4 Pablo: scope and<br/>test users (G1)"] --> s5["5 Pablo:<br/>client (G2)"] --> s6["6 06:<br/>key (G4)"]
    end
    subgraph proof["The proof"]
        direction LR
        s7["7 Pablo: folder and<br/>dummy tracker"] --> s8["8 06 writes the page;<br/>Pablo runs it"]
    end
    before --> changes --> proof
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class s3,s6 ours
```

*Figure: The steps in order. Blue steps are gcloud commands that 06 runs only after 00 relays Pablo's yes for that exact change.*

## The steps

1. **Accounts.** Agents never create accounts or handle passwords or codes. **Changed, 11 December:** Pablo chose the main account as A, and as B the test account from 4 December, which is new and empty. A therefore holds Pablo's real data. `drive.file` still limits the proof app to the items it creates or Pablo picks, and afterwards Pablo can delete the proof items and remove the app's access. No address is recorded.
2. **Pablo looks (G0)** in Google Auth Platform for the dev project, with 11's guidance. Pablo reports, with no emails, whether it is set up, the user type, the publishing status, the number of test users, the scopes under Data access, and the client names under Clients.
3. **06 turns on the Picker API (G3)**, after Pablo's yes: `gcloud services enable picker.googleapis.com --project=$DEV_PROJECT`. **Done, 11 December:** after the permission check in 06's session blocked the command, Pablo ran it in Pablo's own terminal. 06's read-only check at 22:48 UTC shows the Picker API enabled.
4. **Pablo, in the console (G1):** under Data access Pablo adds `https://www.googleapis.com/auth/drive.file`. The app is In production for External users, so any Google account can consent, and A and B need no test-user listing. Pablo doesn't press "Back to testing", which would limit dev's Google sign-in to test users (*inferred*). `drive.file` is non-sensitive, so no verification is expected (*inferred*). If Google asks for it, Pablo stops and asks. **Done, 11 December,** by 00 in Pablo's Chrome with Pablo's yes: `drive.file` is listed as non-sensitive and still there after a reload. No verification was asked for and no other scope was added.
5. **Pablo, in the console (G2):** Clients, Create client, Web application, named "LifeBuckets Drive proof", with the JavaScript origin `http://localhost:8765` and no redirect URI. Pablo keeps the client ID; the secret is never used, so it is saved nowhere. **Done, 11 December,** by 00 in Pablo's Chrome with Pablo's yes, with the AI-agent box unticked. The public client ID is in a file beside the key; both files are readable by Pablo only. **Incident:** while the dialog was closing, 00's page-reading tool received the client secret's value. It was not copied or stored, the proof never uses it, and 00 recommended that Pablo disable or delete that secret.
6. **06 creates the Picker key (G4)**, after Pablo's yes: `gcloud services api-keys create --project=$DEV_PROJECT --key-id=drive-proof-picker --display-name="LifeBuckets Drive proof (Picker)" --api-target=service=picker.googleapis.com --allowed-referrers="http://localhost:8765/*,https://docs.google.com/*" --format="value(response.uid)"`. The key's value goes straight into the proof folder without being shown: `get-key-string drive-proof-picker --format="value(keyString)"` writes it to a file there. **Done, 11 December:** Pablo ran both commands. 06's read-only check at 22:55 UTC shows the key limited to the Picker API and the two sites. The key file holds 40 bytes, sits outside any repository, and was not read. The proof page will load it from that file and never show or log it.
7. **Pablo prepares the proof data**, as in the next section.
8. **06 writes the page** in `~/lifebuckets-drive-proof-012/`. Pablo serves it with `python3 -m http.server 8765 --bind 127.0.0.1 --directory ~/lifebuckets-drive-proof-012/site`, opens `http://localhost:8765`, and runs [page 13's](13-sprint-012-drive-proof-plan.md) checks as A and then B. **Written, 11 December:** `site/index.html` (SHA-256 `39a373e3210d`) runs P0 to P6 with Google's browser token flow, the Picker and the Drive and Sheets APIs. The `site` folder holds only the page and links to the two key files, so the server exposes nothing else. The page never shows a token, the key, the client ID, a file ID or an email, and it identifies each account by a short hash. 06 checked its script's syntax; it has not run against Google.

## The proof tracker, with no real data

Pablo changed this step on 11 December, as 00 relays. A script sanitizes a download of Pablo's tracker, and the same sanitized file later becomes the starter template that 09 bundles in the sprint.
1. Pablo downloads the tracker as `.xlsx` to a folder outside the repository, such as `~/Downloads`, and tells 00 its name.
2. Only after 00 relays the name, 06 runs `python3 -I ~/lifebuckets-drive-proof-012/sanitize_tracker.py ~/Downloads/NAME.xlsx`. The script uses only Python's standard library and reads the raw file only to transform it. It writes `proof-tracker-sanitized.xlsx` beside the key, readable by Pablo only, and prints counts and cell references but never a value. It keeps every tab, style, header, label and formula, and drops formulas' stored results so Sheets recalculates them. It replaces every other value: Category 1, Bucket 1.1 and Sub-bucket 1.1.1, Item IDs A, A1 and A1a, and statuses as a mix of -2 to 2 and blanks. It clears the LifeBuckets cycle block, check-in and reflections, and History's data rows. It removes notes, comments, links, headers and footers, and writes neutral document properties with no author. It refuses a file with charts, images, drawings, pivot tables or external links. With Pablo's yes, `--drop-drawings` removes drawings instead and reports only how many shapes, pictures and text runs they held. 06 tested it on synthetic workbooks with planted markers, and none survived. **11 December:** the first run refused Pablo's download because of its drawing parts. The final run followed Pablo's choices, kept in a local config file outside the repository. It kept Pablo's category and bucket names, with Pablo's renames, removed the status and legacy history tabs, left Main Link blank, and dropped five empty drawing parts. Result: 3 tabs, 0 formulas, 76 values replaced, 97 cleared, 172 data rows deleted, and 11 renames covering 15 cells. The self-check passed, and only the standard schema web addresses remain. Pablo reviewed the names list, which went to Pablo through 00 and is not recorded here, and approved the file as it is ("Approve it", 11 December). It is also the starter for 09 to bundle in the sprint.
3. Pablo opens the sanitized file and reviews it before it is used, including any formulas the script lists, data-validation lists and named ranges. Pablo then deletes the raw download.
4. As A, Pablo uploads it to A's My Drive, outside "LifeBuckets proof", and saves it as a Google Sheet named "Proof tracker" for P3 and P4. As A, Pablo also creates the empty folder "LifeBuckets proof" and, for P5's option, a blank sheet "Shared to B" shared with B. In A's copy only, so the starter stays clean, Pablo adds a "Proof checks" tab with three formulas for P3: `=COUNTIF(Daily!E2:E1000,2)`, `=TODAY()` and `=IF(Daily!B2="","empty",UPPER(Daily!B2))`. **Done, 11 December,** by 00 at Pablo's request, at the root of A's My Drive. "Proof tracker" has 4 tabs: Daily, Proof checks, LifeBuckets and History. It was uploaded through Pablo's Google Drive connector, a different OAuth app, so the proof app reaches it only once it is picked in P4. Proof checks shows 8, the day's date, and the first category's name in capitals. The empty folder exists. "Shared to B" is shared with B as Viewer, possibly with an email, because the connector cannot turn notification off.

**Risk, not raised with Team 002 (Pablo, 11 December):** a project has one consent screen, so if Team 002 uses the dev project, its scopes, test users and publishing status are shared with this proof. Step 2 is repeated just before the session, and a change there is recorded as a limitation.
