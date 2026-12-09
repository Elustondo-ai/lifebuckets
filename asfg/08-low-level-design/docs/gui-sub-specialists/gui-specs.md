# The GUI Specs sub-specialist

Part of [GUI sub-specialists](README.md). The GUI Specs sub-specialist writes one specification per screen, precise enough for 09 to build from and for 04 to test against. For each screen it covers what the user sees, every piece of text, every state the screen can be in, and how Next and Back move the user. It uses the UI Model's state and event names and never redefines them.

```mermaid
flowchart LR
    um["UI Model:<br/>states and events"] --> nav["Navigation page:<br/>steps, Next, Back"]
    um --> shared["Shared layout<br/>and states"]
    nav & shared --> screens["One page<br/>per screen"]
    screens --> mock["A labelled mockup<br/>for each screen"]
    screens --> q["Open questions<br/>for the human"]
```

*Figure: How the screen pages build on the UI Model and on each other.*

## Deliverables

1. **Navigation.** Any steps or progress bar, and where Next and Back sit and what each does on every screen, using the UI Model's events.
2. **Shared layout and states.** The common frame, plus the loading, empty, offline and error states, and the minimum tap target.
3. **One page per screen.** The layout and every element with its exact text. Variants, such as an earlier state left unfinished. Accessible labels.
4. **A labelled mockup** for each proposed screen, following the [GUI visuals rule](../../../00-governance/docs/gui-visuals.md). A proposed screen gets a mockup, never something passed off as a screenshot.
5. **Open questions** for the human, numbered.

Each page stays within the documentation size limit and carries its own mockup or diagram.

## Brief checklist for ASFG-08

- The human's own description of each screen: what it shows, what it leaves out, and the mood it should set.
- Inputs: 08's storyboard, today's screens with their screenshots or mockups, and the UI Model's folder.
- Code to read without changing it: the current pages, components and styles, so new screens match the product's look.
- The subfolder `gui-specs/`, where it may render mockups. Also the UI Model session's id, and the project's write and privacy rules.
- Done: the README indexes every page, the checks pass, and the questions are listed.
