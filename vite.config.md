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
