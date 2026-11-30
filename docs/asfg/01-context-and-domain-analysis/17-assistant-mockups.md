# The Assistant mockups

The owner uses the Assistant to talk with GPT from inside LifeBuckets. Before Sprints 004 and 005 it was drawn as static mockups, so the owner could review the look before any code existed.
The images below are those mockups. They are not the implemented interface, which appears in [What LifeBuckets is](01-what-lifebuckets-is.md).

![Sprint 004 mockup of the Assistant on a phone. The LifeBuckets header and avatar sit above a "← Life map" link and the title "Assistant". A short sample conversation sits above a bottom message box with a send button.](images/mockups/assistant-chatkit-phone-chat.png)

*Sprint 004 mockup, phone conversation state, with sample messages only. Copied from `docs/05-high-level-architecture/mockups/assistant-chatkit-phone-chat.png` at commit `5737a9b`. Copies of the phone welcome and both desktop states sit beside it in [`images/mockups/`](images/mockups/).*

![Sprint 005 dictation mockup on a phone. A dark review banner offers states Idle, Listening, Transcript and Denied. Below it the Assistant shows a sample exchange, and the composer reads "Dictation complete · review before sending" with editable text "Help me organize my priorities for tomorrow", a microphone button and a send button.](images/mockups/assistant-dictation-phone-transcript.png)

*Sprint 005 mockup, editable-transcript state. The banner is a review control, not product UI. Copied from `docs/05-high-level-architecture/mockups/assistant-dictation-phone-transcript.png` at commit `5737a9b`. A desktop listening state is in [`images/mockups/`](images/mockups/).*

## What the mockups asked for, and what was built

| Mockup intention | Code at `5737a9b` |
| --- | --- |
| A separate Assistant page framed by the LifeBuckets header, the account avatar and a Life map link | Built (`app/routes/assistant.tsx`) |
| Welcome with Say hello; New chat resets the view | Built with ChatKit's start screen and a New chat button |
| Neutral grays; no ChatGPT logos; no uploads in the first proof | Built: accent `#27313f`, attachments disabled |
| Errors keep unsent text and offer retry; offline disables sending | Status-specific messages; offline shows a notice and makes the chat inert |
| Dictation: a custom microphone before Send, red listening state, a denial message, editable text that never auto-sends | ChatKit's built-in dictation instead. Text is editable and never auto-sent. The listening and denial visuals are ChatKit's, and Sprint 005 evidence notes the microphone button has no accessible name |

## Not copied: the two interactive prototypes

`assistant-chatkit.html` and `assistant-dictation.html` were clickable HTML prototypes with scripted sample states. ASFG treats executable files as implementation even inside a documentation folder, so they were not copied here.
Their look survives in the six images above and beside, and their intended behavior is in the table. To view them, run `git show 5737a9b:docs/05-high-level-architecture/mockups/assistant-chatkit.html` (or `assistant-dictation.html`).

*Sources: `docs/05-high-level-architecture/mockups/assistant-chatkit.md` and `assistant-dictation.md` at commit `5737a9b`; `app/features/assistant/AssistantChat.tsx`.*
