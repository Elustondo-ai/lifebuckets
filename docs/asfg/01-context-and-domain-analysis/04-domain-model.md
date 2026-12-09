# The life map domain

The domain is a shallow hierarchy of life areas. Each area carries two independent signals: how the area actually is (its *condition*) and what is happening about it on the day under review (its *action*).
That day is the *open day*. Since Sprint 006 all of this lives in each user's own Google Sheets tracker, and LifeBuckets only reads and writes it. This page was corrected on 8 December 2026 against the code at `2cf4df1`.

```mermaid
erDiagram
    ACCOUNT ||--o| LINK : "links one sheet, server only"
    LINK ||--|| TRACKER : "names"
    TRACKER ||--|{ DAILY_ROW : "Daily tab"
    TRACKER ||--|| LIFEBUCKETS_TAB : "LifeBuckets tab"
    ACCOUNT {
        string uid "Firebase account"
        string email "verified Google email, must own the sheet"
    }
    DAILY_ROW {
        string itemId "Item ID such as A, A2 or A21"
        string level "category, bucket or sub-bucket"
        string name "display name"
        number status "condition: 2 to -2 or blank"
        number actionStatusDay "action on the open day"
        string currentFocus "read-only text"
    }
    LIFEBUCKETS_TAB {
        string openDay "B1: YYYY-MM-DD, or blank"
    }
```

*Figure: The entities as the server reads them ([`server/tracker.md`](../../../server/tracker.md)) and the browser models them ([`app/data/model.md`](../../../app/data/model.md)). The tracker belongs to the user; on the server side, LifeBuckets stores only the link.*

## Hierarchy

Rows appear in sheet order. A category such as "A" holds buckets such as "A2", and a bucket may hold sub-buckets such as "A21", which open and close on a tap.
The server refuses a Daily tab whose header is wrong, whose levels or parents break the hierarchy, or whose Item IDs repeat. It names the problem, shows no partial map and writes nothing.
Before Sprint 006 the map read 56 Firestore rows per owner, made from the [taxonomy](../../08-low-level-design/taxonomy.json) of seven categories and 49 luckets (see [taxonomy origins](14-taxonomy-origins.md)). That copy still exists, but the map no longer reads it.

## Condition, action and the open day

- **Condition** (Status): the actual state of an area. It does not depend on the day.
- **Action** (Action Status - Day): what was intended or done about the area on the open day. It belongs to that day.
- **Colors**: 2 is blue, 1 green, 0 white, −1 yellow and −2 red. A blank cell shows white, and picking white writes 0. Any other value shows as unknown and cannot be changed from the map. Pablo set this mapping on 1 December 2026 (03's [page 16](../03-system-model-and-use-cases/16-tracker-sheet-life-map.md)).
- **Open day, in the code**: kept in the LifeBuckets tab. If none is open, the app opens the device's local date on first load. The day stays open past midnight until Close day blanks the Day column and clears it, keeping no copy. The next load then opens a new day.

**Proposed for Sprint 009, not started.** A day would open only when the user taps Open today, and would move through Feel, Plan, Do and Close, with its phase stored in the LifeBuckets tab. An older day still open would block opening today until it is closed, and missed days would never be created. Close day would first save the day in a History tab, and a closed day would be final. Pablo decided these points (04's [criteria](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), S009-AC01, AC05, AC09 and AC19).

The words used here are defined in the [glossary](05-glossary.md).
