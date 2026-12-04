# Map model tests

[Source: model.test.ts](model.test.ts) runs in Vitest's Node environment with no network.

| Case | What it shows | Unit |
| --- | --- | --- |
| Business dates | Impossible dates refused; display independent of the device's time zone. | `validDay`, `displayDay` |
| Legacy view | The old Firestore view's rules still hold for `local-colors.ts`. | `makeView` |
| Nesting | Categories, buckets and sub-buckets in sheet order, with colors, unknown values and Current Focus. | `parseTracker`, `makeMapView` |
| Open day | With no open day, no square is editable. | `makeMapView` |
| Refusals | Bad colors, levels, dates, read times and rows, orphan rows and duplicates throw. | `parseTracker`, `makeMapView` |
| Local date | At 03:00 UTC, Toronto opens the previous date and Kiritimati the same date. | `localDay` |
| Avatar initial | A plain name, accented names (composed and decomposed), a name starting with punctuation, a digit, the email fallback, no letter or digit, and one character at most. | `initialOf` |

```mermaid
flowchart LR
    f["Fixture rows r(...)"] --> p["parseTracker"] --> m["makeMapView"] --> e["expect"]
```

*Figure: Small fixture rows go through the same checks as server answers.*

Run with `npm run test:unit`.
