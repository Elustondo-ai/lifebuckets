# Offline shell generator

[Source: build-shell.mjs](build-shell.mjs) runs after `react-router build` (both `npm run build` and `build:production`). It stamps `build/client/index.html` with the release version and writes the service worker `build/client/sw.js`. Specification: 08's page 27, fix 5.

```mermaid
flowchart LR
    b["build/client:<br/>index.html, assets/*.js|css"] --> v["version = sha256(index.html without<br/>its old tag + asset list), 16 hex"]
    v --> m["index.html: one meta lifebuckets-shell"]
    v --> sw["sw.js: cache lifebuckets-shell-version"]
```

*Figure: One version names both the page and its worker. Rerunning on an unchanged build gives the same version and one tag.*

## The worker

| Event | Behavior |
| --- | --- |
| `install` | Caches `/`, `/index.html` and every JS and CSS asset (revalidating), then `skipWaiting()`, so no tab has to close. |
| `activate` | Records the current and previous shell caches in the `lifebuckets-state` cache, deletes older shell caches, and claims open tabs. With no record yet (the first update from the old worker) it keeps the existing shell cache as the previous one. |
| `fetch` `/`, `/index.html` | The network first, with `cache: "no-cache"`; this release's cached shell on an error, a non-OK or redirected answer, or after 3 seconds. |
| `fetch` `/assets/*` | Any shell cache, this release's first, else the network, so a tab on the previous release keeps finding its files. |
| `message` `{type: "version"}` | Answers `{type: "version", version}` on the given port. |

`/api/` requests, other origins and non-GET requests pass through untouched. The release that ships this generator still updates through the old cache-first worker once. Tests: [app.spec.md](app.spec.md).
