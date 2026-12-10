# Decisions for v2.1: Pablo's choices

v2 left Pablo nine bare questions. v2.1 sorted them into four kinds. Product choices are Pablo's, because they change his method. Technical defaults are ones the specialists recommend. Rules come from reading sources. The rest is work that goes ahead without waiting. Each product choice had a concrete example, a recommendation and the alternative with its tradeoff.

**Status.** Pablo decided all seven product choices on 10 December 2026, in the team coordinator's chat, one question card at a time. He took the recommendation every time, and the coordinator relayed his answers to 08. They are Confirmed by Pablo. The technical defaults stay Proposed until their owners record them. GUI — React's eight questions are answered on [page 32](../../32-v2-answers-for-gui-react.md).

```mermaid
flowchart LR
    q["v2's open items<br/>and Codex's review"] --> p["Product choices:<br/>Pablo decided, 10 Dec"]
    q --> t["Technical defaults:<br/>specialists recommend"]
    q --> r["Rules found<br/>in sources"]
    q --> w["Work that<br/>goes ahead"]
    p --> s["Detailed GUI specs,<br/>being updated"]
    t --> s
    r --> s
```

*Figure: Pablo's choices, the defaults and the rules feed the detailed specs.*

## Product choices: what Pablo chose

| # | Question and example | Pablo's choice, 10 December | Alternative not chosen, and its tradeoff |
| --- | --- | --- | --- |
| 1 | **A to G's buttons.** Keep the 8 December square, or use PME's Concern and Act? Mind marked Concern would block Close day until Done or Not today | **Keep the square**, with its meaning in words ([page 07](07-definitions.md)) | Concern and Act match slide 8's words, but change what yellow and green mean in Do and Close |
| 2 | **What a reflection writes.** Mind: "Wrote a page in my journal." Does writing it make the square blue? | **B: only Done for today writes blue**; writing changes no color | A: every reflection counts as done, with fewer taps, but any note looks like finished work. C sits in between and is harder to explain |
| 3 | **Saving at once.** May color marks queue on the device? It reverses DCY-OFFLINE, DCY-REQUEST-ONLY and the busy ring. Planning 20 squares makes one batch, not 40 requests | **Queue on the device**, on trusted devices; phase events stay online. **Added 10 December: "Yes, queue offline".** On a trusted device, marks may be made offline; they queue and save when the connection is back, and opening and closing the day still need a connection. This reverses DCY-OFFLINE and changes S009-AC11. Pablo's reason: on the subway the wifi drops and comes back, and he keeps planning until it returns. **He also asked for a small indicator at the top of the screen.** It is required, not proposed: always visible whenever the device holds changes the tracker doesn't have yet, as in journey 4's "Offline · 3" chip with a dot on each unsaved square | Request-only keeps every tap waiting for the tracker, and fast planning hits the 30-a-minute limit again |
| 4 | **Awareness.** Calm summary A with drill-down B, as the first step of Opening? | **A with drill-down B**, the first step of Opening; the stored phase stays `feel` | C, a card in Feel, saves a screen but mixes concerns into the check-in. A phase of its own changes the model for no gain on screen |
| 5 | **Feel's measures.** Which feelings each morning? Example: Energy 4 of 10, Mood 6, Stress and Motivation not set | **Four optional sliders**; words or voice alone are enough | Sprint 009's energy 1 to 5 and moods keep today's storage, with fewer measures |
| 6 | **A blue Status circle.** C-Work has one. What does it mean to you? | **The best condition**, the end of the circle's order; never "done" | A mark of its own needs its own definition |
| 7 | **The assistant's place.** One bottom bar with the round microphone, or an entry at the top? | **Bottom bar** with the round microphone; read-only help now, actions later. **Added 10 December: the help may read the whole screen**, chosen over "No screen data" and "Rows, not check-in". So tracker rows, and on Feel the check-in, may go to the Assistant and its model provider. For v2.1 this reverses S006-AC11 ("no tracker row is sent to the Assistant"), S009-AC16 (check-in answers "never to the Assistant") and 02's "tracker data never reaches the Assistant". 04's [AC31](../../../04-benchmarks-and-eval-strategy/17-daily-cycle-v2.1-criteria.md) states it | Top entry, as first requested: seen at once, but far from the thumb and beside the steps bar |

**Two smaller answers, 10 December.** v2.1's "Current situation" in the workspace means the tracker's Current Focus column, shown read-only under that name. The overview uses the larger marks ([GUI 18](../18-overview.md), [GUI 20](../20-bucket-workspace.md)).

## Technical defaults the specialists recommend

- **05**, recorded as its architecture: batch timing, `POST /api/tracker/changes`, retries, the 60 s wait and conflicts, where the tracker wins and nothing merges ([page 21](../../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md)). The four sliders in rows 8 to 11, the note in row 12, and reflections in rows 14 to 1012 by Item ID, then in History's Note at Close day ([page 22](../../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md)). The read-only assistant route ([page 23](../../../05-high-level-design-and-architecture/23-v2.1-assistant-route.md)).
- **UI model**: the queue ([page 13](../../ui-model/13-v2.1-saving-at-once.md)); steps in the URL and views with Return ([page 11](../../ui-model/11-v2.1-phase-events-and-navigation.md)).
- **08, with the UI model: untrusted devices.** They store no queue. While online they batch taps in memory, sending at once on leaving the app and at Close day, and they make no marks offline. Reflections queue like marks on a trusted device.
- **The tree, proposed by 08 and accepted by Pablo on 10 December.** New day and Closed show none, as he answered on 9 December. Feel, Do and Close show it read-only; only Plan edits it. He also accepted the help sheet's privacy line, always shown: "Your question and this screen go to OpenAI to answer. Nothing is kept."
- **GUI Specs**: the button labels ([page 08](08-navigation.md)), whose events the UI model confirmed; the chip's wording; the color key on every planning screen.

## Rules found by reading sources, already settled

The 8 December color rule (UI model page 12). The rate limit PME hit was LifeBuckets' own, as 11's logs show. The six phase events are UI model page 01's. Close stays as GUI page 09 specifies. DEV's levels are right, so A should show nine pairs. Names keep their code in the tracker and drop it on screen (page 32, answers 6 and 7).

## Work that goes ahead, and what is deferred

- **Now:** GUI — React checks the nine pairs on DEV at 375 px. The UI model confirms the labels. PME reviews Awareness with real data.
- **After approval, started 10 December:** 08 updates the detailed specs with its GUI Specs and UI Model sub-specialists, and 03 and 04 update use cases and criteria. Pablo put v2.1 into a new sprint, SPRINT-010 (10 December, "Close 009, start 010"), with the scope he approved; 07's [page 39](../../../07-planning/39-sprint-010-start-definition.md) defines it, from 08's [task table](../../33-v2.1-task-table.md).
- **Deferred, with a recommendation:** a parent's color from its children waits until child-level planning has been used. Commitments' source, Tasks, Calendar, History, agent summaries and acting for the user stay deferred.
