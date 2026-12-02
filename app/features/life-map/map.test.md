# Life map unit tests

[Source: map.test.ts](map.test.ts) renders the map to static HTML with React's server renderer in Vitest, so the markup is checked without a browser.

| Case | Criterion |
| --- | --- |
| Labels for colors, unknown values and no open day | AC04 |
| The circle, square, code, name and Current Focus in order, and no text input | AC03 |
| A bucket's sub-buckets behind its own collapsed toggle | AC03 |
| No palette for an unknown value | AC04 |
| Squares disabled with no open day | AC06 |
| Every control disabled offline, with the load time | AC08 |
| The matrix counts buckets only, up to 10 | Page 24 |
| The link form names the address once, in numbered steps, and what sharing grants | AC01, AC16 |
| The avatar shows the given initial, or a plain circle without one | AC17 |

```mermaid
flowchart LR
    rows["Fixture TrackerRows"] --> mv["makeMapView"] --> r["renderToStaticMarkup(LifeMap)"] --> m["Markup assertions"]
```

*Figure: The same view builder as the app feeds the static render.*

Run with `npm run test:unit`. Interaction (clicks, dialogs, focus) is covered by the browser suites.
