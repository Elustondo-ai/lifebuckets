# LifeBuckets at a glance

LifeBuckets is a personal web application for looking after one's whole life as a map of categories and "luckets".
Its one real user is the owner, who opens it in a phone or desktop browser. It has two screens.

<p>
<img width="260" src="../../09-build-and-test/sprint-003-evidence/collapsed-420.png" alt="Life map on a 420-pixel phone viewport. The header shows LifeBuckets, the avatar P and the open day Wednesday, Sep 9. Seven collapsed category rows, A Life to G Fun, each show a small matrix of colored circles above colored squares. Footer notes say the server data was received, the session is not remembered, color changes save locally only, and the data is sample data.">
<img width="260" src="../../09-engineering/sprint-005/assistant-phone-dictation.png" alt="The Assistant on a 390-pixel phone viewport. A back link to the life map sits above the title Assistant, the subtitle Local test, simulated replies, and a New chat button. The chat area shows the greeting A little space to talk and a Say hello prompt above a message box with a microphone button and a notice that chats are temporary.">
</p>

*Figure 1: Left, the life map at 420 px, captured in local review with synthetic sample data for the Sprint 003 validation (`docs/09-build-and-test/sprint-003-validation.md` at commit `5737a9b`); the map now also shows an "Assistant" link, which this capture predates. Right, the Assistant at 390 px in local review with the simulated provider, recorded in `docs/09-engineering/sprint-005/validation.md` at commit `5737a9b`. The end-to-end tests write both images in place (`e2e/app.spec.ts`, `e2e/chatkit/assistant.spec.ts`), so a later test run may replace them with newer captures.*

On the **life map**, each lucket has a circle for its condition and a square for the open day's action. Tapping a mark opens a color palette.
The **Assistant** is a chat with GPT, typed or dictated. The words themselves are explained in the [Context glossary](../01-context-and-domain-analysis/05-glossary.md).

## Where our code runs

```mermaid
flowchart TB
    owner(["Owner on a phone or desktop browser"])
    subgraph browser["Browser"]
        direction LR
        map["Life map page"]
        chat["Assistant page<br/>ChatKit widget"]
    end
    subgraph managed["Managed Firebase services"]
        direction LR
        auth["Authentication"]
        fs[("Cloud Firestore<br/>read-only to clients")]
        hosting["Hosting<br/>static files and /api/chatkit"]
    end
    run["Cloud Run: lifebuckets-chat<br/>Python chat server, one instance"]
    openai["OpenAI API"]
    owner --> map
    owner --> chat
    map -->|"sign in"| auth
    map -->|"reads own rows"| fs
    chat -->|"message and ID token"| hosting
    hosting --> run
    run -->|"verifies token"| auth
    run -->|"text or audio only"| openai
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class map,chat,run ours
```

*Figure 2: Blue boxes are LifeBuckets code: two pages of one React single-page app, and the chat server. The rest are managed services. Drawn from `app/`, `server/`, `firebase.json` and `firestore.rules` at commit `5737a9b`. The [Context system diagram](../01-context-and-domain-analysis/02-system-context.md) adds trust boundaries and environments.*

## Five choices that shape everything else

1. **No application server for the map.** The browser reads Firestore directly; security rules limit each user to their own documents. See the [life map data path](02-life-map-data-path.md).
2. **Clients never write to Firestore.** The rules deny every client write, so color edits stay on the device as unsent changes.
3. **Only the chat runs our own server code**: a small Python service that checks the Firebase ID token and calls OpenAI. See the [Assistant chat path](03-assistant-chat-path.md).
4. **The Assistant cannot see the life map.** The chat server has no Firestore access and sends OpenAI only conversation text or dictated audio.
5. **Chat state lives in one process.** Conversations stay in memory for 30 minutes, so the service runs as one instance at most. See [scaling and state](05-scaling-and-state.md).

Code shows all five at the baseline. Choices 1 and 5 match the September proposals; choice 2 departs from them, as [documented versus built](08-documented-versus-built.md) explains. Choices 3 and 4 arrived with Sprints 004 and 005.
