# Feel's check-in by voice, built first

Feel's check-in is the second step of Opening: four optional measures and a note, all kept on the device until Start planning sends them ([GUI page 06](../gui-specs/06-check-in.md), `Feel.tsx`). Each measure is Not set until touched, then a whole number from 0 to 10. Voice fills the same draft a tap would, so nothing reaches the tracker before Start planning. The mockup is on the [catalog's first page](README.md), Figure 1.

```mermaid
sequenceDiagram
    actor You
    participant Bar as Command bar
    participant Feel as Feel's check-in
    You->>Bar: my energy is low
    Bar->>Feel: check-in.energy = 3
    Feel-->>You: Energy 3 of 10 · Undo
    You->>Bar: stress 7, and note: worried about the report
    Bar->>Feel: check-in.stress = 7, check-in.note + words
    Feel-->>You: Stress 7 of 10, note added · Undo
    You->>Bar: motivation 6, and start planning
    Bar->>Feel: check-in.motivation = 6
    Bar-->>You: Motivation 6 of 10 · Undo. Say yes to start planning
    You->>Bar: yes
    Bar->>Feel: check-in.start-planning
    Feel-->>You: Overview, with the check-in saved
```

*Figure 1: a check-in by voice. Each answer changes only the draft, at once. Start planning asks for a yes, then sends the check-in; anything but yes cancels only Start planning ([page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C5).*

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "my energy is low", "energy 3", "I'm exhausted" | `check-in.energy` takes 0 to 10, from Exhausted (0) to Energized (10) | no | The earlier value, or Not set |
| "I'm in a good mood", "mood 7", "feeling a bit sad" | `check-in.mood` takes 0 to 10, from Sad (0) to Happy (10) | no | The earlier value, or Not set |
| "I'm very stressed", "stress 8", "pretty calm today" | `check-in.stress` takes 0 to 10, from Calm (0) to Very stressed (10). A higher number means more stress. | no | The earlier value, or Not set |
| "motivation is high", "I'm not motivated", "motivation 6" | `check-in.motivation` takes 0 to 10, from None (0) to Very motivated (10) | no | The earlier value, or Not set |
| "clear stress", "skip motivation", "leave energy unanswered" | `check-in.{measure}` set to Not set, as the × button does | no | The earlier value |
| "note: slept badly", "add to my notes that the walk helped" | `check-in.note` adds the words to the end of "In your own words" (Q3, decided by Pablo on 17 December). The note holds at most 280 characters; longer is refused. Your words go in as heard, minus the command, and are never rewritten ([page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C7). | no | The earlier text |
| "replace my note with…", "clear my note" | `check-in.note` replaces the text, or empties it (Q3) | no | The earlier text |
| "back to Awareness", "go back" | `check-in.back` works "‹ Awareness". The answers are kept. | no | Feel |
| "start planning", "let's plan", "continue" | `check-in.start-planning` works the dark Start planning button: `next` with the check-in, then the overview. It asks "Say yes to start planning." first, and is disabled offline. Answers in the same command apply at once, each with Undo, and anything but yes cancels only Start planning (C5). | **yes**, asks first | The day back in Feel. The check-in stays saved, and starting again replaces it. |

## From words to a number

A spoken number is used as it is ("energy 6", "six out of ten"). Words name a level on that measure's own scale, so "low stress" is a low number. "A bit more" or "a bit less" moves one step from the current value, or from 5 when Not set. The result line always shows the number, so a wrong guess is one Undo away. **Decided by Pablo on 17 December: "yes, as proposed"** ([page 07](07-differences-and-questions.md), Q2).

| Words, on the measure's own scale | Value |
| --- | --- |
| "very low", "terrible", "exhausted" for Energy | 1 |
| "low", "tired", "not great" | 3 |
| "okay", "so-so", "medium" | 5 |
| "good", "high" | 7 |
| "very high", "great", "full of energy" for Energy | 9 |

**Several answers in one command.** "Energy 4, mood 6, stress 7, motivation 5, note: slept well" is five steps. SPRINT-014 allows three (C4), but Pablo decided on 17 December that a command on Feel may have up to five, since each step only changes the draft ([page 07](07-differences-and-questions.md), Q5). Other screens keep three.
