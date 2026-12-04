# Sprint 006 hosted check record (AC10)

S006-AC10 is the only Sprint 006 check against the real Google service. Pablo carries it out on the hosted app after the release, following SC-08 and SC-09 in 04's [hosted evidence protocol](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md#hosted-evidence-protocol-ac10); agent runs never count. 11 keeps the record in this folder. This page lists what the record must hold. No record exists yet.

```mermaid
flowchart TB
    c["1 Connect: Google asks<br/>only for drive.file"]
    p["2 Pick one file:<br/>name, type, modified time"]
    r["3 Paste an unapproved<br/>link: refused"]
    h["4 An hour or more later:<br/>read, no new consent"]
    d["5 Disconnect: reads stop,<br/>gone from Google account"]
    rc["6 Reconnect"]
    x["7 Remove access in the<br/>Google account: reconnect state"]
    c --> p --> r --> h --> d --> rc --> x
    classDef timed fill:#fef3c7,stroke:#b45309,color:#1f2937
    class h,d,x timed
```

*Figure: The AC10 steps in order, one screenshot each. Amber steps also record a time: the gap before the second read, and the minutes until Google shows each removal.*

## Identities

- The commit's full SHA, the Cloud Run revision name, and the Hosting version and release ID, from the script's output and release state.
- The previous revision and Hosting release, so the rollback targets are on record.
- The date, and the time of each step in UTC.

## Context

The device, operating system, browser and its version, and the account type, such as a personal Google account. Never the address.

## Evidence beyond the screenshots

- **D30's log line.** For the read an hour later, the service logs `drive token refreshed`, with no value (08's [D30](../08-low-level-design/21-sprint-006-scenarios-ac07-ac13.md)). Reading it is a Cloud Logging read, which needs its own approval. Record only that it appears and when.
- **Leak search.** Search the hosted build files and the browser's storage after the session for `GOCSPX-`, `ya29.` and `1//`. 04 marks these patterns *inferred and unchecked*. The Picker key is public by design.
- **Testing window.** If the publishing status stayed in Testing, the record must be finished within 7 days of the consent.

## Kept out of the record

Email addresses, file IDs, tokens, the client secret, file contents and the owner UID. Screenshots are cropped or masked before they are shared.

## What the record cannot show

- **AC13's restart.** It needs the connection to survive a server restart. With 0 to 1 instances, the revision has probably scaled to zero during the hour, so the second read likely ran on a fresh instance (**inferred**; 05 lists Cloud Run's idle time as unverified). Only the service's logs could confirm it, under the same approval as D30.
- **Live state outside Drive.** Rules, billing and data are not observed by AC10. The [read-only look](15-sprint-006-approvals-and-read-only-look.md#the-read-only-look-proposed-first) covers them before the release.
- **Acceptance.** The record is evidence for 10's review and Pablo's decision, not acceptance itself.
