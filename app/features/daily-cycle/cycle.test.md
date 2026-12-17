# Daily cycle tests

[Source: cycle.test.ts](cycle.test.ts) renders the screens with fixture rows, in Vitest's Node environment, at a chosen address. GUI page 14's F-FOUR uses DEV-style names ("A1-Mind").

```mermaid
flowchart LR
    f["F-FOUR rows,<br/>a phase, an address"] --> r["renderToStaticMarkup(DailyCycle)"] --> e["expect: screen, rows,<br/>labels, texts"]
```

*Figure: The markup a screen draws is checked against the GUI specs' texts and names.*

| Case | What it shows | Spec |
| --- | --- | --- |
| What each screen lists | New day none; Awareness's drill-down A1 and B2; the overview two categories; A to G A1 and A2; the tree all five; Do, Close and Closed as before. A step of another phase opens as a view. The tree's marks are plain marks in Feel, Do and Close, buttons in Plan. | GS-14 |
| Address | Steps and views round-trip through the query string. | AC26 |
| Frame | ☰ (with its voice hook `frame.menu`), the chip, the steps bar and line, dark New day and older-day buttons, Planned ahead; a view's header and Return. | Pages 01, 02, 22 |
| Offline | The trusted banner and live marks; an untrusted device's disabled marks; disabled dark buttons. | AC11, AC27 |
| Chip and dots | "3 waiting", "Offline · 3", "Paused · 1", "1 not saved"; `data-waiting` and ", not yet saved". | GS-01, page 24 |
| Awareness, Feel | Counts, drill-down, Undo opening only before marks or reflections; four Not set sliders and a set one. | GS-11, GS-20, GS-29 |
| Plan's steps | Overview line; A to G's heading, meanings, children link, names without codes; thinking's order, crumb, a step kept after Done for today, and Start Do. | GS-08 to GS-10, GS-22, GS-25 |
| Workspace, Do, Close, Closed | The crumb, Current Focus, reflection; Do's links and Done; Close's waiting and refused checks; Closed's dark button. | GS-12, GS-19, GS-21 |
| Menu | Groups, current item, no tree with no day open, the full assistant page. | Page 22 |
| 10's R1 | M1 `closeDecision` in every case; M2 a step inside a view keeps the chain; M3 the ask's `item`; L1 the tree's key; L3 both chip counts. | R1 |

| Close recovery | Each refusal's words; a `copy_failed` with `kept` names the copy kept as "(not verified) …", or says how it is marked when no name came. | GUI 29 |
| Sprint 012 | A to G's "Not today", the overview's key and dash and count; Do leaving Not today out; Close's five tiles and choices; local mode's notice, chip and offline phase buttons; Drive needs approval. | GUI 02, 08, 09, 18, 19, 27, 32 |

Run with `npm run test:unit`. Interaction, the queue's timing and the network are T9's browser journeys.
