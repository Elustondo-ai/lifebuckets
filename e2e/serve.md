# Review server

[Source: serve.mjs](serve.mjs) serves the built app from `build/client` on `http://127.0.0.1:4173` for local review and the browser suites, and forwards the API paths to the local Python process.

```mermaid
flowchart LR
    b["Browser"] --> s["serve.mjs :4173"]
    s -->|"/, /assistant, assets"| f["build/client files"]
    s -->|"every /api path"| p["Python server :8001"]
```

*Figure: Static files from the build, API calls to the Python process.*

| Request | Answer |
| --- | --- |
| `/api` or any path under it | Piped to `127.0.0.1:8001` unchanged, with `Cache-Control: no-store`, as Hosting's `/api/**` rewrite sends it to Cloud Run: the Assistant, the tracker, and SPRINT-012's `/api/registration`, `/api/register`, `/api/drive/…` and `/api/account/…`. Google's callback and the simulated consent page answer with a redirect, which passes through. If the process is not running: 503 JSON with an `error` and no `code`, which the app treats as an unreachable server. |
| `/` or `/assistant` | `index.html`. |
| Another file under `build/client` | That file, `Cache-Control: no-cache`. |
| A path outside the build folder | 403. |

It takes no arguments and prints `Review: http://127.0.0.1:4173`. `npm run preview` starts it; [inside.mjs](inside.md) starts it for the gate.
