# Requirements LB-001 to LB-013

LifeBuckets' first screen is specified by thirteen requirements written in September 2026. Their IDs are stable anchors that scenarios, tests and sprint plans cite.
This page carries them forward from the original list, `docs/08-low-level-design/requirements.md`, and compares each one with the code, both at commit `5737a9b`.
They remain proposals. The original said "proposed for review", and no approval carries over to this text.

```mermaid
flowchart LR
    scr["Screen<br/>LB-001 LB-002<br/>LB-003 LB-005<br/>LB-006 LB-007<br/>LB-013"] --> ok(["Code matches the text"])
    day["Day, offline, ownership<br/>LB-008 LB-010<br/>LB-012"] --> ok
    row["Row order<br/>LB-004"] --> stale(["Text is out of date"])
    wr["Server writes<br/>LB-009 LB-011"] --> wait(["Waits for server writes"])
    classDef green fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef amber fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef grey fill:#e5e7eb,stroke:#4b5563,color:#1f2937
    class ok green
    class stale amber
    class wait grey
```

*Figure: Each requirement against the code, read on 30 November 2026. "Matches" means the code was read and agrees; no test was run for this page.*

| ID | Requirement | What the code does now |
| --- | --- | --- |
| LB-001 | Keep category and lucket codes, names and order from the [taxonomy](04-taxonomy.md). | Seed and owner set-up copy the taxonomy in order; the map sorts rows by `sortOrder`. |
| LB-002 | Expand several categories in place, keeping the others visible. | Each category toggles on its own; expansion is held in memory only. |
| LB-003 | Full-width rows, no progressive indentation, no clipping at 320 px. | Grid rows; the Sprint 003 screenshots at 320 px show no clipping. |
| LB-004 | **Original:** ID, condition circle, action square, name, optional details. **Proposed:** condition circle, action square, code, name, optional details. | Circle, square, code, name, as the Sprint 003 contract decided. |
| LB-005 | Both font-sized shapes have thin black outlines. | 1 px near-black borders; 23 px shapes beside 22 px text. |
| LB-006 | Condition and action stay independent, with distinct shapes and accessible labels. | Separate fields and labels; colors are announced as "meaning pending" (OD-01). |
| LB-007 | The header holds only LifeBuckets, avatar P and the open date. | Matches. The Assistant link sits above the map, outside the header element. |
| LB-008 | The open day persists; midnight, refresh, reconnect or clock changes never advance it. | The client only reads `openDay`; the rules deny every browser write. |
| LB-009 | Daily actions keep their explicit business date, including stale-device updates. | An action shows only when its day equals the open day; local edits store that day. Nothing is written to the server. |
| LB-010 | Previously loaded data reopens offline; a missing cache is reported. | Trusted devices keep a persistent cache; missing data gives a named error. |
| LB-011 | Pending local changes are distinct from server acknowledgement and rejection. | Only a pending count exists, because nothing is sent to the server. |
| LB-012 | Owner access is enforced on reads and writes, including offline sign-out. | Rules allow owner reads only; sign-out clears the device cache and local edits. |
| LB-013 | The category row shows one circle-over-square column per lucket (at most 10) and no aggregate. | Implemented; more than 10 luckets shows an overflow notice instead. |

## Proposed changes to the text

- **LB-004:** adopt the proposed order above. The Sprint 003 contract said LB-004 would follow its new convention after plan review; the list was never updated.
- **LB-011:** keep it, but mark the acknowledgement and rejection half as waiting for a server write path (see [local color editing](07-local-color-editing.md)).
- **LB-013:** in the original file a blank line splits it into a separate table. This copy joins it to the others.
- **LB-007:** decide whether the Assistant link counts as part of the header. The text predates the Assistant.

The original's supporting constraints moved to the pages that use them: display rules to [screen and rows](02-screen-and-rows.md), date and hierarchy rules to the [data contract](05-data-contract.md).
