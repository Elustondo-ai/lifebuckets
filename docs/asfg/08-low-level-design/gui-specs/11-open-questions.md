# Questions and Pablo's answers for the daily-cycle screens

These are the screen decisions the GUI specs could not make alone. Each page links here; Pablo answered every one on 8 December, one at a time. Questions about data and rules stay in [page 29](../29-daily-cycle-phases-and-rules.md) and the [UI model](../ui-model/README.md), and are only referenced.

**Status.** GUI Specs, ASFG-08, 8 December 2026. Not reviewed. Pablo answered GQ-01 to GQ-17 the same day, set the color progression and added the Assistant bar.

```mermaid
flowchart LR
    nd["New day 03<br/>Closed 10"] --- q1["GQ-09 GQ-10 GQ-11"]
    fe["Feel 05<br/>Check-in 06"] --- q2["GQ-08"]
    co["Every map screen 02"] --- q6["GQ-12 GQ-13 GQ-14"]
    d["Do 08"] --- q4["GQ-05"]
    c["Close 09"] --- q5["GQ-06 GQ-07 GQ-15"]
    ab["Assistant bar 12"] --- q7["GQ-16 GQ-17"]
```

*Figure: Which screen each question affects.*

## Questions

| ID | Screen | Question | Pablo's answer |
| --- | --- | --- | --- |
| GQ-01 | [Check-in](06-check-in.md) | Are these the right questions: energy 1 to 5, six moods (Calm, Happy, Tired, Anxious, Sad, Irritated) and an optional note? | **Decided 8 Dec:** yes, as proposed, all skippable |
| GQ-02 | [Feel](05-feel.md) | Is "urgent" a red Status circle, and how many rows show? | **Decided 8 Dec:** list every red, never trimmed. The user then judges each one: attend, postpone, or keep or lower its red. **Confirmed 9 Dec:** the list stays on Feel, before Plan |
| GQ-03 | [Plan](07-plan.md) | The 44 px tap areas widen the circle and square columns. Only in Plan, or on the whole map? | **Decided 8 Dec:** the whole map. Page 02's row layout must follow |
| GQ-04 | [Plan](07-plan.md) | Until the range rule exists, may the counter show only the colors, with no "a good day is" text? | **Decided 8 Dec:** count and colors only; advice only when the Assistant gives some |
| GQ-05 | [Do](08-do.md) | Besides tap-to-step, keep a one-tap Done button that writes blue? | **Decided 8 Dec:** keep it; one tap writes blue from any color |
| GQ-06 | [Close](09-close.md) | What does "Not today" write? A: white, so it leaves "planned". B: keep its color and list it in LifeBuckets row 8, a model addition. C: green | **Decided 8 Dec:** C, green. It stays planned, and the UI model needs no change |
| GQ-07 | [Close](09-close.md) | May Close day drop today's browser confirmation, and leave the account panel? | **Decided 8 Dec:** yes, the review is the confirmation |
| GQ-08 | [Feel](05-feel.md) | The UI model shows Feel's Back only while the day has no marks. Is a Feel screen without Back acceptable? | **Decided 8 Dec:** yes, hidden; the slot stays empty |
| GQ-09 | [Closed](10-closed.md) | "Plan Wednesday now" opens Wednesday at Feel, not Plan. Keep the label, or say "Open Wednesday now"? | **Decided 8 Dec:** after Close day no day is open, and normally the user opens in the morning. Keep the button as an optional plan-ahead |
| GQ-10 | [New day](03-new-day.md) | Until commitments have a source, hide their card? | **Decided 8 Dec:** yes, hidden on every screen until a source exists |
| GQ-11 | [New day](03-new-day.md) | Should the "Assistant ↗" link stay on New day, which is meant to be very clean? | **Decided 8 Dec:** keep it, for a full chat, and add an Assistant bar ([page 12](12-assistant-bar.md)). **9 Dec:** the bar and the cards wait for a later sprint (07's D2) |
| GQ-12 | [Shared](02-shared-layout-and-states.md) | How does the backup palette open, now that a tap steps the color? | **Decided 8 Dec:** a long press; on a keyboard, Shift+Enter; for screen readers, a "More colors" action |
| GQ-13 | [Shared](02-shared-layout-and-states.md) | What does a tap do on white, and on blue? | **Decided 8 Dec:** white goes to yellow, then green, then blue. Blue is final: a tap does nothing. Red only from the palette for now, which can always set any color |
| GQ-14 | [Shared](02-shared-layout-and-states.md) | Do Status circles also step on tap, or only Action squares? | **Decided 8 Dec:** both, in the same order |
| GQ-16 | [Assistant bar](12-assistant-bar.md) | Where does the Assistant's reply appear: a card over the current screen, or the full Assistant page? | **Decided 8 Dec:** a card over the screen, with "Open full chat ↗". Deferred with the bar |
| GQ-17 | [Assistant bar](12-assistant-bar.md) | May the Assistant act from the bar, such as "next" or "mark Fasting done", or only answer? | **Decided 8 Dec:** only answer for now; acting needs its own design. Deferred with the bar |
| GQ-15 | [Close](09-close.md) | Green is "fine if missed". May a day close with green luckets not done? | **Decided 8 Dec**, with GQ-06's green: yes, only red and yellow need an outcome |

## Pablo's decisions of 9 December

07 records them with his words ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md), [page 26](../../07-planning/26-daily-cycle-sprint-open-items.md)), and the pages above follow them. A day opens only with Open today. The check-in is always asked, with no setting to turn it off, and its answers are saved in the tracker for that day. Close day saves the day in the tracker's History tab, which Pablo chose over a dated backup, then clears the Action squares, and cannot be undone. The whole map shows only in Plan. The Assistant waits for a later sprint. Commitments stay hidden, and Do follows map order.

## Still open elsewhere

- [Page 29](../29-daily-cycle-phases-and-rules.md): commitments' source (1), a lucket's time of day (6), the sensible range and the Assistant's inputs (7), all deferred. Question 2 is answered by the progression above, question 4 by the tracker, and question 5's snapshot by the History tab.
- The screens follow the [UI model](../ui-model/01-phases-states-and-events.md) for phases, events, views and offline rules; a change there needs a matching change here.
