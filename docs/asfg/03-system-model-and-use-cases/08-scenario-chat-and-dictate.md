# SC-06 Talk something through with the Assistant

The owner wants a short, private conversation with GPT, typed or spoken, without leaving LifeBuckets. The Assistant cannot see the life map, and conversations are temporary.
Illustrates [UC-05 Chat with the Assistant](02-use-cases.md) and [UC-06 Dictate a message](02-use-cases.md), which extends it, in the [system model](01-system-model.md). Status: built.

![The Assistant on a 390-pixel phone. A "← Life map" link sits above the title "Assistant" and the subtitle "Local test · simulated replies", with a "+ New chat" button on the right. The chat area shows the greeting "A little space to talk." and a "Say hello" prompt. At the bottom is the message box "Message Assistant…" with a microphone button, and the notice "Chats are temporary and may expire or disappear when the server restarts. Use New chat to begin again."](../../09-engineering/sprint-005/assistant-phone-dictation.png)

*Screenshot: Sprint 005 evidence, 13 September 2026, 390 px wide, local simulated chat provider. With the live provider the subtitle reads "A conversation with GPT". The e2e suite rewrites this file on every run; this caption describes the copy at commit `5737a9b`.*

## Setting

- **Actors:** the owner; Firebase Authentication, which vouches for the owner on every request; OpenAI, which writes replies and transcribes speech.
- **Trigger:** the owner taps "Assistant ↗" above the life map.
- **Preconditions:** the owner is signed in on the map and online. In production, only the one configured owner may chat.

## Main flow

1. The Assistant page opens with the greeting "A little space to talk." and a "Say hello" prompt.
2. The owner taps "Say hello". "Assistant is replying…" appears and a short reply streams in.
3. The owner types a follow-up of up to 2,000 characters and sends it. Another reply streams in.
4. The owner taps the microphone, speaks, and taps it again. The words appear as editable text in the message box. The owner corrects a word and presses Send; nothing is sent automatically.
5. "+ New chat" starts a fresh conversation. "← Life map" goes back to the map with its local colors intact.

## Alternatives and failures

- **Offline:** "You’re offline. Reconnect to send a message. Your draft stays here."
- **Session expired:** "Your session expired. Return to your life map and sign in."
- **Not the owner, in production:** "Assistant is restricted to the personal owner, or this conversation is unavailable."
- **Conversation gone after 30 minutes or a server restart:** "This conversation expired. Start a new chat."
- **Sending too fast:** "Please wait before sending another message." The limit is ten a minute.
- **Chat cannot load:** "Assistant could not load. Check your connection and try again." with a Retry button.
- **Microphone refused or unsupported:** typing keeps working.

## Observable outcome

Replies are short and streamed. The model is told it has no access to the life map, and the server sends it only the conversation. A conversation lives at most 30 minutes in server memory, and the page warns that chats are temporary.
The Sprint 005 validation (`docs/09-engineering/sprint-005/validation.md`) records a real desktop microphone transcription done locally. The hosted deployment record (`docs/11-operational-reality/sprint-005-hosted-deployment.md`) says it was deployed on 13 September 2026, with hosted microphone acceptance still pending. Nothing was re-run here.

## Open questions

- Is the Assistant part of LifeBuckets' purpose? The intent (`docs/02-intent/intent.md`) still excludes AI automation. Context has passed this question to Purpose.
- Should the Assistant ever see the life map? Today it never does.
- The record notes that the microphone button has no accessible name in ChatKit 1.6.1. Is that acceptable?

Migrated from the Sprint 004 plan (`docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`), the Sprint 005 plan (`docs/07-planning/sprints/sprint-005-assistant-dictation/01-sprint-plan.md`) and the Assistant (`docs/05-high-level-architecture/mockups/assistant-chatkit.md`) and dictation (`docs/05-high-level-architecture/mockups/assistant-dictation.md`) design notes. Paths to old documents refer to commit `5737a9b`.
