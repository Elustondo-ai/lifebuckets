# The assistant bar

[Source: AssistantBar.tsx](AssistantBar.tsx) is the round microphone at the end of every action bar and its sheet (GUI page 12, S010-AC31). It reads the screen it opened over and keeps nothing.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/12c-assistant-answer.png" width="220" alt="MOCKUP. The sheet: Assistant · about Daily planning, A-Life, the question in quotes, the answer, and Close.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| `AssistantMic` | 52 px, blue, "Ask the assistant"; only for users who have the assistant and only online. |
| Sheet | A dialog "Assistant" titled "Assistant · about {screen}", with "Your question and this screen go to OpenAI to answer. Nothing is kept." |
| Listening | "Listening… tap the red button to stop." and the words as heard, from [dictation](DictationField.md); "Or type here…" switches to typing. |
| Check | "Check what was heard. Fix any word, then Send.", Discard and Send ("Sending…"); a failure says "Not sent. Try again." |
| Answer | The words in quotes, the answer, and "Close, or leave this screen, and the conversation is gone. Nothing is kept." |

Send calls [`ask`](../../data/assistant.md), which sends the queue first. The screen name and step come from the address. `check-in` is sent as screen `feel` with step `check-in`, the only screen that adds the check-in. `do`, `workspace` and `thinking` keep their names, so the server adds Current Focus and reflections there. The Item IDs come from each screen's `useShown`, and `item` names a workspace's or a thinking step's own row (`askFor`). Leaving the screen closes the sheet.
