# Map model

[Source: model.ts](model.ts) turns the server's tracker answer into the nested view the life map draws, and holds the shared color and date helpers.

```mermaid
flowchart LR
    a["GET /api/tracker answer<br/>or saved copy"] --> p["parseTracker"] --> d["TrackerData"]
    d --> m["makeMapView"] --> v["MapView: MapGroup → Bucket → sub-bucket MapRow"]
```

*Figure: Every answer is checked before it is shown, then nested by level in sheet order.*

## Types and functions

| Name | Contract |
| --- | --- |
| `colors`, `Color`, `CellColor` | The five colors, blue, green, white, yellow and red, plus `unknown` for any other cell value. |
| `TrackerRow`, `TrackerData` | The server's shape: `{itemId, level, category, bucket, subBucket, name, status, actionStatusDay, currentFocus}` rows, `openDay` (`YYYY-MM-DD` or null) and `readAt`. |
| `parseTracker(value)` | Throws unless every field has the right type, level and color. It is used for server answers and the offline copy. |
| `makeMapView(data)` | `MapGroup = {category, buckets}`, each `Bucket` with its `subBuckets`, in sheet order. `actionAvailable` is true for every row while a day is open. Throws on duplicate Item IDs or a row without a parent. |
| `ColorEdit` | `{itemId, field, expected, color}`: what `setColor` posts. |
| `validDay`, `displayDay`, `localDay(now)` | Calendar checks, "Tuesday, Dec 1" display, and the device's own local date for opening a day. |
| `initialOf(displayName, email)` | The avatar's letter: the first letter or digit (after NFC normalization) of the trimmed display name, else of the email before "@", in upper case, one character; `''` if neither has one. |

## Legacy part

`Status`, `Row`, `Group`, `View` and `makeView(uid, profile, records)` are the old Firestore view. The map no longer uses them. They remain only because `local-colors.ts`, which this sprint was told to leave unchanged, and its test import them. 08's page 24 named the new view `makeView` and `Group`. The tracker view uses `makeMapView` and `MapGroup` so that the unchanged file still compiles. Remove both with `local-colors.ts`.

```ts
const view = makeMapView(parseTracker(await response.json()));
view.groups[0].buckets[0].subBuckets;   // sub-bucket rows of the first bucket
```

Tests: [model.test.md](model.test.md).
