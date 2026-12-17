# Feel: how the user is arriving today

Feel is the second step of the Opening group, after [Awareness](17-awareness.md). It puts the person first: "How am I arriving today?" The user can set up to four sliders, write or dictate a few words, or do neither. Words or voice alone are enough. The answers go to the tracker with Start planning, so they come back after Back and on another device.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choice 5 of that day: four optional sliders, each "Not set" until touched ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version, energy 1 to 5 and six mood chips; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built. 05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md) stores them in LifeBuckets rows 8 to 11, with the note in row 12.

<a href="v2/images/03-feel.png"><img src="v2/images/03-feel.png" width="300" alt="MOCKUP. Steps bar with Opening current and the line Awareness ✓ · Feel: how I arrive; the heading How am I arriving today?; Energy 4 of 10 and Mood 6 of 10 set, each with a clear button; Stress and Motivation not set, as buttons; a text field In your own words with its own small microphone; and the action bar with ‹ Awareness, Start planning and the round microphone."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 9 December 2026. The values are samples. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Heading, `<h2>` | How am I arriving today? | The same | Under it, 14 px grey: "Set only what fits; words or voice alone are enough. Not set means not answered." |
| 2 | Unset slider, a button 48 px tall | Energy · Not set, with "Tap to set" under it | "Energy, not set" (role button) | A tap, Enter or an arrow key sets it to 5 and shows the slider, focused |
| 3 | Set slider, `input type="range"` | Energy, "4 of 10", and the ends "Exhausted" … "Energized" | "Energy"; `aria-valuetext` "4 of 10" | 0 to 10, steps of 1; the thumb has a 44 px hit area |
| 4 | Clear, beside a set slider | × | "Clear Energy" | 44 × 44 px. Makes it unset again; focus goes back to its button |
| 5 | The four sliders, in order | Energy (Exhausted … Energized) · Mood (Sad … Happy) · Stress (Calm … Very stressed) · Motivation (None … Very motivated) | As 2 and 3 | All start unset every day. An unset slider saves nothing |
| 6 | Text field, three lines growing to eight | Label "In your own words"; placeholder "Write or dictate…" | The label | Up to 280 characters, row 12. A counter "{n} of 280" shows from 250; dictation stops adding words at the limit |
| 7 | Field microphone, small and square, inside the field | (icon) | "Dictate into In your own words" | Types into this field only, never the assistant ([page 25](25-dictation.md)). Help text: "The small microphone types into this field. It is saved with your check-in." |
| 8 | Back slot | ‹ Awareness | "Back to Awareness" | A `step`; answers not yet sent stay on screen |
| 9 | Forward, dark | Start planning | "Start planning" | Sends `next` with `checkIn`: {energy, mood, stress, motivation: 0 to 10 or null; note or null}. Always enabled, even with nothing answered |
| 10 | Command bar | "Tell LifeBuckets…" | As on [page 01](01-navigation.md), row 5 | [Page 12](12-assistant-bar.md); what Feel accepts by voice is in the [voice catalog](../voice/02-feel-check-in.md) |

The names and the 0 to 10 scale are the UI model's and 05's: rows 8 to 11 hold a whole number or blank, and row 12 the note. Close day copies them to History's check-in row and blanks them. Sprint 009's moods go.

## States

| State | What changes |
| --- | --- |
| First visit, or nothing answered | Four unset buttons and an empty field; the two look the same, by design |
| Answered before | Coming back from the overview, or on another device, shows `cycle.checkIn` as read from the tracker; Start planning sends it again and replaces it |
| Saving | Start planning reads "Saving…"; the sliders and the field are disabled until the tracker answers |
| Not saved | Any failure, including 400 `invalid_request`: "Your check-in was not saved. Try again." The answers stay on screen, and the phase stays `feel` |
| Offline | Today's offline notice. Sliders and the field still work and stay on screen; Start planning is disabled with "Saving a check-in needs a connection." |
| An unreadable stored value | Shows as Not set, never as an error, as Sprint 009 reads its rows |

When asked, the assistant reads this screen, the check-in not yet sent included, and keeps nothing ([page 12](12-assistant-bar.md)).
