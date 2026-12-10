# Plan's shared pieces

[Source: Plan.tsx](Plan.tsx) holds what Plan's steps, the workspace, detailed thinking and Do share (GUI pages 02, 07 and 19). The Plan phase itself is three screens: [Overview](Overview.md), [A to G](PlanAtoG.md) and [detailed thinking](Thinking.md).

```mermaid
flowchart LR
    pr["PlanRow"] --> a["A to G rows"] & w["workspace children"] & t["thinking's step"]
    rn["rowName"] --> all["every screen's names"]
    k["ColorKey"] --> o["overview, A to G, tree"]
```

*Figure: One row, one key and one name rule, so every screen draws the same marks the same way.*

| Export | Contract |
| --- | --- |
| `rowName(row)` | A name without its repeated code, on screen only: "A1-Mind" in row A1 shows as "Mind". The tracker is never changed. |
| `categoryLabel`, `findRow`, `placeOf` | "A · Life"; any row by Item ID; a row's category, parent bucket and children. |
| `plannedParts`, `categoryPlanned`, `meaningWord` | "1 red · 3 yellow · 2 done"; a category's planned squares, children included; "Warning" and the other meanings. |
| `ColorKey` | "□ Today: not planned · warning · under control · done · bad if missed ● Status: how the area is", as a list. |
| `PlanRow({row, subs, onOpen})` | Circle · code and name · meaning · square, each mark a [ColorPicker](../life-map/ColorPicker.md) with the waiting dot (a plain mark where the phase makes it read-only), and "Not saved. Your tracker shows {color}." for a refused change. |
| `NotSavedLines({row})` | Those lines alone, for Do, Close and the workspace. |
