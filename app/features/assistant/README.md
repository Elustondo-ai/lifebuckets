# Assistant chat

[AssistantChat.tsx](AssistantChat.tsx) renders the conversation on the Assistant page. It loads the ChatKit widget, gets a token from the browser client for requests to `/api/chatkit`, and shows loading, offline, and retry states. [assistant.css](assistant.css) styles the chat.

For the step before the widget opens, see the [Assistant route diagram](../../routes/assistant.md). It shows when the page offers sign-in and when it mounts the chat.
