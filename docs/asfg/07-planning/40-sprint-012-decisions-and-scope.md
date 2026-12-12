# SPRINT-012: Pablo's decisions and the approved scope

On 11 December 2026 Pablo asked ASFG-07 for a proposal for the next sprint, in his Google Doc "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11", which holds his brief and requests R1 to R6. Planning answered in its chat with a scope and eight decisions, D1 to D8. Pablo then answered each in 00's chat, one at a time, as 00 relayed. This page records his exact answers and the scope he approved. The adjusted backlog is on [page 41](41-sprint-012-backlog.md), and the questions for each owner are on [page 42](42-sprint-012-owner-questions.md).
**Status.** ASFG-07, 11 December 2026. A record of decisions; it starts nothing. No owner document covers R1 to R6 yet, so no story text is quoted here.

```mermaid
flowchart LR
    d2["D2 full Drive,<br/>root folder"] --> r2["R2 connect a folder"] & r3["R3 copy at close"]
    d3["D3 force a folder"] --> r3
    d4["D4 always keep"] --> r1["R1 register, local"]
    d5["D5 not today is white"] --> r6["R6 choices and counts"]
    d6["D6 upload everything"] --> r2
    d7["D7 download and guidance"] --> r4["R4 close account"]
    r1 & r2 & r3 & r4 & r6 --> s["SPRINT-012 scope,<br/>approved"] --> g{"Owner documents;<br/>proof gate removed"} --> start["Start: Pablo's<br/>order of 12 Dec"]
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class g,start wait
```

*Figure: Which decision shapes which request, and what stands before SPRINT-012 starts.*

## Pablo's answers, 11 December 2026

| # | Question | Pablo's answer | Planning had recommended | What it settles |
| --- | --- | --- | --- | --- |
| D1 | Sprint ID | "SPRINT-012 (Rec.)" | The same | SPRINT-011 stays with Team 002's proposal |
| D2 | Who owns the Drive files | "Yes, own My Drive (Rec.)" | The same | User OAuth with `drive.file`, a folder picker, and files the user owns in their own My Drive. It reverses S006-AC11 and 02's "no new Google scope" |
| D3 | Existing linked users | "Force a folder" | Keep the History-tab close until they connect a folder | Each linked user connects a folder at their next Close day, so the History-tab close is retired for everyone. Existing History and History-Legacy tabs stay untouched, and the existing tracker is kept, as the brief says |
| D4 | Local data on a shared device | "Always keep" | An explicit keep-or-session choice | Local work always stays in the browser, with the persistent warning only |
| D5 | How Not today is kept | "not today is white" | A recorded outcome, never inferred from green | Not today sets the Action square to white. "Still to do today" restores the earlier red or yellow, with yellow as the fallback; Pablo did not contest that part. How the close review counts a white Not today is being settled with 04 and 08 |
| D6 | What moves to Drive | "Everything" | The current tracker only | Connecting a folder carries the current tracker, an open day included, and also uploads the earlier local day snapshots into the History folder |
| D7 | After closing an account | "Download + guidance (Rec.)" | The same | Drive stays untouched; the user is offered a download and told how to remove the app's access |
| D7, refined | A local-only account that closes | "Delete after download" | — (02 asked) | For a user who never connected a folder, Close account deletes the browser copy, after the download is offered and both confirmations are given. Drive users are unchanged, and Drive stays untouched |
| D7, extended | Revoke the app's Google grant at Close account? | "Yes, revoke (Rec.)" | 05 recommended it | Close account also revokes the app's Google grant. Files are unchanged, and the grant for Team 002's Calendar and Tasks scopes ends too |
| D4 and D6 | Delete a snapshot from the browser after its upload is verified? | "Keep in browser too" | — (05 proposed deleting) | D4 stands: after its upload to the History folder is verified, the browser copy stays until the user clears browser data |
| D4, missing copy | A local-only user in a second browser, or after clearing this one | "Explain only" | — | They are told where the tracker is and asked to connect Drive from the original browser; no new local tracker is offered. After clearing the only browser, the tracker is gone, so Close account and registering again is the only fresh start |
| D2, the key | Where the Drive key lives | "A: one stored key" | 05 recommended C | One KMS-encrypted refresh token per user, as 05's page 24 designs, with no pop-ups after the first approval. 05's page 28 compares A, B and C. 06's page 16 notes that an app still in Testing gets tokens that last 7 days, so 11's consent-screen answer decides how long the key lasts |
| D2, revised 12 Dec | Keep `drive.file`, or the full `drive` scope with the backend held to a root folder? | First "i agree with gpt general direccion"; then, overriding 00's recommendation of `drive.file`: "For SPRINT-012, select the full drive OAuth scope rather than drive.file", because LifeBuckets "is a participant in an existing personal information ecosystem, not the exclusive owner of that ecosystem" | `drive.file` (00 and Planning) | SPRINT-012 builds: full Drive delegated authorization with OAuth 2.0; the backend authorization-code flow with securely stored refresh tokens; a configurable LifeBuckets root folder; programmatic enforcement of the root-folder boundary (file ancestry, shortcuts, destination folders, permitted operations); one central Google Workspace integration with credential management and no new microservices; no deletion, permission change or other consequential operation without explicit authorization; and a first deployment restricted to authorized personal users. New criterion: SPRINT-012 discovers, reads and modifies a pre-existing test document that LifeBuckets neither created nor had individually selected. Google's verification and security assessment for the restricted scope are future public-product concerns. Adding the scope to dev's consent screen needs Pablo's yes |
| Registration, 12 Dec | Who may register in the first deployment? | "Anyone locally" | Only allowlisted accounts | Anyone may register and work in local mode; only allowlisted Google accounts may connect Google Drive. Pablo was told this lets strangers use the app locally |
| Start details, 12 Dec | Objective, retention, align, dev consent | Objective: "Approve"; retention: "No, keep until closed" | Retention limits | The objective on [page 43](43-sprint-012-start-definition.md) is approved. No retention limits: records stay until Close account deletes them. 00 skips the sprint align, since Pablo wants implementation. Dev's consent screen stays In production, unverified. Pablo also added a criterion for Disconnect, "Add it (Rec.)", now S012-AC19 |
| D8 | Who gets AI | "Owner only for now (Rec.)" | The same | AI stays owner-only and is blocked in local mode; R5's rule waits for the sprint after |

## Later on 11 December

- **D2 reconfirmed.** Pablo asked "why does the server need access to my Google Drive?" and proposed sharing a folder with the service account instead. 00 walked through it with him: a Google sign-in gives no Drive access, and files a service account creates in a shared folder belong to it, so creating them fails because it has no storage quota, though it can still edit files the user made. He confirmed user OAuth with `drive.file` and the picker: "Okay, I like the idea… Let's continue the implementation using all this clarification." Set aside: the user makes the tracker and a History workbook, and the server adds one tab per day.
- **The starter (R1).** Pablo downloads his real tracker as .xlsx, outside the repository, and an agent makes a sanitized copy ("yes, sanitize my file"). That copy becomes the bundled starter `lifebuckets-tracker-template-v1.xlsx` and the Drive proof's tracker. The raw file never enters the repository, and Pablo reviews the sanitized copy before anything is committed. **Approved by Pablo on 11 December**, "Approve it": three tabs, Daily, LifeBuckets and History, with his bucket structure, personal names replaced, and notes, history, links and drawings removed. It stays outside the repository until SPRINT-012, where 09 puts it at `lifebuckets-master/lifebuckets-tracker-template-v1.xlsx`, replacing today's generic template.

- **Verifiable by Design, 12 December.** Pablo adopted it as a non-functional requirement: LifeBuckets is not Google-verified today, but is built to meet Google's published OAuth verification requirements so it can be submitted later. He accepts the unverified-app warning for personal use. Formal verification, the security assessment and its yearly renewal are future milestones, undertaken "when public distribution becomes a business objective". 05 documents the scope justification, security controls, data lifecycle and external AI data handling.

## The scope Pablo approved

"Approve (Rec.)": **SPRINT-012 covers R1, R2, R3, R4 and R6's outcome fixes.** It was to start only once the Drive proof passed and the owner documents existed. Skip to Do (R6) and the R5 composer go to the sprint after.

**12 December: the proof gate is removed.** Pablo wrote: "claude, forget this POC proofs of things that we know will work. please implement the right architecture and writ unit tests and i will test de app live in dev". P0 to P2 had passed on 11 December; unit tests and his live test on dev replace the rest. 00 treats this as his order to start, once the owner pages reflect the full-drive decision. The start definition is [page 43](43-sprint-012-start-definition.md).

## Before a start

1. SPRINT-010 is closed (`7a338b8`, 11 December), carrying AC14, AC15 and AC33 forward.
2. The owner documents reflect the full-drive decision, and 08 writes the task table; page 43 lists what is still missing.
3. 00 commits the pending pages for a clean tree and starts the sprint from page 43.

D6 reaches further than the brief, which deferred "migrating historical data": it moves the browser's own day snapshots, not any older spreadsheet history.
