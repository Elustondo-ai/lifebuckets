# Client tests

[Source: client.test.ts](client.test.ts) imports client.ts in Vitest's Node environment, with no Firebase sign-in, and checks its pure helpers. The sign-in, registration, local mode and Drive flows are the browser journeys' (T8).

```mermaid
flowchart LR
    q["queue entries"] --> f["fromFor, beforeDone"] --> e["expect"]
    v["makeMapView"] --> s["shownRow"] --> e
```

*Figure: The helpers that decide what a tap sends, checked on fixtures.*

| Case | What it shows | Spec |
| --- | --- | --- |
| Account name | The display name, or empty; never the email, even as a display name. | S006-AC17 |
| Import | The store starts signed out; importing does nothing else. | — |
| Rows | Any row as shown, with its outcome. | UI model 20 |
| From | A merge's `from`; another field or a later tap starts from the value shown. | UI model 20 |
| Close copy | T4's `{id, name}` read as the copy; anything else is none. | UI model 17 |
| Still to do after Done | The color before Done while queued, else yellow. | UI model 20 |

Run with `npm run test:unit`.

**Codex's review (17 Dec).** Written to fail first: `expectedMismatch` accepts the color a row shows now, queued changes included, and refuses any other, for the square and the circle alike (finding C).
