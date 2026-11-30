# The life map domain

The domain is a shallow hierarchy of life areas. Each area carries two independent signals: how the area actually is (its *condition*) and what is happening about it on the day under review (its *action*).
That day, the *open day*, is chosen deliberately and never follows the clock.

```mermaid
erDiagram
    OWNER ||--o| USER_PROFILE : "has profile users/uid"
    OWNER ||--o{ ROW : "owns, matched by ownerId"
    ROW ||--o{ LOCAL_COLOR_EDIT : "overlaid in one browser"
    USER_PROFILE {
        string openDay "YYYY-MM-DD; never set from the clock"
        int schemaVersion "1"
    }
    ROW {
        string itemId "code such as A or A1"
        string kind "category or lucket"
        string category "path such as A — Life"
        string bucket "lucket path such as A1 Mind"
        string subBucket "optional deeper level"
        string name "display name"
        number sortOrder "display order"
        string status "condition color or null"
        string actionDay "business date of the action"
        string actionStatusDay "action color for actionDay"
    }
    LOCAL_COLOR_EDIT {
        string field "status or actionStatusDay"
        string value "blue green white yellow red"
        string actionDay "open day for action edits"
        int revision "ordering of local edits"
    }
```

*Figure: Entities as stored in Firestore and `localStorage` and read by [`app/data/model.ts`](../../../app/data/model.ts) and [`local-colors.ts`](../../../app/data/local-colors.ts). Some fields are omitted, such as `subSubBucket`, `description` and the edit identifiers.*

## Hierarchy

The [taxonomy](../../08-low-level-design/taxonomy.json) defines seven categories and 49 luckets: A Life (9), B Things (9), C Work (8), D Friends (4), E Muse (8), F Beyond (9) and G Fun (2).
Every category and every lucket is one Firestore document, which gives 56 rows per owner. The fields allow two deeper levels, but no data uses them yet.
The client refuses to draw a map that breaks the hierarchy. A missing intermediate level, a category with a child path, a lucket without a category, or a duplicated code each produce an error screen, never a partial map.

## Condition, action and the open day

- **Condition** (`status`): the actual state of an area. It does not depend on the day.
- **Action** (`actionStatusDay`): what was intended or done about the area on `actionDay`. The map shows it only when `actionDay` equals the profile's `openDay`; otherwise it reads "not recorded for this day".
- **Colors**: there are five, blue, green, white, yellow and red, and none has an agreed meaning yet (open decision OD-01). A null value means "not recorded". Any other stored value is shown as "unknown".
- **Open day**: if it is missing, the app says that account setup is needed, creates no date, and disables action editing. Dates are handled as calendar strings, so a time-zone change cannot shift the day.

A color edit is stored next to the server row, not in it. The browser shows the edit on top of the row until the user signs out.
The words used here are defined in the [glossary](05-glossary.md).
