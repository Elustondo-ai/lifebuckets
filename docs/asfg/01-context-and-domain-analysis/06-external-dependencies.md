# External dependencies

LifeBuckets is a small codebase of about 2,500 lines across app, server, scripts and tests, standing on a few large platforms. Most behavior that matters for privacy and availability lives in Firebase, Cloud Run and OpenAI, not in our own code.

```mermaid
flowchart TB
    subgraph dev["Build, test and release tools"]
        direction LR
        build["Vite 8.3.0, TypeScript 7.0.2,<br/>Tailwind 4.3.3"]
        test["Vitest 5.0.0, Playwright 1.63.0,<br/>pytest 9.1.1"]
        emu["firebase-tools 15.30.0<br/>emulators need Java 21"]
        rel["gcloud CLI,<br/>Node 24 for hosted builds"]
    end
    subgraph browser["Runs in the browser"]
        direction LR
        react["React 19.3.0<br/>React Router 8.3.1, SPA mode"]
        fbweb["Firebase web SDK 12.19.0"]
        ckr["@openai/chatkit-react 1.6.1"]
        ckjs["chatkit.js from OpenAI CDN<br/>unpinned"]
    end
    subgraph server["Runs in the chat container"]
        direction LR
        py["Python 3.14.6 slim<br/>pinned digest"]
        api["FastAPI 0.141.1<br/>uvicorn 0.52.4"]
        ckp["openai-chatkit 1.6.5<br/>openai 3.13.0"]
        fba["firebase-admin 7.5.0<br/>google-auth 2.58.0"]
    end
    subgraph cloud["Managed services"]
        direction LR
        fb["Firebase Hosting, Auth, Firestore;<br/>Google Sheets and Drive APIs"]
        gcp["Cloud Run, Cloud Build,<br/>Artifact Registry, Secret Manager"]
        oai["OpenAI Responses and<br/>transcription APIs"]
    end
    build --> react
    ckr --> ckjs
    ckjs --> api
    api --> ckp
    fbweb --> fb
    fba --> fb
    ckp --> oai
    py --> gcp
    emu -.->|"local stand-in"| fb
    rel --> gcp
```

*Figure: Dependencies grouped by where they run. Versions are the exact pins in [`package.json`](../../../package.json), [`server/pyproject.toml`](../../../server/pyproject.toml) and [`server/Dockerfile`](../../../server/Dockerfile).*

## Points worth knowing

- **Versions are pinned exactly.** Lockfiles exist for both languages. Node must be at least 22.12 and below 25; the hosted release step insists on Node 24. Python must be at least 3.12 and below 3.15.
- **One browser dependency is not pinned.** `chatkit.js` loads at runtime from `cdn.platform.openai.com`, so OpenAI can change the chat widget without a LifeBuckets release. The widget also needs a domain key registered with OpenAI (`VITE_CHATKIT_DOMAIN_KEY`).
- **The production image installs test tools.** [`server/requirements.lock`](../../../server/requirements.lock) includes `pytest` and `pytest-asyncio`, and the Dockerfile installs the whole file. The lock also brings in `openai-agents` and `mcp` as transitive packages.
- **Tailwind is loaded but barely used.** `base.css` imports Tailwind, but the components use hand-written CSS classes. `isbot` is declared but never imported by application code.
- **Models are fixed in code.** Production requires `gpt-4.1-mini` for chat, and transcription always uses `gpt-4o-mini-transcribe`.
- **Paid usage.** OpenAI calls cost money. The live browser check `e2e/chatkit/live-check.mjs` is labeled as a paid, opt-in run.
