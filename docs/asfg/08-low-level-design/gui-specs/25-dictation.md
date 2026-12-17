# Dictation: the small microphone inside a text field

Pablo would often rather speak than type, especially in the morning or while walking. Every free-text field in the daily cycle has a small square microphone inside it. A tap turns speech into text in that field, where it can be changed like typed text. Dictation is not the assistant. It never sends anything to the assistant, and the command bar's microphone never types into a field.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)): words or voice alone are enough for Feel (choice 5), and the round microphone is the assistant's (choice 7). This is a GUI Specs proposal: not reviewed, and not built. How speech becomes text is 05's. Where the text is stored is 05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md). Since SPRINT-014 the command bar has replaced the round microphone ([07 page 55](../../07-planning/55-sprint-014-voice-commands.md)). From SPRINT-015, a spoken command can add words to a note or reflection, as a command and not as dictation ([voice catalog](../voice/README.md), pages 02 and 05).

<a href="v2/images/12d-dictation.png"><img src="v2/images/12d-dictation.png" width="300" alt="MOCKUP. A1 Mind opened from detailed thinking: the Reflection and intentions field with words being dictated and a red square microphone inside it; the note Dictating. The words appear here as you speak; change them like typed text.; a panel contrasting the two microphones; Return to Detailed thinking."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | Field microphone, an 18 px grey icon in a 44 × 44 px button, inside the field at its bottom right | (icon) | "Dictate into {field's label}", such as "Dictate into Reflection and intentions" | A tap starts dictation. Square and grey, so it never looks like the round blue assistant microphone |
| 2 | Dictating | The icon turns red; under the field: "Dictating. The words appear here as you speak; change them like typed text." | "Stop dictating", `aria-pressed="true"` | Words go in at the cursor as they are heard. A tap, or the browser's end of speech, stops it |
| 3 | The field's text | What was typed and dictated, together | The field's label | Editable at any time, also while dictating |
| 4 | Kept note, 12 px grey, per field | Feel: "The small microphone types into this field. It is saved with your check-in." Workspace and thinking: the save line of [page 20](20-bucket-workspace.md) | Linked to the field by `aria-describedby` | Says plainly where the words go |

## Which fields have it

| Field | Page | Where its text goes |
| --- | --- | --- |
| In your own words | [Feel, 06](06-check-in.md) | Sent with the check-in when the user taps Start planning |
| Reflection and intentions | [Workspace, 20](20-bucket-workspace.md) | Through the queue into LifeBuckets rows 14 to 1012; Close day moves it into History |
| What is today's engagement? | [Detailed thinking, 21](21-detailed-thinking.md) | The same text as the workspace's field |

The command bar's own field, "Tell LifeBuckets…", has none: its microphone is right beside it ([page 12](12-assistant-bar.md)).

## Rules

- **Kept as typed.** Text is kept on the device at every change, so leaving the screen, a reload or a closed tab loses nothing on a trusted device. An untrusted device keeps it in memory only and warns before the tab closes.
- **One microphone at a time.** Opening the assistant stops dictation, and dictating into a field closes the assistant's sheet.
- **No color changes.** Dictating, like typing, never writes a mark (choice 2).

## States

| State | What changes |
| --- | --- |
| Microphone blocked | Under the field: "Allow the microphone in your browser settings, or type instead." (`role="status"`) |
| No speech support | The field microphone is hidden; the field works as usual |
| Dictation fails, such as offline | "Dictation isn't available right now. Type instead." The words already heard stay |
| During Opening, or with no day open | The fields still work: text writes no mark, so Awareness's "Add a note" can use it |
