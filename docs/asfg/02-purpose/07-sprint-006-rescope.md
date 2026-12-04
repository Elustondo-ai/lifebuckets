# Sprint 006 rescope: the tracker sheet as the map's source

02 Purpose's check of the rescoped Sprint 006, asked by 00 Governance through the Team 001 lead on 1 December 2026 and updated that day as Pablo answered its questions. It supersedes the [Drive-read review](06-sprint-006-alignment-review.md), whose sprint Pablo closed as unfinished.
It answers two questions: may a Google Sheet tracker be the source of truth for the life map, and may explicit color edits in the app be written back to it?

```mermaid
flowchart LR
    a["(a) Each user's own tracker<br/>as their map's source"] --> d2["D2 widens: read and write<br/>sheets their owners linked"]
    b["(b) Explicit color edits,<br/>one cell each"] --> d2
    a --> ex["Sync exclusion still holds:<br/>no background sync"]
    a --> mu["Many users: each reaches<br/>only a sheet they own"]
    a --> off["Offline: last tracker, dated,<br/>read-only, trusted devices"]
    b --> d3["D3: edits, and Close day<br/>clearing the Day column"]
    b --> od["OD-01 decided: five colors,<br/>blank shows white"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class a,b,d2,ex,mu,off,d3,od ok
```

*Figure: Both proposals fit the purpose. Each box on the right is a Purpose position that changed, settled by Pablo's decisions of 1 December 2026; none is still open.*

## What was checked

- The lead's brief, quoting Pablo: "these data needs to come from this google spreadsheet". The tracker is "01-PME-LifeBuckets-Tracker", tab "Daily", with rows for categories, buckets and sub-buckets. Pablo's decisions, as relayed: share it as Editor with the Cloud Run runtime identity, read and write it from the server with no User OAuth, keep it small and check it on the hosted app.
- Planning's [rescope page](../07-planning/23-sprint-006-rescope.md) (`ef3895d084dc`): owner-only `/api/tracker`, 409 on a stale edit, the open day kept in a "LifeBuckets" tab of the tracker, no Firestore. It predates Pablo's second set of answers, below. No sprint is active (`.asfg/sprint.json` `891adfab0df9`), and Purpose has not seen the sheet.
- The app's colors today (`app/data/model.ts`): blue, green, white, yellow and red, with blank meaning not recorded.

## (a) A tracker as the map's source: allowed

The documented User keeps "a Google Sheets tracker" and keeps it consistent with their other tools by hand ([01](01-purpose.md)). One source ends that work, so (a) serves the purpose, on three conditions:
- **One truthful source.** The map shows the user's sheet or says it cannot, and Firestore is no longer used. Offline, a trusted device reopens the last loaded tracker read-only and shows when it was loaded.
- **Personal, for each user.** Each user reaches only a sheet they own and linked themselves, and unsharing it ends access. No user sees another's map, so this is not the collaboration D5 asks about. Tracker data never reaches the Assistant or its model provider: D1 is open and the Assistant stays owner-only, so A1 carries over.
- **Same names.** The map keeps each tracker's codes, names and order as the sheet has them, never renaming or reordering. Sub-buckets fold under their bucket, and Current Focus is shown read-only.

## (b) Explicit color edits written back: allowed

Every write comes from an explicit User action, and nothing writes on its own: a color choice writes one cell, and Close day blanks the Day column. Colors saved on a device before the change reach the sheet only if the User chooses them again, and values outside the scale cannot be edited.
If the cell changed since the read, the edit is refused (409) and the User sees the current value; nothing is overwritten silently.

## What this changes

- **D2.** It covered reading Drive resources the User approves, with Sheets left for Sprint 007. It now also covers reading and writing each user's own tracker, its "LifeBuckets" tab included; sharing it with the server and pasting its link is the approval. Other Drive writes, other sheets and Reminders stay undecided.
- **D3.** Recording explicit color changes, and opening and closing a day, become part of the purpose. Close day ends the day and blanks the Day column without saving the old values; history is deferred, so OD-05's history question stays open while the 409 rule answers its conflict question.
- **Sync exclusion.** The intent excludes "automatic source synchronization". A read when the map loads plus explicit edits, with one live source and no background job, is not that, and the exclusion still covers background or scheduled sync.
- **Who it serves.** The purpose assumed one real User. For the map, that User is now any signed-in person who links their own tracker; the Assistant stays the owner's.

## Pablo's decisions, 1 December 2026, as relayed by the lead

- **Colors (OD-01).** 2 blue, 1 green, 0 white, -1 yellow, -2 red; any other value is unknown and read-only. A blank cell also shows white: Pablo chose this knowingly, overriding Purpose's condition that blank look different from 0. Picking white writes 0, and a blank stays blank until a color is chosen. There is no separate "maintained" value, so question 5 stays the User's reading of the scale.
- **Which day.** The open day. With none open, the app opens the User's local date and stores it; it stays open until Close day, even days later, and Action Status - Day belongs to it. Midnight and refresh never change an open day (outcome 3), and no skipped days are generated (OD-04).
- **Second accounts: "Own tracker, self-serve".** Any signed-in Google user shares their own tracker with the server's service account and pastes its link, and the server checks that the user owns the sheet before storing the link.
- **Offline: option A.** On a trusted device the last tracker loaded is kept and reopens offline, read-only, showing when it was loaded. Edits, opening and closing a day need a connection; sign-out clears the copy, and nothing is kept without the trusted checkbox. This keeps outcome 4.
- **Close day clears the Day column.** Every Action Status - Day cell becomes blank, shown white, so each new day starts fresh. The old values are not saved, and History is deferred: an explicit choice, so nothing is lost by inference.

For 03 and 04, not blocking: blank and white look alike, so the map cannot show "not recorded". Close day erases the day's actions, so it should say so before it does. Linking should say that sharing gives LifeBuckets edit access to that sheet.
Pages 01 to 04 still assume one User and describe D2 as Drive read only and D3 as open; updating them is a separate step. No receipt was written and nothing was committed.

Verdict: `ALIGNED`
