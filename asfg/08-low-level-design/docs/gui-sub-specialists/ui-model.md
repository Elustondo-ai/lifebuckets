# The UI Model sub-specialist

Part of [GUI sub-specialists](README.md). The UI Model sub-specialist turns the product's flow into an exact state machine. It specifies the states the user can be in, the events that move them, what Next and Back do, and what must be stored so every device shows the same state. Its names are the ones the GUI Specs sub-specialist and the builders use.

```mermaid
flowchart LR
    names["1 States and events<br/>published first"] --> trans["2 Transitions,<br/>guards and Back"]
    trans --> store["3 Stored layout<br/>and migration"]
    store --> write["4 How a transition<br/>is written"]
    write --> devices["5 Devices<br/>and offline"]
    trans --> load["6 What shows<br/>on load"]
    devices & load --> api["7 API sketch<br/>for 05 and 09"]
    api --> tests["8 Test scenarios"] --> crit["9 Criteria changes<br/>and questions"]
```

*Figure: The deliverables in the order they depend on each other.*

## Deliverables

1. **States and events.** Name every state and every event. Publish this page first and tell the GUI Specs session.
2. **Transitions.** A full table with each transition's guard and effect. It defines exactly what Back keeps and what it undoes.
3. **Stored layout.** Every stored field in the project's persistent store, with its format, plus how existing stored data migrates.
4. **Writing a transition.** How the server writes one: a fresh read, a stale-value check, and the refusal answer.
5. **Several devices and offline.** Stale transitions are refused, and any read-only offline copy is handled.
6. **What shows on load.** The state to display, decided from the stored state, never from the clock alone.
7. **API sketch.** A proposal for 05 and 09.
8. **Test scenarios.** For 04 and 09.
9. **Criteria changes and open questions.** What the model changes in current criteria, for 04 and 03, and the questions for the human.

Each page has one visual: a state diagram, a decision table or a sequence.

## Brief checklist for ASFG-08

- The human's own description of the flow, and the cases they named, such as coming back late, skipping days or switching devices.
- Inputs: 03's use cases, 05's architecture, 08's storyboard, the current data contract and the criteria that touch it.
- Code to read without changing it: the server's storage and routes, and the client's state.
- The subfolder `ui-model/`, the GUI Specs session's id, and the project's write and privacy rules.
- Done: every page is linked from the README and passes the checks, and the open questions are listed.
