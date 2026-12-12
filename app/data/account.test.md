# Closing an account tests

[Source: account.test.ts](account.test.ts) reads the ZIP back with its own small reader, checking every CRC and the central directory, in Vitest's Node environment.

```mermaid
flowchart LR
    w["trackerWorkbook"] --> x["xlsx → zip"] --> u["unzip in the test"] --> e["expect: files, XML, rows"]
```

*Figure: The bytes are checked as a ZIP reader would, then the sheets' XML.*

| Case | What it shows | Spec |
| --- | --- | --- |
| ZIP | CRC-32's check value; two files read back. | UI model 19 |
| Columns | A to Z, AA, AZ, BA, ZZ, AAA. | — |
| Workbook | Three tabs; color numbers; reflections, outcomes and the color before; History with Note, Outcome and the check-in row; escaped text in the XML. | AC12 |
| Close steps | Start (`expiresIn`), then confirm with the challenge and CLOSE (`closed`, `hadGrant`). | AC11 |
| Refusals | Each code passed on, `confirmation_invalid` and offline included; a 200 without `closed` is refused. | AC11 |

Run with `npm run test:unit`.
