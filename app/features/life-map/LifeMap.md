# Life map

[Source: LifeMap.tsx](LifeMap.tsx) draws the signed-in user's tracker: the open day, categories, buckets and their collapsible sub-buckets, and the account panel. Specification: 08's page 24.

![The life map with Life expanded: each bucket row shows a circle, a square, its code, its name and its Current Focus.](../../../docs/asfg/09-build-and-test-cycle/images/sprint-003-boundaries-320.png)

*Figure: The earlier category matrix this map keeps, from Sprint 003's synthetic data (copy in 09's folder). The rows now also carry Current Focus and sub-buckets; a screenshot of the tracker map is in the browser suite's test output.*

```mermaid
flowchart TB
    lm["LifeMap"] --> hdr["Header: open day"]
    lm --> panel["Account panel: Link a different tracker, Close day, Sign out"]
    lm --> cat["Category button + bucket matrix (10 buckets at most)"]
    cat --> b["BucketItem → RowLine"] --> sub["Sub-bucket RowLines, behind the bucket's own toggle"]
    b --> cp["ColorPicker × 2"]
```

*Figure: Components inside the map. Every edit goes through ColorPicker to client.setColor.*

## Exports

| Name | Contract |
| --- | --- |
| `LifeMap({view, offline?, notice?, shareWith?, onSignOut, onEdit, onCloseDay, onLink})` | `view` is a `MapView`. With `offline` (the saved copy's time) everything is read-only and the page says "Offline · loaded … · read-only". `notice` shows a server message, such as an unfinished Close day. |
| `LinkTracker({shareWith?, message?, onLink, onCancel?})` | The link form: share as Editor with `shareWith`, which gives LifeBuckets edit access, then paste the link. A refusal appears beside the field. |
| `StatusIndicator({value, kind, available})` | A circle (`Status`) or square (`Action`) for the matrix, labelled "Status: blue", "Status: unknown value" or "Action: no day open". |
| `loadedAt(iso)` | The medium date and short time used for load times. |

## Rows

Each row is a `.lucket-row` with `data-code` and `data-level`, holding in order the Status circle, the Action square, the code, the name and Current Focus (read-only text). A bucket with sub-buckets turns its name into a button with `aria-expanded`; sub-buckets start collapsed and are indented. With no open day the squares are disabled, and the map says "No day is open. A new day opens on your next visit." Close day first asks "Close Tuesday, Dec 1? This erases today's action colors, the Day column in your tracker, and they are not saved. A new day opens on your next visit."

Collaborators: [ColorPicker.md](ColorPicker.md), [home.md](../../routes/home.md), [model.md](../../data/model.md). Tests: [map.test.md](map.test.md) and the browser suites.
