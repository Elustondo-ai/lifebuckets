# Field dictation

[Source: DictationField.tsx](DictationField.tsx) is a free-text field with a small square microphone inside it (GUI page 25). Dictation types only into its own field; it never reaches the assistant and never writes a color.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/12d-dictation.png" width="220" alt="MOCKUP. Reflection and intentions with words being dictated, a red square microphone inside the field, and the note Dictating.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Export | Contract |
| --- | --- |
| `DictationField` | Label, value and `onChange`, `maxLength`, `help` (linked by `aria-describedby`) and an optional counter. Words go in at the cursor; the text stays editable. The microphone, "Dictate into {label}", becomes "Stop dictating" with `aria-pressed`. |
| `useDictation` | One microphone at a time. `continuous: false`, for the [command bar](CommandBar.md), lets the browser's recognition end when the user stops speaking. It uses the browser's `SpeechRecognition` where it exists, so words show as heard. Otherwise, for users who have the assistant, it records and sends `input.transcribe` through [assistant.ts](../../data/assistant.md) when it stops. |
| `useSpeechSupport`, `PROBLEM_TEXT` | Hides the microphone without support; "Allow the microphone in your browser settings, or type instead." and "Dictation isn't available right now. Type instead." |

Starting any microphone stops the others, including the assistant's.
