# Offline, ownership and editing criteria

The life map holds personal data on the owner's own devices. These criteria cover what must survive on a device, what must never leak to another person, and how local color edits must behave while nothing is sent to the server.
The screen itself is pictured in [life map criteria](02-life-map-criteria.md).

```mermaid
flowchart TB
    out["Signed out<br/>no personal data shown"]
    on["Loaded online<br/>only the owner's rows"]
    off["Reopened offline<br/>same rows, same open day"]
    edit["Local edits pending<br/>not sent, never claimed as saved"]
    out -->|"sign in on a trusted device"| on
    on -->|"close the browser, reopen offline"| off
    off -->|"reconnect"| on
    on -->|"choose a color"| edit
    edit -->|"restart offline: edits kept"| off
    on -->|"sign out: confirm, clear the device"| out
    edit -->|"sign out: warned, edits discarded"| out
```

*Figure: The device lifecycle the criteria protect. Every arrow is a moment where data must be kept, cleared or kept apart.*

| Area | Success a check can observe | Failure looks like | Sources |
| --- | --- | --- | --- |
| Offline restart | After a trusted online load, a closed and reopened browser offline shows the same hierarchy and open day, expansion still works, and the screen says the data was loaded earlier | A blank screen, or old data presented as fresh | LB-010, S1-05 |
| Missing cache | If data was never loaded, was evicted, or persistence is unsupported, the screen says so. A first-ever visit needs a connection | Sample or invented rows shown as the owner's data | LB-010, S1-06 |
| Session-only mode | Without "Remember data on this trusted device", nothing survives a reload, and the footer says so | Data or edits reappear after reload | S1-06, Sprint 002 |
| Ownership | The owner reads their own profile and rows. Other owners, unauthenticated callers and unfiltered queries are refused. Every browser write to business data fails, even the owner's | Another owner's row can be read; any write is accepted | LB-012, S1-07 |
| Sign-out | Signing out clears personal data from every tab and from the device. Another account, even offline, never sees the previous owner's data. Blocked cleanup stops account switching until it succeeds | The previous owner's rows appear after switching | LB-012, S1-08 |
| Action dates | An action recorded for an earlier day is not shown as the open day's action | A stale action is relabeled with the open day | LB-009 (reading) |
| Choosing a color | A choice changes only that field of that lucket. Keyboard and touch both work; Escape cancels and focus returns. Action colors use the open day, never the clock, and are disabled when no open day exists | The other shape changes; the action lands on today's date | Sprint 002 |
| Keeping edits | Trusted-device edits survive reload and offline restart, and server updates do not erase them. A storage failure keeps the previous choice and says so. Corrupt local data disables editing without hiding server rows | Edits lost silently; a failure reported as success | Sprint 002 |
| Honest status | Editing sends no write to Firestore. The footer says changes are local and are not synchronized | Any message suggesting a server save | Sprint 002, LB-011 |

## Limits of these criteria

- Cached data is a convenience on a trusted device, not encrypted storage. No criterion promises secure deletion (Sprint 001 delivered scope, `docs/09-build-and-test/sprint-001-delivered-scope.md` at `5737a9b`; see [09's Sprint 001 page](../09-build-and-test-cycle/05-sprint-001-read-only-map.md)).
- Edits have no path to the server. Pending versus acknowledged changes (LB-011) and stale-device conflicts (LB-009 writes) are [deferred evaluations](07-deferred-evaluations.md).
- *Documents report* 18 unsent changes on one production device in the Sprint 004 review (`docs/10-qa-review/sprint-004-review.md` at `5737a9b`; see [10's review record](../10-document-review-and-release/05-sprint-004-review-record.md)). Losing browser storage would lose them; no criterion covers recovery.
