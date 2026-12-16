# Vite configuration

[Source: vite.config.ts](vite.config.ts) configures the React Router and Tailwind plugins, and the development server's proxies.

| Path | Goes to | Why |
| --- | --- | --- |
| `/api/chatkit` | `http://127.0.0.1:8001` | The Assistant, served by the local Python process. |
| `/api/tracker` | `http://127.0.0.1:8001` | The tracker routes, served by the same process. |

```mermaid
flowchart LR
    b["Browser on npm run dev"] --> v["Vite dev server"] -->|"/api/chatkit, /api/tracker"| p["Python server :8001"]
```

*Figure: In development the browser stays same-origin; Vite forwards both API paths unchanged.*

The proxy keeps the original `Host` (`changeOrigin: false`). Hosted builds do not use it; Firebase Hosting's rewrites in `firebase.json` send the same paths to Cloud Run. Start the Python server with `npm run chat:server` before `npm run dev`.

**`public/` is published as is.** Everything in `public/` is copied to `build/client` and served by Hosting ahead of its `**` rewrite. SPRINT-013 phase 1 adds `public/proof-callback.html`, the proof client's only redirect (05's ADR-15): it loads nothing from other sites, sends no referrer, removes the code from the address at once, posts `{code, state}` to `/api/proof/callback`, and then goes to `/proof?proof=<outcome>`. No code reaches a request log. `public/drive-callback.html` does the same for the app's own Connect in SPRINT-013's flow: it posts to `/api/drive/callback` and goes to `/?drive=<outcome>`.
