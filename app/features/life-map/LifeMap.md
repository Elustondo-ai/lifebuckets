# Life map

[Source: LifeMap.tsx](LifeMap.tsx) draws the whole map, which only the daily cycle's [Plan](../daily-cycle/Plan.md) shows (S009-AC18): categories with their bucket strip, then buckets and their collapsible sub-buckets. It also holds the pieces other screens reuse: the link form, the avatar and the indicators. Specifications: 08's pages 24 and 27, and GUI pages 02, 07 and 13.

![The life map with Life expanded: each bucket row shows a circle, a square, its code, its name and its Current Focus.](../../../docs/asfg/09-build-and-test-cycle/images/sprint-003-boundaries-320.png)

*Figure: The earlier category matrix this map keeps, from Sprint 003's synthetic data (copy in 09's folder). Rows now use 44 px tap areas and a tap steps each mark to its next color.*

```mermaid
flowchart TB
    lm["LifeMap (Plan only)"] --> cat["Category button + bucket strip (10 buckets at most)"]
    cat --> b["BucketItem → RowLine"] --> sub["Sub-bucket RowLines, behind the bucket's own toggle"]
    b --> cp["ColorPicker × 2: tap = next color,<br/>long press = palette"]
    cp --> err["'Not saved. Your tracker shows …' under the row"]
```

*Figure: Components inside the map. A tap goes to `onStep` (client.stepColor), a palette choice to `onEdit` (client.setColor).*

## Exports

| Name | Contract |
| --- | --- |
| `LifeMap({view, readOnly, onStep, onEdit})` | The tree, collapsed at first. With `readOnly` (offline) every mark is `aria-disabled`. "Your tracker's Daily tab has no rows yet." when there are none. The header, account panel and notices now belong to [DailyCycle](../daily-cycle/DailyCycle.md). |
| `LinkTracker({shareWith?, message?, onLink, onCancel?})` | Two numbered steps: share as Editor with `shareWith`, which gives LifeBuckets edit access, then paste the link. The address appears only in step 1. A refusal appears beside the field. |
| `CopyAddress({address})` | A Copy button after the address, only when `navigator.clipboard` exists; "Copied" for 2 seconds, or "Select the address to copy it". |
| `Avatar({initial?, ...button props})` | The account button, always labelled "Account": the initial, or a plain circle. |
| `StatusIndicator({value, kind, available})` | A strip mark, labelled "Status: blue", "Status: unknown value" or "Action: no day open". |
| `loadedAt(iso)` | The medium date and short time used for load times. |

## Rows

Each row is a `.lucket-row` with `data-code` and `data-level`, holding the Status circle, the Action square, the code, the name and Current Focus. Below 400 px the grid is `44px 44px 36px minmax(0, 1fr)`, which leaves about 209 px for the name at 375 px; marks are 19 px inside their 44 × 44 px areas. From 400 px, marks are 23 px with a 44 px code column. Rows are at least 48 px, and sub-buckets are indented 20 px more. A bucket with sub-buckets turns its name into a full-height button with `aria-expanded`. A failed tap shows "Not saved. Your tracker shows {color}. Try again." under its row. `map.css` scopes these row rules to `.life-map`, so the cycle's own rows keep their layouts.

Collaborators: [ColorPicker.md](ColorPicker.md), [Plan.md](../daily-cycle/Plan.md), [model.md](../../data/model.md). Tests: [map.test.md](map.test.md) and the browser suites.
