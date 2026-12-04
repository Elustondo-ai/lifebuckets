# Assistant route

[Source: assistant.tsx](assistant.tsx) is `/assistant`. It loads [client.ts](../data/client.md), then shows the owner-only ChatKit widget once the session is ready, or a link back to the life map. Specification for this sprint's changes: 08's page 27, fixes 3 and 5.

```mermaid
flowchart TB
    a["Assistant"] --> h["Header: LifeBuckets link + avatar"]
    h --> i["Initial: client state's initial when ready,<br/>else a plain circle"]
    a --> n["← Life map"]
    a --> c{"Session ready?"}
    c -- yes --> chat["AssistantChat"]
    c -- no --> u["Opening your session… or Sign in on your life map"]
    a --> o["OfflineShell: registers the worker,<br/>offers Reload after a new release"]
```

*Figure: The page's parts. The avatar and the chat both read the same client state.*

| Part | Contract |
| --- | --- |
| Avatar | A circle labelled "Account". Once the phase is `ready` it shows `state.initial`, the user's own initial; before that, or when the initial is empty, it is a plain circle. The email never reaches the page. |
| `Connected` | `AssistantChat` for a ready session, keyed by UID; otherwise a status line and "Go to life map". |
| `OfflineShell` | The same component the map renders, so a tab left on the Assistant also sees "A new version of LifeBuckets is ready." with Reload. |

The server still refuses the Assistant (403) to anyone but the owner in production; the map hides its link for them. Tests: [assistant.spec.md](../../e2e/chatkit/assistant.spec.md) checks the avatar shows O and the HTML holds no email.
