# System context

LifeBuckets is a browser application backed by Google's Firebase services, plus a small Python chat service that talks to OpenAI.
The diagram shows the personal production arrangement as the code and deployment scripts define it.

```mermaid
flowchart TB
    owner(["Owner on a phone or desktop browser"])
    subgraph device["Browser on the owner's device"]
        direction LR
        map["Life map<br/>React single-page app"]
        chat["Assistant<br/>ChatKit widget"]
        store[("localStorage: unsent color edits<br/>IndexedDB: Firestore cache")]
    end
    subgraph gcp["Google Cloud project lifebuckets-bd43d"]
        direction LR
        auth["Firebase Authentication<br/>Google sign-in"]
        fs[("Cloud Firestore<br/>users and luckets<br/>read-only for clients")]
        hosting["Firebase Hosting<br/>app and /api/chatkit proxy"]
        run["Cloud Run: lifebuckets-chat<br/>Python, one instance at most"]
        secret["Secret Manager<br/>OpenAI key"]
    end
    subgraph ext["OpenAI"]
        direction LR
        cdn["CDN: chatkit.js"]
        openai["API: gpt-4.1-mini,<br/>gpt-4o-mini-transcribe"]
    end
    owner --> map
    owner --> chat
    map --> store
    map -->|"sign in"| auth
    map -->|"owner-scoped reads"| fs
    chat -->|"ID token and message"| hosting
    chat -->|"loads widget script"| cdn
    hosting --> run
    run -->|"verify ID token"| auth
    secret -.->|"injected at start"| run
    run -->|"conversation text or audio only"| openai
```

*Figure: Production context drawn from `firebase.json`, `app/data/client.ts`, `server/` and `scripts/chatkit/deploy.py`. Solid arrows show calls; the dotted arrow shows secret injection.*

## Boundaries that matter

- **The browser reads personal data directly from Firestore** with the Firebase web SDK. There is no application server between the map and the database ([`firestore.rules`](../../../firestore.rules)).
- **Only the chat crosses into our own server code.** Hosting forwards `/api/chatkit` to Cloud Run in `northamerica-northeast1`. The server accepts a request only with a valid Firebase ID token and, in production, only from the configured owner.
- **OpenAI receives conversation text, and audio when dictating.** It receives no identities, tokens or life-map data ([`server/provider.py`](../../../server/provider.py)). The widget script itself loads at runtime from OpenAI's CDN.

## Two environments in the code

| Aspect | Local review | Personal production |
| --- | --- | --- |
| Firebase project | `demo-lifebuckets` on loopback emulators: Auth on 9099, Firestore on 8080 | `lifebuckets-bd43d`; the documents report the Montréal region |
| Sign-in | Email and password; synthetic `@example.test` accounts | Google popup by default; email and password also supported |
| App address | `127.0.0.1:4173` (`e2e/serve.mjs`) or the Vite dev server | `https://lifebuckets-bd43d.web.app` (reported) |
| Chat server | `127.0.0.1:8001`, simulated or OpenAI provider | Cloud Run, OpenAI provider and `gpt-4.1-mini` only |

The code makes it hard to mix the two. A local build refuses any host other than `localhost` or `127.0.0.1`. A production build requires the exact project and auth domain. The production server refuses emulator variables ([`app/data/config.ts`](../../../app/data/config.ts), [`server/app.py`](../../../server/app.py)).
