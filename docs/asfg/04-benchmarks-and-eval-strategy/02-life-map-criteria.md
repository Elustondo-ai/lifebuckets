# Life map criteria

The owner opens the life map to see every life area at once, look inside a few of them, and know which day they are reviewing.
These criteria say what the screen must do for that, how a check would see success, and what failure would look like.

![The expanded life map on a 320-pixel viewport. The header shows "LifeBuckets", the avatar "P" and the open day "Wednesday, Sep 9". Categories A Life to G Fun appear as gray cards, each with a small matrix of colored circles above colored squares. Life and Work are expanded; each lucket row shows a circle, a square, its code and its name, and C8 shows a wrapped description. Footer notes say the data came from the server, the session is not remembered, color changes are local and the data is sample data.](../../09-build-and-test/sprint-003-evidence/expanded-320.png)

*The life map with two categories expanded: the Sprint 003 capture from September 2026, as held at this path at commit `5737a9b`, with synthetic data on the local emulators. The colors have no assigned meaning. The browser tests rewrite this file on every run; a new capture would also show the "Assistant ↗" link that the current code places above the header.*

```mermaid
flowchart LR
    o1["See the whole map"] --> c1["Taxonomy, header"]
    o2["Expand without losing context"] --> c2["Expansion, narrow screens"]
    o3["Tell condition from action"] --> c3["Row reading, matrix"]
    o4["Know the day under review"] --> c4["Open day"]
```

*Figure: Each intended outcome in the old intent (`docs/02-intent/intent.md` at commit `5737a9b`) maps to the criteria below.*

| Area | Success a check can observe | Failure looks like | Sources |
| --- | --- | --- | --- |
| Taxonomy | 7 categories and 49 level-one luckets with the codes, names and order in `taxonomy.json` | A lucket missing, renamed or out of order | LB-001, S1-01 |
| Expansion | Several categories stay open together; closing one leaves the others. Keyboard toggles work with `aria-expanded` and visible focus | Opening Life closes Work; focus cannot be seen | LB-002, S1-01, S1-03 |
| Narrow screens | At 320 px and 1440 px: no sideways scrolling or growing indentation; long text wraps; codes and indicators stay visible | Clipped names or a horizontal scrollbar | LB-003, S1-02 |
| Row reading | Each row shows the condition circle, the action square, the code, the name, then any details | Shapes swapped or the code hidden | LB-004 (stale), Sprint 003 |
| Condition and action | Two independent values with distinct shapes, thin black outlines and separate accessible labels | Changing one changes the other; a color is given a meaning | LB-005, LB-006 |
| Header | Only "LifeBuckets", the avatar and the open date; no legend, totals or close-day control | A summary or a close-day button appears | LB-007 |
| Category matrix | N luckets give N circle-over-square pairs (N ≤ 10) in list order, with a shared left edge and no count or chevron. More than 10 shows an overflow notice while expansion keeps every row. Screen-reader text names each lucket and its two values. A local edit updates the row and the matrix, and offline reload keeps the same values | An average color, sorting by color, or white shown for an unrecorded, unknown or unavailable value | LB-013, Sprint 003 |
| Open day | The stored date stays through midnight, refresh, reconnection, skipped days and clock or time-zone changes. A missing day is shown as missing | The date moves to today, or a day is created | LB-008, S1-04 |

## Differences from the sources

- **Row order.** LB-004 (`docs/08-low-level-design/requirements.md` at `5737a9b`, now in [08's requirements](../08-low-level-design/01-requirements.md)) and S1-02 give the older orders "ID, circle, square, name" and "ID, square, circle, name". Sprint 003 changed it, at the owner's request, to circle, square, code, name. *Code shows* that order in [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx). The criterion follows the code; 08 Detailed Design owns the requirement.
- **Color meanings.** OD-01 is open, so no criterion may assign a meaning to a color. Five colors exist: blue, green, white, yellow and red. White is a chosen value, distinct from unrecorded.
- **Assistant link.** The link sits above the compact header, so it does not break LB-007 as written. Whether the header rule should mention it is a question for 08.
