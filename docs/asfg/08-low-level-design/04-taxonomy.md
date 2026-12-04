# The level-one taxonomy file

LifeBuckets organizes life into seven categories and 49 luckets. Their codes, names and display order are defined in one data file, [taxonomy.json](../../08-low-level-design/taxonomy.json), which scripts and tests read directly.
This page explains the file's shape and who reads it. The file itself stays where it is and is not copied here, because code depends on its location.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 240}}}%%
flowchart TB
    seed["seed.mjs<br/>fixture owners"] -->|reads| missing
    init["initialize-owner.mjs<br/>real owner"] -->|reads| missing
    e2e["app.spec.ts<br/>checks codes and names"] -->|reads| missing
    missing["Folder the code reads:<br/>08-specifications-as-code<br/>does not exist"] -. "the file is actually in" .-> file["Folder that exists:<br/>08-low-level-design<br/>holds taxonomy.json"]
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class missing broken
    class file ok
```

*Figure: The three readers (`scripts/fixtures/seed.mjs`, `scripts/production/initialize-owner.mjs`, `e2e/app.spec.ts`) open `docs/08-specifications-as-code/taxonomy.json`, a folder that does not exist in this repository, so each would fail before reading any data. Checked by reading the code on 30 November 2026; nothing was run.*

## Shape

The file is a JSON object with `specificationVersion` (1), `status` ("proposed"), a `scope` note, a `source` reference to the owner's external tracker document, and a `categories` array.
Each category has a `code`, a `name` and a `luckets` array; each lucket has only a `code` and a `name`. Array order is display order.

| Category | Luckets | Codes |
| --- | --- | --- |
| A Life | 9 | A0–A8 |
| B Things | 9 | B1–B9 |
| C Work | 8 | C1–C8 |
| D Friends | 4 | D1–D4 |
| E Muse | 8 | E1–E8 |
| F Beyond | 9 | F1–F9 |
| G Fun | 2 | G1–G2 |

## What the file is and is not

- It is a name-and-code specification for level one only. It holds no colors, dates, descriptions or deeper levels.
- It is not seed data or a tracker export. The seed script turns it into 56 synthetic rows for each non-empty fixture owner; the owner set-up script turns it into the real owner's 56 rows with blank colors.
- `initialize-owner.mjs` refuses to run unless the file has exactly 7 categories and 49 luckets, so the counts are part of its contract.
- Each category becomes a row with `itemId` = code and `category` = "code — name"; each lucket's `bucket` is "code name", for example "C1 Work-Plan". See the [data contract](05-data-contract.md).

## Open problem and a proposed home

The readers' path must be fixed before the end-to-end suite or owner set-up can run, and the file cannot leave `docs/` with the rest of the old folders until then.
**Proposed:** because code reads it, treat it as application data, not documentation. Under a sprint, 09 Build and Test moves it beside its readers, for example `app/data/taxonomy.json` with a Markdown companion, and points all three readers there in the same change. This page then links to the new path.
Deeper hierarchy levels and the exact mapping to the owner's tracker remain open decision OD-11.
