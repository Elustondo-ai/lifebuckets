# Sprint 006 rescope: the tracker sheet as the life map's source

**Question.** How can the existing chat service read and write each user's own tracker sheet through its runtime identity, without acting for the wrong person?

**Status.** ASFG-05's answer to 00 Governance, 1 December 2026 (UTC), revised the same day for Pablo's decisions as relayed by the Team 001 lead: colors, the open day, then self-serve linking, offline reading, the release branch and Close day. Code read at `c64efe1`; nothing was built or run, and no sheet or cloud resource was inspected. Google pages were read that day.
**Since built:** Sprint 006 implemented this design (`14558e7`), and release 1 runs it (`c272413`, merged into `main` at `4c5bcc3`), as 11's [release record](../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) reports.

```mermaid
flowchart LR
    b["Browser:<br/>Firebase ID token"] --> v["FirebaseVerifier:<br/>uid, verified email"]
    v -->|"no token: 401,<br/>no Google call"| x(["Refuse"])
    v -->|"link, once"| c["Owner check:<br/>Drive owner = email,<br/>header, not linked"]
    c -->|"fails: store nothing"| x
    c -->|"passes"| s[("Link store:<br/>own Firestore database")]
    v -->|"every other request"| s
    s -->|"this uid's sheet only"| t["User's tracker:<br/>Daily, LifeBuckets tab"]
    classDef stop fill:#fef3c7,stroke:#b45309,color:#1f2937
    class x stop
```

*Figure: The browser names a sheet once, to link it. After that, the server finds the sheet from the verified uid alone.*

## Verdict: confirmed, with three conditions

Self-serve linking replaces the fixed sheet and the owner-only tracker; the Assistant stays owner-only. Colors, the open day, one-cell writes with 409 and no user OAuth carry over; Close day adds one guarded column clear.
1. **Prove two things first, on the hosted service.** The identity must get a token with the Sheets scope and `drive.metadata.readonly`: Sheets refuses `cloud-platform` ([scopes](https://developers.google.com/workspace/sheets/api/scopes)), `files.get` takes only Drive scopes ([files.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/get)), and Cloud Run's pages are silent on scoped tokens. And Drive must show the owner's email for a sheet another account shares, which Google says may be hidden ([User](https://developers.google.com/workspace/drive/api/reference/rest/v3/User)). Fallback token: the identity mints its own through the IAM Credentials API (unverified).
2. **The link store is its own Firestore database, never the default one.** Server libraries bypass Security Rules ([Firebase](https://firebase.google.com/docs/firestore/security/get-started)), so a grant on the default database would let the chat identity read and write every user's life map. **New permission:** `roles/datastore.user` with a condition on that database alone ([per-database access](https://docs.cloud.google.com/firestore/docs/manage-databases)). Only one database per project is free ([quotas](https://firebase.google.com/docs/firestore/quotas)), so this one is billed, at a small cost. **Approved by Pablo** on 1 December 2026, as relayed by the lead.
3. **Production refuses the simulated tracker, Drive and link store; other runs refuse real Google.**

## The link and the ownership check

The store keeps one record per uid and one per sheet ID, written together, so a sheet links to one account; its rules deny all browser access, and `google-cloud-firestore` is already locked. Not chosen: Firebase custom claims, which need admin rights over every account, and Secret Manager, which is not built for per-user records.
- The token must carry `email_verified` true and sign-in provider `google.com` ([claims](https://firebase.google.com/docs/rules/rules-and-auth)). The pasted link is parsed by a strict pattern and never fetched.
- `files.get` must show a Sheets file with exactly one owner, whose email equals the token's. `owners` is empty in shared drives ([files](https://developers.google.com/workspace/drive/api/reference/rest/v3/files)), so those are refused. Only then is the header read and the size cap checked.
- If the owner's email is hidden, the fallback is `permissions.list` with role owner, which Google returns only when the identity may share the file; otherwise refuse. **Not** `sharingUser`: it names whoever shared, and editors can share by default, so an editor could link someone else's tracker.
- Every request re-checks the owner, one metadata read, so unsharing, a transfer or an email change ends access and deletes the link.

## The confused-deputy risk, with many users

The identity now reaches every linked tracker, plus anything else shared with it. Containment:
- **The verified uid picks the sheet.** After linking, the browser never sends a sheet ID, tab, range or link. Writes are one cell, `RAW`, in the two color columns or the open-day cell, plus the guarded Day-column clear below; Current Focus is read-only.
- **One structural change, chosen by Pablo.** If a linked tracker lacks the LifeBuckets tab, the server adds it and writes "Open day" in A1, only after the owner and header checks and only when no tab of that name exists. The server never renames, deletes or adds any other tab.
- **The link request cannot probe.** Nothing is read before the owner check passes, and every refusal looks the same, so no one learns which files LifeBuckets can open or who owns them.
- **Abuse limits.** All users share the identity's Sheets quota, 60 reads and 60 writes a minute in total ([limits](https://developers.google.com/workspace/sheets/api/limits)), so a per-user rate limit and the size cap protect everyone.

What remains: one identity holds every linked tracker, so a lookup bug would cross users (tests need two linked accounts); and the Sheets API has no conditional write, so the 409 re-read leaves a short window.

## Reused and superseded

Reused: the Cloud Run service `lifebuckets-chat` and its runtime identity (`scripts/chatkit/deploy.py`); `FirebaseVerifier`, extended to return the email claims, and the owner rule for the Assistant (`server/auth.py`, `server/app.py`); the Hosting rewrite pair and local proxies (`firebase.json`, `vite.config.ts`, `e2e/serve.mjs`); the ID token and the map model with blue (`app/data/client.ts`, `app/data/model.ts`).
**Superseded:** pages 10 to 16 and [Google Drive access for the server](decisions/Google%20Drive%20access%20for%20the%20server/README.md), kept unchanged as the record of the sprint Pablo closed unfinished, and the browser-only candidate in 07's rescope draft.

## Consequences

- **Offline:** the shell skips `/api/` (`e2e/build-shell.mjs`), so the app itself caches the last tracker per uid on trusted devices, read-only, cleared at sign-out with the existing cleanup.
- **Close day, decided by Pablo:** the server clears column F of Daily, then blanks the open-day cell; old values are not saved. It is the widest write, so it is guarded: the user's own linked sheet only, the header re-checked so F is still Action Status - Day, rows 2 down to the size cap, values only, and only if the open-day cell still holds the day the browser saw (otherwise 409). This order is safe to retry: a failure after the clear leaves the day open with blank Day colors, while the reverse order could leave old colors under no open day.
- **08:** endpoint contracts, the link page and the size cap. **11:** the database, its grant and rules, the Sheets API (Drive is reported enabled), the rewrites, and `deploy.py` accepting `codex/sprint-006-tracker-sheet`.
- **Revisit** when the Assistant gains tools, or users approach the shared quota: request more quota, or give tracker access its own identity.
