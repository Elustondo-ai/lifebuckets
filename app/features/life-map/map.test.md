# Life map unit tests

[Source: map.test.ts](map.test.ts) renders the map to static HTML with React's server renderer in Vitest, so the markup is checked without a browser.

| Case | Criterion |
| --- | --- |
| Labels for colors, unknown values and no open day | S006-AC04 |
| Each mark's name: its color and the one a tap asks for; a blue square is done, a blue circle only blue | S009-AC06 |
| The circle, square, code, name and Current Focus in order, and no text input | S006-AC03 |
| A hidden "More colors" button after every mark | S009-AC06 |
| A bucket's sub-buckets behind its own collapsed toggle | S006-AC03, S009-AC07 |
| An unknown value sends nothing and opens no palette | S006-AC04, S009-AC06 |
| Squares disabled with no open day; every mark read-only offline | S009-AC11 |
| An empty Daily tab | Page 24 |
| The strip counts buckets only, up to 10 | Page 24 |
| The link form names the address once, in numbered steps, and what sharing grants | S006-AC01, AC16 |
| The avatar shows the given initial, or a plain circle without one | S006-AC17 |

```mermaid
flowchart LR
    rows["Fixture TrackerRows + a cycle"] --> mv["makeMapView"] --> r["renderToStaticMarkup(LifeMap)"] --> m["Markup assertions"]
```

*Figure: The same view builder as the app feeds the static render.*

Run with `npm run test:unit`. Taps, long presses, the palette, focus and 44 px sizes are covered by the browser suites (GS-01 to GS-07).
