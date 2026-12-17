# Feel: the check-in

[Source: Feel.tsx](Feel.tsx) is Opening's second step (GUI page 06, S010-AC22). It asks "How am I arriving today?" with four optional sliders and a note, typed or dictated. Nothing has to be answered.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/03-feel.png" width="260" alt="MOCKUP. Feel: four sliders, Energy, Mood, Stress and Motivation, a note field with a small microphone, and Start planning.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Unset slider | A button "{Name} · Not set" with "Tap to set" (name "{Name}, not set"). A tap, Enter or an arrow sets 5 and focuses the slider. |
| Set slider | `input type=range`, 0 to 10, "{v} of 10" as `aria-valuetext`, the ends (Exhausted … Energized, Sad … Happy, Calm … Very stressed, None … Very motivated), and × "Clear {Name}", which unsets it and focuses its button. |
| Note | "In your own words", a [dictation field](DictationField.md), up to 280 characters, with a counter from 250. |
| Back slot | "‹ Awareness", a step; answers not yet sent stay on screen (the cycle's `draft`). |
| Forward | **Start planning** sends `next` with `{energy, mood, stress, motivation, note}` and lands on the overview. Offline it is disabled with "Saving a check-in needs a connection."; a failure says "Your check-in was not saved. Try again." |

Answers read from `cycle.checkIn` come back after Back and on another device. A stored note longer than 280 characters, migrated from Sprint 009, is sent back unchanged.

**Voice (SPRINT-015, catalog page 02).** Each slider, set or not, carries `data-control="check-in.{measure}"`, its value in `data-value` (empty for Not set) and its name in `data-label`. The note's wrapper carries `check-in.note` with the text. The back slot is `check-in.back`, and Start planning is `check-in.start-planning`, which moves the day, so a voice command waits for a yes (C3). Each measure and the note register a setter (`useVoiceSetter`), so the [command bar](CommandBar.md) sets them as a slider, × or typing would. `change` updates the draft as it stands when the change lands, so up to five voice steps in a row each keep the others.
