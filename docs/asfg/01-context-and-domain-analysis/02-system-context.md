# System context

LifeBuckets is a browser application backed by Google's Firebase services and a small Python service, which reads and writes each user's own Google Sheets tracker and talks to OpenAI for the Assistant. The diagram shows the personal production arrangement as the code and deployment scripts define it at `2cf4df1` on `dev` (corrected on 8 December 2026).

```mermaid
flowchart TB
    owner(["User on a phone or desktop browser"])
    subgraph device["Browser on the user's device"]
        direction LR
        map["Life map<br/>React single-page app"]
        chat["Assistant<br/>ChatKit widget"]
        store[("localStorage: offline copy<br/>of the tracker, trusted only")]
    end
    subgraph gcp["Google Cloud project lifebuckets-bd43d"]
        direction LR
        auth["Firebase Authentication<br/>Google sign-in"]
        hosting["Firebase Hosting<br/>app, /api/tracker and<br/>/api/chatkit proxy"]
        run["Cloud Run: lifebuckets-chat<br/>tracker and chat, one instance"]
        links[("Firestore lifebuckets-links<br/>account to sheet, server only")]
        secret["Secret Manager<br/>OpenAI key"]
    end
    sheet[("The user's own tracker in Google Sheets<br/>Daily and LifeBuckets tabs")]
    openai["OpenAI<br/>chatkit.js CDN, gpt-4.1-mini,<br/>gpt-4o-mini-transcribe"]
    owner --> map & chat
    map --> store
    map -->|"sign in"| auth
    map -->|"ID token"| hosting
    chat -->|"ID token and message"| hosting
    chat -->|"loads widget script"| openai
    hosting --> run
    run -->|"verify ID token"| auth
    run --> links
    run -->|"Sheets and Drive APIs, one cell<br/>per write, as its runtime identity"| sheet
    secret -.->|"injected at start"| run
    run -->|"conversation text or audio only"| openai
```

*Figure: Production context drawn from `firebase.json`, `app/data/client.ts`, `server/` and `scripts/chatkit/deploy.py`. Solid arrows show calls; the dotted arrow shows secret injection.*

## Boundaries that matter

- **The browser never reaches the life-map data directly.** It sends a Firebase ID token to `/api/tracker`. The server finds the user's sheet from the verified account alone, and after linking the browser never names a sheet, tab or cell ([`server/tracker.md`](../../../server/tracker.md)).
- **One server identity reaches every linked tracker.** Users share their tracker with it as Editor, and every request re-checks who owns the sheet, so unsharing ends access. Links are kept in a separate database, `lifebuckets-links`, which browsers cannot reach ([`firestore.links.md`](../../../firestore.links.md)).
- **The September copy is left alone.** The default Firestore database still holds the rows created on 11 September, readable only by their owner ([`firestore.rules`](../../../firestore.rules)). Nothing reads or changes them now.
- **The chat crosses into the same server.** Hosting forwards `/api/chatkit` to Cloud Run in `northamerica-northeast1`. The server accepts a chat request only with a valid Firebase ID token, and in production only from the configured owner.
- **OpenAI receives conversation text, and audio when dictating.** It receives no identities, tokens or tracker data ([`server/provider.py`](../../../server/provider.py)). The widget script itself loads at runtime from OpenAI's CDN.

## Environments in the code

| Aspect | Local review | Personal production |
| --- | --- | --- |
| Firebase project | `demo-lifebuckets` on loopback emulators: Auth on 9099, Firestore on 8080 | `lifebuckets-bd43d`; the documents report the Montréal region |
| Tracker | Simulated in-memory spreadsheets, one per synthetic account | Real Sheets and Drive, called as the runtime identity |
| Sign-in | Email and password; synthetic `@example.test` accounts | Google sign-in by default; the tracker accepts only a verified Google email |
| Chat server | `127.0.0.1:8001`, simulated or OpenAI provider | Cloud Run, OpenAI provider and `gpt-4.1-mini` only |

The code makes it hard to mix them. A local build refuses any host other than `localhost` or `127.0.0.1`, and a hosted build requires an approved project and auth domain. Production refuses emulators and the simulated tracker, and only production may call real Google ([`app/data/config.ts`](../../../app/data/config.ts), [`server/app.py`](../../../server/app.py)). Sprint 007 added a second hosted project, `lifebuckets-dev` (build target `hosted-dev`), for manual testing. 11's pages describe it; it was not re-checked here.
