# The assistant: the command bar on every screen

Some LifeBuckets users, Pablo first, would rather ask than tap through screens. A full-width bar under every action bar, "Tell LifeBuckets…", takes spoken or typed words. A few commands act at once with Undo. Anything else gets an answer about what is on that screen, in a sheet over it.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choice 7 of that day: the bottom bar with the round microphone, read-only help now, actions later ([v2 page 06](v2/06-decisions.md)). Sprint 009 deferred the earlier bar; Git keeps that page, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built. Pablo also chose that it reads the whole screen and keeps nothing. The route is 05's `POST /api/chatkit/ask` ([05 page 23](../../05-high-level-design-and-architecture/23-v2.1-assistant-route.md)), and how speech becomes text is 05's too.

**Changed by SPRINT-014 on 17 December 2026** ([07 page 55](../../07-planning/55-sprint-014-voice-commands.md)). The command bar replaced the round microphone. Commands go to `POST /api/chatkit/command`, and the sheet now opens only to show an answer. In the code, rows 1 to 7's listening and check steps aren't reached, and row 8's "I can't change anything yet" holds only for words that aren't a command. What each control accepts by voice is in the [voice catalog](../voice/README.md), from SPRINT-015. The mockups below show the earlier design.

<a href="v2/images/12a-assistant-listening.png"><img src="v2/images/12a-assistant-listening.png" width="200" alt="MOCKUP. A to G under a sheet titled Assistant · about Daily planning, A-Life, showing the words as they are heard, Listening… tap the red button to stop., and Or type here…"></a> <a href="v2/images/12b-assistant-transcript.png"><img src="v2/images/12b-assistant-transcript.png" width="200" alt="MOCKUP. The same sheet: Check what was heard. Fix any word, then Send. An editable field with the question, and Discard and Send."></a> <a href="v2/images/12c-assistant-answer.png"><img src="v2/images/12c-assistant-answer.png" width="200" alt="MOCKUP. The answer under the question: A5 Spirits, A6 Look and A7 LifeBuckets; their squares are white. I read this screen only and change nothing. Then: Close, or leave this screen, and the conversation is gone. A Close button."></a>

*Figure: MOCKUP, not the live app. Listen, check the words, read the answer; rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | Command bar, full width under the action bar's buttons ([page 01](01-navigation.md), row 5); it replaced the round microphone | "Tell LifeBuckets…", Send ↑ and a microphone | "Tell LifeBuckets what to do"; "Send"; "Speak to LifeBuckets" | A command runs with Undo; anything else opens the sheet with the answer (row 8). Shown only to users who have the assistant, online and not in local mode. Others see no bar |
| 2 | Sheet, over the lower 60% of the screen, with a grab handle | Assistant · about {screen}, such as "Assistant · about Daily planning, A-Life" | Dialog "Assistant", `aria-modal="true"` | The screen under it keeps its place. Esc, Close, or a swipe down closes it, and focus returns to the microphone |
| 2a | Privacy line, under the title, 12 px grey | Your question and this screen go to OpenAI to answer. Nothing is kept. | Linked to Send by `aria-describedby` | Confirmed by Pablo, 10 December. Always shown, in every state before the answer, with no dialog |
| 3 | Listening | Listening… tap the red button to stop. Then the words, in quotes, as they are heard | The microphone becomes "Stop listening", `aria-pressed="true"`, red with a white square | A tap, or the browser's end of speech, stops it and goes to element 5. Nothing is sent |
| 4 | Type instead, a one-line field | Placeholder: Or type here… | "Type your question" | Typing stops listening and goes to element 5 with the typed words |
| 5 | Check the words, an editable field | Check what was heard. Fix any word, then Send. | Label "Your question" | The words as heard, editable like typed text |
| 6 | Discard, outlined | Discard | "Discard this question" | Clears the words and closes the sheet; nothing was sent |
| 7 | Send, dark | Send | "Send to the assistant" | Sends the queue first, then the words with the screen's name, step and the Item IDs it shows; on Feel, also the check-in not yet sent. The server reads those rows itself and sends nothing else. Disabled while the field is empty |
| 8 | Answer | Your words in quotes, then the answer. Under it: "Close, or leave this screen, and the conversation is gone. Nothing is kept." | Live region, polite | Read-only. Asked to act, it answers: "I can't change anything yet. Tap the square yourself." |
| 9 | Close | Close | "Close the assistant" | Ends the conversation. Opening it again starts fresh |

The full assistant page stays for longer chats, as "Assistant, full page ↗" in the menu ([page 22](22-menu-views-and-return.md)).

## States

| State | What changes |
| --- | --- |
| Sending | Send reads "Sending…"; the field keeps the words |
| Answer loading | The sheet shows the words and three grey placeholder lines |
| Not sent | "Not sent. Try again." above the buttons; the words stay |
| Offline | The microphone is hidden, and an open sheet shows "The assistant needs a connection." with Close |
| Microphone blocked | The sheet opens at element 4: "Allow the microphone in your browser settings, or type instead." (`role="status"`) |
| No speech support | The sheet opens at element 4, with no listening |
| Leaving the screen | A step, view or phase event closes the sheet, and the conversation is gone |

**Two microphones, two jobs.** The command bar's microphone asks the assistant. The small square microphone inside a text field types into that field and never reaches the assistant ([page 25](25-dictation.md)). It keeps nothing once the sheet closes (Pablo, 10 December).
