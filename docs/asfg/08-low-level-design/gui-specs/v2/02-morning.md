# Morning: before opening, and the Opening group

The morning screens are for someone who has just woken up. Before opening stays nearly empty. The Opening group then asks two different questions on two screens. Awareness asks "what should I know about today?". Feel asks "how am I arriving today?".

**Status.** v2.1 proposal for Pablo's review, 9 December 2026. Not built. Awareness still needs PME's review with realistic data.

<a href="images/02-awareness-variants.png"><img src="images/02-awareness-variants.png" width="640" alt="MOCKUP. A, the calm summary, marked recommended: Time-critical today, nothing; In poor condition now, 6 areas red by category; Show the 6 areas. An arrow to B, the drill-down listing A-Life's two reds with No reason recorded and Add a note, and B-Things and C-Work collapsed. C, a card inside Feel, faded and marked set aside."></a>

*Figure: MOCKUP. Awareness: the calm summary A is the main candidate, B is its drill-down, and C is set aside.*

| Mockup | Screen | Confirmed by Pablo (PME) | Proposed | Open · Deferred |
| --- | --- | --- | --- | --- |
| <img src="images/01-before-opening.png" width="110" alt="MOCKUP. Wednesday, Dec 9, New day not open yet, a Before 10 a.m. card with 8:30 Dentist, and the action bar with Open today and the round microphone."> | **01 Before opening** | Date, "New day · not open yet", Open today, whitespace; no backlog or urgency (slide 4) | Commitments before 10 a.m., hidden when none; a thought through the round microphone | **Open:** where commitments come from. **Deferred:** what the assistant does with a thought |
| <img src="images/02a-awareness-summary.png" width="110" alt="MOCKUP. Awareness, the calm summary."> | **02 Awareness**, with **02B** | Awareness is not Feel; no alarming list of reds (slide 5) | A first, B on request; three ideas kept apart | **Open:** PME's review with real data. **Deferred:** reasons or ranking by an agent |
| <img src="images/03-feel.png" width="110" alt="MOCKUP. How am I arriving today? Energy 4 of 10 and Mood 6 of 10 set with clear buttons, Stress and Motivation not set, and a text field with its own small microphone."> | **03 Feel** | The person first; free text and microphone (slide 6) | Four optional sliders, each "Not set" until touched; words or voice alone are enough | **Open:** the dimensions and how they are stored ([decisions](06-decisions.md)) |

## Awareness keeps three ideas apart

- **Time-critical today** needs deadline data, such as commitments. Without it the card says plainly that there is nothing time-critical.
- **In poor condition now** counts red Status circles by category. Red is a poor condition, not a deadline.
- **A concern for a long time** needs to know how long each area has been red, which only the History tab could tell. The card says so and shows nothing until that exists.

Nothing on these screens invents urgency, reasons or a ranking. B lists each red area under its category, with "No reason recorded · Add a note" when the tracker has none. **C is set aside** because it mixes concerns into the personal check-in.

## Feel

- An unset slider is a button, "Energy · Not set". A tap sets it to the middle and shows it; the × makes it unset again. An unset slider saves nothing (page 32, answer 4).
- The field's small square microphone types into that field. The words are saved with the check-in, as typing would be. The assistant's round microphone is a different thing ([page 05](05-do-close-shared.md)).
- The check-in is always offered, and every question can be skipped, as in Sprint 009. Start planning sends the check-in with the phase event `next`.
