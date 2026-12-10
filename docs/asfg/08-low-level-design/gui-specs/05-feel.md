# Opening: Awareness, then Feel

An open day starts with the Opening group, which asks two separate questions on two screens. [Awareness](17-awareness.md) asks "what should I know about today?". [Feel](06-check-in.md) then asks "how am I arriving today?". In Sprint 009 this phase began with a list of every red lucket. PME found that list alarming (slide 5), so v2.1 replaces it with a calm summary, and the full list moves one tap below it.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choice 4 of that day: summary A with drill-down B, as the first step of Opening, and the stored phase stays `feel` ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version, the red list; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built.

<a href="v2/images/02-awareness-variants.png"><img src="v2/images/02-awareness-variants.png" width="640" alt="MOCKUP. A, the calm summary, marked recommended: nothing time-critical; 6 areas red, counted by category; Show the 6 areas. An arrow to B, the drill-down listing A-Life's two reds with No reason recorded and Add a note. C, a card inside Feel, faded and marked set aside."></a>

*Figure: MOCKUP, not the live app. A and B are what Pablo chose; C was set aside. Rendered in Chrome on 9 December 2026.*

## The group

| Step, as the steps line names it | Step name | Screen | Back slot | Forward slot |
| --- | --- | --- | --- | --- |
| Awareness: what to know today | `awareness` | [Page 17](17-awareness.md), with its drill-down | Undo opening (`cancel`) | Continue: Feel (`step`) |
| Feel: how I arrive | `check-in` | [Page 06](06-check-in.md) | ‹ Awareness (`step`) | **Start planning** (`next`, with the check-in) |

- **The steps bar** reads Opening · Plan · Do · Close. While the day is in Opening, the steps line under it reads "Awareness: what to know today · Feel: how I arrive". Once Awareness is passed, it reads "Awareness ✓ · Feel: how I arrive".
- **The stored phase stays `feel`.** "Opening" is only what the user sees. A phase of its own would change the model for no gain on screen ([UI model page 11](../ui-model/11-v2.1-phase-events-and-navigation.md)).
- **Open today lands on Awareness.** Awareness is always the first step, every day; it has no setting to skip it.

## What happened to the red list

- **Every red still shows, one tap away.** Awareness counts the red Status circles by category. Its drill-down lists every one under its category, never trimmed and never ranked: Pablo's [GQ-02](11-open-questions.md) carries over. His 9 December reason still holds: "the reds are reality, and we need to test feeling based on reality".
- **Red is a poor condition, not a deadline.** Awareness keeps "In poor condition now" apart from "Time-critical today", which needs commitments ([page 17](17-awareness.md)).
- **Read-only, as before.** During Opening, no screen or view can change a mark; circles are marks, not buttons. In Plan the user judges each red: attend it, postpone it, or lower an exaggerated Status.

## Undo opening, and coming back

| Situation | What shows |
| --- | --- |
| No Day cell is colored and no reflection is kept | "Undo opening" in Awareness's back slot. It sends `cancel` and returns to [New day](03-new-day.md) |
| The day has marks or a kept reflection | The back slot is empty, so the forward button keeps its place ([GQ-08](11-open-questions.md)) |
| Cancel refused | 409 `day_has_marks`: "This day already has marks or reflections. Close it instead." A reflection still queued at that moment is refused later and stays on the phone as Not saved ([page 20](20-bucket-workspace.md)) |
| Back from the overview | `back` to `feel` lands on Feel, the group's last step |
| The steps bar's Opening, from a later phase | `back` to `feel` lands on Awareness, the group's first step |
| Offline | Today's offline notice. Both screens show the saved copy. Continue and ‹ Awareness work; Undo opening and Start planning are disabled |

Forward moves out of Opening only through Start planning, one phase at a time.
