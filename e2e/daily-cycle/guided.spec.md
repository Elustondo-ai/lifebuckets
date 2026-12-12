# The guided day: Awareness, Feel, Plan's steps, views and Return

[Source: guided.spec.ts](guided.spec.ts) runs GUI v2.1's guided day against the simulated tracker: the UI model's DC-23 and DC-24, and GUI page 16's GS-20 to GS-25 and GS-29. They cover S010-AC21 to AC26, AC30 and AC32's steps and views.

```mermaid
flowchart LR
    nd["New day"] -->|"Open today"| aw["Awareness"] -->|"Continue to Feel"| fe["Feel: four sliders"]
    fe -->|"Start planning"| ov["Overview"] --> pl["A to G"] --> th["Detailed thinking"]
    th -->|"a name"| ws["Workspace, a view"] -->|"Return"| th
```

*Figure: The steps and views these tests walk; only the dark buttons send a phase event.*

## Setup

GUI page 14's fixtures: F-NEW and F-FOUR from F-BASE, and F-V21 and F-V21P, v2.1's example A-Life with names stored as DEV stores them ("A1-Mind"). The page signs in trusted at noon UTC, at 375 × 812. `events(page)` records each cycle event, `batches(page)` each batch's changes, and a second browser context stands for another device.

| Test | Shows | Criteria |
| --- | --- | --- |
| DC-23 | Open today shows Awareness, with the red count by category and a read-only drill-down saying "No reason recorded"; Continue to Feel and a reload write nothing and keep `step=check-in`; another device opens Awareness | S010-AC21, AC26 |
| DC-24, GS-21 | From Do, A2 Body's page and then A21 Fasting's open as views with Return and no phase button; Return goes back one view at a time, then to Do at the same scroll. A link to A to G while the day is at Do opens as a view whose Return goes to Do. Nothing is written | S010-AC25, AC26 |
| GS-20 | Feel's four sliders start unset, set at 5, move with the arrow keys and clear; Start planning sends energy 7 and the rest null | S010-AC22 |
| GS-22 | Detailed thinking lists the seven selected buckets in tracker order, a parent before its children and an unselected parent named; step 3 explains why Fasting takes Body's place; a reload keeps `item=A21`, and another device opens the overview | S010-AC24, AC26 |
| GS-23 | Writing a reflection changes no color; Done for today writes blue and leaves the red circle; the text is saved in LifeBuckets row 14; the workspace then says "Done today. Mind's condition is still red" | S010-AC24, AC30 |
| GS-24 | A · Life shows nine pairs and "7 planned" on the overview and in the tree, within 375 px | S010-AC23 |
| GS-25 | "A1-Mind" shows as A1 and Mind on A to G, in the tree and in the workspace header; the tracker keeps its name | S010-AC23, AC25 |
| GS-29 | Undo opening cancels the day; once a square is colored, Awareness no longer offers it; the events are open, cancel, open, next, back | S010-AC21 |
| DC-30 | A reflection saved from a thinking step shows on a second device; a change refused because the text changed elsewhere keeps the typed text with "Not saved: your tracker no longer takes this reflection.", Keep mine and Discard | S010-AC24, AC28 |
| R1 M2 | A step inside a view keeps the view and its Return: Awareness's drill-down opened from a thinking step returns to that step, and A to G's B tab opened from Do returns to Do at the same scroll | S010-AC26 |
| R1 L1 | The tree view shows the color key with all five meanings | S010-AC23 |

Run with `npm run test:e2e`.

Since SPRINT-012, Done for today is a radio in the "For today, Mind" group (GUI pages 20 and 21).
