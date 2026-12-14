# Pages and URLs

The [route table](../routes.ts) maps each URL to a page in this folder. The page reads the browser session, chooses the screen to show, and connects its controls to the browser client.

| URL | Page |
| --- | --- |
| `/` | [Home](home.md) moves between sign-in, tracker linking, the life map, and recovery screens. |
| `/assistant` | [Assistant](assistant.md) opens the chat for a ready session or points the visitor back to the life map to sign in. |
| `/proof` | [Proof](proof.md), SPRINT-013 phase 1's hidden experiment page: no menu links to it, and it says the proof isn't available unless the server's flag is on. |
