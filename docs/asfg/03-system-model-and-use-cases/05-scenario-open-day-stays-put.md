# SC-03 The open day stays put

The owner reviews a particular business day, the open day, and expects it to stay open until it is closed on purpose. Midnight, a refresh, a lost connection, a few days away or a new time zone must not move it.
Illustrates [UC-02 Review the life map](02-use-cases.md) in the [system model](01-system-model.md). Status: built. Closing a day is not built ([SC-07](09-scenario-close-the-day-proposed.md)). **Still holds** under the proposed daily cycle, with the day now kept in the tracker and its phase staying put too. A day opens only when the user taps Open today, and closes only from Close ([03's daily-cycle review](17-daily-cycle-alignment-review.md)).

```mermaid
flowchart LR
    accTitle: Storyboard of an open day that does not follow the clock
    accDescr: The stored open day is Wednesday, Sep 9. Five events follow over several days. After each one the header still shows Wednesday, Sep 9 and the actions recorded for that date.
    s["Stored open day<br/>Wednesday, Sep 9"]
    e1["Midnight passes"]
    e2["Page refreshed<br/>next morning"]
    e3["Offline, then<br/>reconnected"]
    e4["Unopened for days,<br/>then reopened"]
    e5["Phone changes<br/>time zone"]
    r["Header still shows<br/>Wednesday, Sep 9<br/>with its actions"]
    s --> e1 & e2 & e3 & e4 & e5
    e1 & e2 & e3 & e4 & e5 --> r
    classDef same fill:#dcfce7,stroke:#15803d,color:#1f2937
    class s,r same
```

*Storyboard: the events the open day must survive, taken from the business-day scenarios. A concept drawing, not a capture of the app. The header itself appears in the [SC-01 screenshot](03-scenario-morning-review.md).*

## Setting

- **Actors:** the owner; Cloud Firestore, which holds the open day in the owner's profile.
- **Trigger:** any of the events in the storyboard.
- **Preconditions:** the stored open day is 2026-09-09, and the actions shown were recorded for that date.

## Main flow

1. On Wednesday evening the owner reviews the map. The header reads "Wednesday, Sep 9".
2. Midnight passes. Nothing on screen changes.
3. On Thursday morning the owner refreshes the page. The header still reads "Wednesday, Sep 9", and the squares still show the actions recorded for September 9.
4. The owner loses the connection, then gets it back. The date stays the same.
5. The owner does not open the app for several days. When they return, the date is unchanged and no days have been filled in for the gap.
6. The owner travels to another time zone. The date is unchanged, because the app treats it as a calendar date and displays it in UTC.

## Alternatives and failures

- **No open day is stored:** the map says "No open day has been set. Account setup is needed; no date has been created automatically." The action squares are disabled; conditions can still be recorded.
- **The stored date is malformed:** the map is not drawn, and the error "Stored business date is invalid." appears instead.

## Observable outcome

The header and the actions follow the stored open day and nothing else. The app never creates, moves forward or closes a day. Only a change to the stored record, made today with the initializer script or an administrator, changes the date.
The Sprint 001 test report (`docs/09-build-and-test/sprint-001-test-report.md`) (S1-04, S1-06) records these checks as passing in September 2026. They were not re-run here.

## Open questions

- How does a new owner choose their first open day (UC-07, OD-08)?
- How does the owner close a day and move to the next date, including after a gap (OD-03, OD-04)?
- Should the screen say when the open day is behind today's date? No document decides this.

Migrated from the first two scenarios in `docs/08-low-level-design/acceptance/business-day.feature` (LB-008, LB-009). Its stale-device scenario moved to [SC-07](09-scenario-close-the-day-proposed.md). Paths to old documents refer to commit `5737a9b`.
