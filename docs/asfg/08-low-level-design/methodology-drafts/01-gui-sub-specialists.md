# GUI sub-specialists of Detailed design: when and how

When a product has a graphical user interface, its detailed design has two separate jobs:

- **The application's state.** Which state the user is in, how they move forward and back, and what is stored so the state survives reloads and devices.
- **The screens.** What the user sees and taps in each state.

ASFG-08 gives each job to its own sub-specialist, so each one stays focused and the two can't drift apart.

```mermaid
sequenceDiagram
    participant H as Human
    participant S8 as ASFG-08
    participant UM as UI Model
    participant GS as GUI Specs
    H->>S8: asks for GUI design, after 03 or 05 established a GUI
    S8->>UM: brief, inputs and its folder
    S8->>GS: brief, inputs and its folder
    UM->>GS: state names and transitions, published first
    UM-->>S8: model pages and open questions
    GS-->>S8: screen pages and open questions
```

*Figure: Who starts what. UI Model publishes the names first, and GUI Specs follows them.*

## When

- **Trigger.** 03's use cases or 05's architecture record that the product has a graphical interface: screens the user moves through, or a UI component in the architecture.
- **Not before.** Without that record, 08 asks the coordinator instead of assuming a GUI.
- **Not at all** for a product without a GUI, such as a command-line tool or a bare API.

## How

1. ASFG-08 creates the two sub-specialists when the human asks or agrees. Each runs as its own session with a full brief: [UI Model](02-ui-model-sub-specialist.md) and [GUI Specs](03-gui-specs-sub-specialist.md).
2. Each gets a subfolder of 08's project folder: `ui-model/` and `gui-specs/`. Each has a starting README that states its purpose, inputs and boundaries.
3. Both act under ASFG-08's authority. They preflight writes as ASFG-08, write only in their own subfolder, change no code, and commit nothing.
4. Both read the same inputs: 03's use cases, 05's architecture, and any storyboard 08 has drawn. They share one checkout, so they see each other's uncommitted pages.
5. ASFG-08 introduces each to the other's session. Each reads the other's folder but never edits it.

| Owns | UI Model | GUI Specs |
| --- | --- | --- |
| State and event names, transitions, guards | ✓ | follows |
| What is stored, and conflicts between devices | ✓ | – |
| Screens, text, layout, states shown, accessibility | – | ✓ |
| Use cases (03) and criteria (04) | proposes changes | proposes changes |

**Done** when both folders are linked from their READMEs, every page passes the project's documentation checks, and the open questions are listed for the human. 03 and 04 then align their use cases and criteria with the result.
