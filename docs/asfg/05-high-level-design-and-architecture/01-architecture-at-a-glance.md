# LifeBuckets at a glance

LifeBuckets is a personal web application for looking after one's whole life as a map of categories and "luckets".
Its main user is the owner, who opens it in a phone or desktop browser; since Sprint 006 any signed-in Google user can link a tracker of their own, while the Assistant stays the owner's. It has two screens.

<p>
<img width="260" src="../../09-build-and-test/sprint-003-evidence/collapsed-420.png" alt="Life map on a 420-pixel phone viewport. The header shows LifeBuckets, the avatar P and the open day Wednesday, Sep 9. Seven collapsed category rows, A Life to G Fun, each show a small matrix of colored circles above colored squares. Footer notes say the server data was received, the session is not remembered, color changes save locally only, and the data is sample data.">
<img width="260" src="../../09-engineering/sprint-005/assistant-phone-dictation.png" alt="The Assistant on a 390-pixel phone viewport. A back link to the life map sits above the title Assistant, the subtitle Local test, simulated replies, and a New chat button. The chat area shows the greeting A little space to talk and a Say hello prompt above a message box with a microphone button and a notice that chats are temporary.">
</p>

*Figure 1: Left, the life map at 420 px, captured in local review with synthetic sample data for the Sprint 003 validation (`docs/09-build-and-test/sprint-003-validation.md` at commit `5737a9b`); the map now also shows an "Assistant" link, which this capture predates. Right, the Assistant at 390 px in local review with the simulated provider, recorded in `docs/09-engineering/sprint-005/validation.md` at commit `5737a9b`. The end-to-end tests write both images in place (`e2e/app.spec.ts`, `e2e/chatkit/assistant.spec.ts`), so a later test run may replace them with newer captures. Both captures predate the Sprint 006 tracker map.*

On the **life map**, each lucket has a circle for its condition and a square for the open day's action. Tapping a mark opens a color palette.
The **Assistant** is a chat with GPT, typed or dictated. The words themselves are explained in the [Context glossary](../01-context-and-domain-analysis/05-glossary.md).

## Where our code runs

```mermaid
flowchart TB
    user(["Signed-in user on a phone or desktop browser"])
    subgraph browser["Browser"]
        direction LR
        map["Life map page"]
        chat["Assistant page<br/>ChatKit widget"]
    end
    subgraph managed["Managed Google and Firebase services"]
        direction LR
        auth["Authentication"]
        hosting["Hosting<br/>static files, /api/chatkit, /api/tracker"]
        links[("Firestore database<br/>lifebuckets-links")]
        sheet[("The user's own<br/>tracker spreadsheet")]
    end
    run["Cloud Run: lifebuckets-chat<br/>Python: Assistant and tracker, one instance"]
    openai["OpenAI API"]
    user --> map & chat
    map -->|"sign in"| auth
    map & chat -->|"request and ID token"| hosting
    hosting --> run
    run -->|"verifies token"| auth
    run -->|"uid to sheet link"| links
    run -->|"Sheets and Drive APIs,<br/>as its runtime identity"| sheet
    run -->|"Assistant: text or audio only"| openai
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class map,chat,run ours
```

*Figure 2: Blue boxes are LifeBuckets code: two pages of one React single-page app, and one Python service. The rest are managed services. Drawn from `app/data/client.ts`, `server/`, `firebase.json` and `firestore.links.rules` at commit `2cf4df1`. The [Context system diagram](../01-context-and-domain-analysis/02-system-context.md) adds trust boundaries and environments.*

## Five choices that shape everything else

1. **Each user's life map lives in their own tracker sheet.** The server reads and writes it as its runtime identity, after checking the Firebase ID token and the sheet's owner; the browser never calls Google or Firestore for map data. See the [tracker sheet design](17-sprint-006-tracker-sheet-design.md).
2. **The server writes only after a fresh read under a per-sheet lock**: single color cells, the open day and Close day. A device that showed old data gets 409, and nothing merges.
3. **One Python service runs both the Assistant and the tracker routes**, each checking the ID token first. See the [Assistant chat path](03-assistant-chat-path.md).
4. **The Assistant cannot see the life map.** Its code sends OpenAI only conversation text or dictated audio and stays owner-only, though it runs under the identity that can open linked trackers.
5. **State lives in one process.** Chat history, rate limits and sheet locks are held in memory, so the service runs one instance at most. See [scaling and state](05-scaling-and-state.md).

Code shows all five at `2cf4df1` (9 December 2026). Hosted, release 1 runs them (`c272413`, merged into `main` at `4c5bcc3`), as [11's release record](../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) reports. Before Sprint 006 the browser read Firestore directly, with no server for the map; [page 02](02-life-map-data-path.md) keeps that record.
