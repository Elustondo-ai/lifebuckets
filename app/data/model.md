# Map model

[Source: model.ts](model.ts) turns the server's tracker answer into the view the screens draw, with the daily cycle, and holds the shared color, date and page-choice helpers.

```mermaid
flowchart LR
    a["GET /api/tracker answer<br/>or saved copy"] --> p["parseTracker"] --> d["TrackerData:<br/>rows and cycle"]
    d --> m["makeMapView"] --> v["MapView: cycle, and<br/>MapGroup → Bucket → sub-bucket MapRow"]
    v --> o["opening(view, localDay())"] --> s["new-day, day-closed, resume,<br/>day-left-open or planned-ahead"]
```

*Figure: Every answer is checked before it is shown, then nested by level in sheet order; the stored day and phase pick the page.*

## Types and functions

| Name | Contract |
| --- | --- |
| `colors`, `Color`, `CellColor` | The five colors, blue, green, white, yellow and red, plus `unknown` for any other cell value. |
| `phases`, `Phase`, `CyclePhase`, `moods`, `CheckIn`, `Cycle` | The cycle of UI model page 07: `phase` (`new-day`, `feel`, `plan`, `do` or `close`), `revision`, `changedAt`, `openedAt`, `lastClosedDay`, `closedAt`, and `checkIn` (energy 1 to 5, the six mood labels, a note of up to 280 characters), which is null when no day is open. |
| `TrackerRow`, `TrackerData` | The server's shape: `{itemId, level, category, bucket, subBucket, name, status, actionStatusDay, currentFocus}` rows, `openDay` (`YYYY-MM-DD` or null), `cycle` and `readAt`. |
| `parseTracker(value)`, `validCheckIn(value)` | Throws unless every field has the right type, level and color, and the cycle agrees with the open day: `new-day` exactly when no day is open, a check-in only while one is. Used for server answers and the offline copy, so a copy saved before the cycle is refused. |
| `makeMapView(data)` | `MapGroup = {category, buckets}`, each `Bucket` with its `subBuckets`, in sheet order, plus `cycle` as read. `actionAvailable` is true for every row while a day is open. Throws on duplicate Item IDs or a row without a parent. |
| `nextColor(color)` | One tap's color (GUI page 02): white → yellow → green → blue, red → yellow; null for blue and unknown, which send nothing. |
| `opening(view, today)` | UI model page 06's decision. No day open: `day-closed`, offering the day after Last closed day, when that day is today or later, else `new-day` for today. A day open: `resume` if it is today, `day-left-open` with `daysAgo` if earlier, `planned-ahead` if later. |
| `ColorEdit` | `{itemId, field, expected, color}`: what `setColor` posts. |
| `validDay`, `displayDay`, `localDay(now)`, `addDays`, `daysBetween` | Calendar checks, "Tuesday, Dec 1" display, the device's own local date, and whole-day arithmetic on dates with no time zone. |
| `initialOf(displayName, email)` | The avatar's letter: the first letter or digit (after NFC normalization) of the trimmed display name, else of the email before "@", in upper case, one character; `''` if neither has one. |

## Legacy part

`Status`, `Row`, `Group`, `View` and `makeView(uid, profile, records)` are the old Firestore view. The map no longer uses them. They remain only because `local-colors.ts`, which this sprint was told to leave unchanged, and its test import them. 08's page 24 named the new view `makeView` and `Group`. The tracker view uses `makeMapView` and `MapGroup` so that the unchanged file still compiles. Remove both with `local-colors.ts`.

```ts
const view = makeMapView(parseTracker(await response.json()));
view.groups[0].buckets[0].subBuckets;   // sub-bucket rows of the first bucket
```

Tests: [model.test.md](model.test.md).
