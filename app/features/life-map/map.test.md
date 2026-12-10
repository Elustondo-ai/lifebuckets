# Life map tests

[Source: map.test.ts](map.test.ts) renders the tree and its parts in Vitest's Node environment, with fixture rows whose names repeat their code ("A1-Mind").

```mermaid
flowchart LR
    f["Fixture rows"] --> r["renderToStaticMarkup(LifeMap)"] --> e["expect: order,<br/>names, toggles"]
```

*Figure: The markup is checked against GUI pages 02, 13 and 23.*

| Case | What it shows |
| --- | --- |
| Labels | Colors, unknown values and no day open read distinctly. |
| Mark names | The meaning words, the next color, "blue, done", "blue, best condition" and ", not yet saved". |
| Row order | Circle, square, code, name without its code (a button), the children toggle, Current Focus. |
| Palette | Every mark has its hidden "More colors" button. |
| Toggle | "▸ 1" collapses the sub-buckets, which stay in the page, hidden. |
| From A to G | The category the user came from starts open; the waiting dot and a refusal show. |
| Unknown, no day, read-only | Nothing to send, squares disabled, every mark `aria-disabled` outside Plan. |
| Empty, many buckets, link form, avatar | The empty message, the "More than 10" strip, the numbered link steps, the initial. |

Run with `npm run test:unit`.
