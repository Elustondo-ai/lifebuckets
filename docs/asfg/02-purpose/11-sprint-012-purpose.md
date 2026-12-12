# The purpose restated for SPRINT-012

This page restates the purpose for SPRINT-012's requests R1 to R4 and R6, using Pablo's answers of 11 and 12 December 2026. They are on Planning's [page 40](../07-planning/40-sprint-012-decisions-and-scope.md) (`03a4adbad638`, uncommitted), relayed by 00, with Planning's [questions](../07-planning/42-sprint-012-owner-questions.md) (`3243cf45f587`).
Like the other Purpose pages, it is a draft that no one has accepted. D1 to D5 are Purpose's decisions on [page 03](03-acceptance-questions.md); Planning's are written "Planning's D2" and so on.

```mermaid
flowchart LR
    r["Register: separate<br/>from Google sign-in"] --> l["Start locally: the work<br/>stays in this browser"]
    l --> f["Choose a root folder in<br/>the User's own My Drive"]
    f --> c["Close day: a verified copy<br/>in History, then reset"]
    c --> x["Close account: files kept,<br/>download, app grant revoked"]
    ai["AI: owner only,<br/>never in local mode"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef gate fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:6 4,color:#1f2937
    class r,l,f,c,x ok
    class ai gate
```

*Figure: A User's path through SPRINT-012. Each step keeps the day in one place the User owns: their browser, then their own Drive.*

## Who it is for, and how they start

- **Registration.** A User becomes a member only by registering; signing in with Google alone creates no membership. Each registration keeps its own map apart, even on a shared browser.
- **Local work (Planning's D4).** A registered User can start without Drive. Their work always stays in the browser, with a warning shown the whole time that it lives only there. Pablo chose "Always keep" over Planning's keep-or-session choice. Signing out never deletes it; only closing a local-only account does, as below. If the browser loses it, the app says so and never quietly starts again.

## The User's own Drive folder

- **Connecting a root folder (Planning's D2, revised 12 December, and D6).** The User chooses a LifeBuckets root folder in their own My Drive and gives LifeBuckets access through their own Google consent. LifeBuckets creates the tracker and a History folder there, owned by the User, and uploads the earlier local snapshots. Each snapshot's browser copy stays after its upload is verified, until the User clears browser data ("Keep in browser too", 11 December), so D4 stands. This reverses page 07's access through the server's identity and page 09's "no new file and no new Google scope".
- **One truthful source.** The browser holds the day until the folder's tracker is verified; from then on, that tracker is the only live source, never both at once. The snapshots kept in the browser are copies of closed days, not a second live source.
- **A participant, not the owner (Planning's D2, revised 12 December).** In Pablo's words, overriding 00's recommendation of `drive.file`: "For SPRINT-012, select the full drive OAuth scope rather than drive.file", because LifeBuckets "is a participant in an existing personal information ecosystem, not the exclusive owner of that ecosystem". So it may discover, read and modify existing files in its configured root folder, whoever made them: the User, ChatGPT or another app. This replaces Purpose's 11 December answer to page 06's question: files added to the root folder later are in reach.
- **The boundaries Pablo set.** A configurable LifeBuckets root folder, which the backend enforces: no call reaches a file outside it. No deletion, permission change or other consequential operation without the User's explicit authorization. Credentials are never given to agents. The first deployment is limited to authorized personal users. Because Google's consent screen grants all of Drive, the app should say it touches only the root folder.
- **"Verifiable by Design"** (Pablo, 12 December, as 00 relayed; not yet in a written record). LifeBuckets isn't Google-verified today, but is built to meet Google's verification requirements. Public distribution, formal verification and Google's security assessment come later.

## Tensions with earlier purpose text

- **Approval by folder, not by file.** D2's 30 November "resources you approve" and pages 06 and 07 approved file by file, through the picker or sharing. Now the User approves by choosing the root folder, and LifeBuckets' own boundary, not Google's grant, keeps "only what the User approves" true.
- **Editing files other apps made** happens only on the User's own action, and page 07's rule that nothing is overwritten silently still applies. The September exclusion of automatic synchronization still holds.
- **The Assistant's whole-screen help: closed 12 December.** It assumed no Drive content on screen. Pablo chose "Yes, whole screen" over "Names only" and "No Drive files": root-folder files a screen shows, by name or content, go to OpenAI too, and the help sheet says so ([page 10](10-assistant-help.md)).
- **One person.** Page 01 describes one User. "Authorized personal users" keeps each map personal, as page 07's self-serve decision already did.

## Closing a day

- **A verified copy per day (Planning's D2 and D3).** Close day copies the whole spreadsheet into the History folder, verifies it, then resets the day. This replaces the History-tab close for everyone: linked users connect a folder at their next close, and existing History and History-Legacy tabs are never changed.
- **Nothing lost.** The reset waits for a verified copy. Cancelling the folder step, a denial or a failed copy leaves the day open. In local mode, the day's snapshot stays in the browser.
- **Not today (Planning's D5)** turns the square white and records the outcome "not today" and the earlier mark separately, so "Still to do today" can restore it. White is neutral, so rest still doesn't look like failure (question 5). Counts come from the recorded outcome, never from a color alone.

## Closing an account, and the Assistant

- **Close account (Planning's D7)** ends the membership after two confirmations and keeps every file in the User's Drive unchanged. The User is offered a download. LifeBuckets also revokes its own OAuth grant, which ends the grant for Team 002's Calendar and Tasks scopes too ("Yes, revoke", 11 December, extending D7). That doesn't remove Drive sharing: a tracker linked since Sprint 006 stays shared as Editor with the service account. So the guidance says how to remove that share and any the User added, and LifeBuckets never promises that closing an account ends every access, as Pablo's brief requires.
- **Local-only accounts, a refinement of D7.** When a User who never connected a folder closes their account, the browser copy is deleted once the download has been offered and both confirmations are given. Pablo chose "Delete after download" on 11 December, as 00 relayed, knowing it refines D7, which kept browser copies until the User cleared them. Nothing of a closed account stays on a shared device.
- **AI (Planning's D8)** stays owner-only and is blocked in local mode, so work that lives only in a browser never goes to OpenAI. Page 10's terms otherwise hold.

## What this changes

- **Purpose's D2** covers the User's own root folder through their consent: the files in it, the tracker, the History folder and one verified copy per closed day, and nothing outside it. Reminders and other Drive writes stay undecided. **D3:** Close day keeps that copy, or a browser snapshot in local mode.
- Page 09's History-tab section and page 07's server-identity access are superseded. Pages [02](02-outcomes-and-boundaries.md), [03](03-acceptance-questions.md), 09, 10 and the README are updated to match.
