# The v2 proposal: answers to GUI — React's eight questions

On 9 December 2026, GUI — React, a sub-specialist of 09, reviewed the [v2 proposal](gui-specs/v2/README.md) against the app, without changing any code. Its review is in [09's v2 review](../09-build-and-test-cycle/gui-react/v2-review.md). Pablo asked React to send its eight questions to 08, and this page answers them.

**Status.** ASFG-08, 9 December 2026, updated 10 December. On 10 December Pablo decided v2.1's seven product choices, as recorded on its [decisions](gui-specs/v2/06-decisions.md) page. That settles questions 3 and 5, and the open parts of 4 and 8. The other answers stay 08's proposals until the detailed specs carry them. No sprint covers v2.1 yet. For questions 6 and 7, 08 read DEV's Daily tab without changing it.

```mermaid
flowchart LR
    q["React's eight questions"] --> p["08 proposes:<br/>1, 2, 4 and 8"]
    q --> c["Checked in DEV's data:<br/>6 and 7"]
    q --> d["Pablo decided, 10 Dec:<br/>3 (action colors) and 5 (save at once)"]
    p & c & d --> s["Detailed GUI specs and UI model"]
```

*Figure: Who settles each answer. All eight now go into the detailed specs.*

| # | Question | 08's answer | Settled by |
| --- | --- | --- | --- |
| 1 | Screens outside the day's phase | A screen opened from the menu outside the stored phase is only a view. Its rows follow the stored phase's rules. During Feel they're read-only, as the [UI model](ui-model/01-phases-states-and-events.md) says. It shows no Next or Back. Instead it shows one Return button, which goes back to the screen it was opened from, at the same scroll position. Opened from a URL, with no screen behind it, Return goes to the stored phase's current step. Only the stored phase's own screens move the day. | 08 proposes |
| 2 | Steps after a reload | The URL keeps the step, so a reload comes back to it. The tracker doesn't store steps, so another device opens the stored phase's first step. A URL that names a step of a different phase opens that step as a view, as in answer 1. | 08 proposes |
| 3 | The planning row | **Decided:** A to G keeps the 8 December square, with no Concern or Act buttons. A tap goes white→yellow→green→blue, and red→yellow. Red comes only from the palette, which can write any color, white included. The square's meaning is written in words beside it, as on v2.1's [definitions](gui-specs/v2/07-definitions.md) page. The tree uses the same tap and palette. | Pablo, 10 December: choice 1 |
| 4 | "Not set" sliders | An unset slider is a button, "Energy · Not set", with no thumb. A tap or an arrow key sets it to the middle of the scale and shows the slider. A clear button (×) next to it makes it unset again. A screen reader says "Energy, not set, button" before it's set, then the value, such as "Energy, 6 of 10" (aria-valuetext). The clear button is named "Clear Energy". An unset slider saves nothing. | 08 proposes the control. Pablo chose four optional sliders on 10 December (choice 5); the UI model and 05 settle how they're stored |
| 5 | Saving at once | **(a)** A tap changes the mark at once and puts the change in a queue on the phone. A small dot shows the change hasn't reached the tracker yet, instead of today's busy ring. If the tracker refuses it, the mark goes back to the tracker's color, and the row says "Not saved", as it does today. **(b)** Close's first check passes only when the queue is empty and the last sync worked. Close day first sends the queue, then reads the tracker again, then checks. While changes wait, the button says "Saving 3 changes…". | Pablo, 10 December: choice 3, queue on trusted devices; phase events stay online. It reverses the rule in [GUI page 02](gui-specs/02-shared-layout-and-states.md). 05 and the UI model set the interval and conflict rules |
| 6 | Eight pairs for nine A rows | Checked: DEV's levels are right. A has nine bucket rows, A0 to A8, each with a bucket and no sub-bucket. It also has seven sub-bucket rows (A21 to A23, A31 to A34). From those rows the code builds nine pairs, and white pairs have a border. Reproduce it on DEV at 375 px wide. If it still shows eight, it's an app bug; if it shows nine, PME's screen showed older data. | Checked in DEV's data |
| 7 | "A1 A1-Mind" | Checked: DEV's cells repeat the code: "A-Life", "A1-Mind", "A21-Fasting". The app should strip it, on screen only. When a name starts with its row's own Item ID and a hyphen, show the rest. Don't change the data: sub-bucket rows find their parent by that bucket text, and History copies it. | 08 proposes. v2 already asks for names without repeated codes |
| 8 | Space at the bottom | One bar, not two. The microphone goes into the sticky action bar, about 64 px tall plus the safe area. A tap opens the assistant over the screen, and the bar comes back when it closes. A screen with no phase buttons shows only the microphone. | Pablo, 10 December: choice 7, the bottom bar with the round microphone |

**For 05 and the UI model, about sync.** React found that each tap sends two requests, a write and then a full read of the tracker, and the server allows 30 requests a minute per user. That's about 15 taps a minute, so planning 20 buckets hits the limit. 11 confirmed from DEV's server logs that PME hit LifeBuckets' own limit, not Google's. On 9 December, 15 color writes, each with its read, took 62 seconds, so the 31st and 32nd requests got "Too many requests". Google refused nothing all day. 05 proposes the batch route, its timing and its retries on its [page 21](../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md). Queuing color marks reverses DCY-OFFLINE and DCY-REQUEST-ONLY; Pablo chose it on 10 December.

**Next.** 08's GUI Specs and UI Model are folding these answers into the detailed specs, started 10 December. React builds from those pages, not from this one.
