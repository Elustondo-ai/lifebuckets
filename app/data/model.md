# Map model

[Source: model.ts](model.ts) turns the server's tracker answer into the view the screens draw, with the daily cycle, and holds the shared color, date and page-choice helpers.

```mermaid
flowchart LR
    a["GET /api/tracker answer,<br/>a batch's answer or saved copy"] --> p["parseTracker"] --> d["TrackerData:<br/>rows, cycle, reflections"]
    d --> m["makeMapView"] --> v["MapView: cycle, and<br/>MapGroup → Bucket → sub-bucket MapRow"]
    v --> o["opening(view, localDay())"] --> s["new-day, day-closed, resume,<br/>day-left-open or planned-ahead"]
```

*Figure: Every answer is checked before it is shown, then nested by level in sheet order; the stored day and phase pick the page.*

## Types and functions

| Name | Contract |
| --- | --- |
| `colors`, `Color`, `CellColor` | The five colors, blue, green, white, yellow and red, plus `unknown` for any other cell value. |
| `phases`, `Phase`, `CyclePhase`, `measures`, `CheckIn`, `Cycle` | The cycle of UI model page 07: `phase` (`new-day`, `feel`, `plan`, `do` or `close`), `revision`, `changedAt`, `openedAt`, `lastClosedDay`, `closedAt`, and `checkIn`, null when no day is open. A check-in holds `energy`, `mood`, `stress` and `motivation`, each 0 to 10 or null when not set, and `note` (05's page 22). Sprint 009's moods are gone. |
| `TrackerRow`, `TrackerData`, `MAX_REFLECTION` | The server's shape: `{itemId, level, category, bucket, subBucket, name, status, actionStatusDay, currentFocus}` rows, `openDay` (`YYYY-MM-DD` or null), `cycle`, `readAt`, and `reflections`, the open day's text by Item ID, up to 1,000 characters each. |
| `parseTracker(value)` | Throws unless every field has the right type, level and color, and the cycle agrees with the open day: `new-day` exactly when no day is open, a check-in and reflections only while one is. A stored note of any length reads, such as one migrated from Sprint 009. A missing `reflections` reads as none. Used for server answers and the offline copy, so a copy with Sprint 009's check-in is refused. |
| `validCheckIn(value, storedNote)`, `MAX_NOTE` | What Feel's `next` may send: the four measures and a note of up to 280 characters, or a longer one only when it equals the stored note. |
| `makeMapView(data)` | Needs no reflections. `MapGroup = {category, buckets}`, each `Bucket` with its `subBuckets`, in sheet order, plus `cycle` as read. `actionAvailable` is true for every row while a day is open. Throws on duplicate Item IDs or a row without a parent. |
| `NOT_TODAY`, `ItemOutcome`, `choiceOf`, `dayCounts`, `stillToDoColor` | D5 (UI model page 20): a tracker's `outcomes` by Item ID, kept on a row only while its square is white; the choice a row shows (done, not today, still to do); the five counts, from the outcome and never from color (planned, done, under control, not today, to resolve); and Still to do's color, red or yellow back, else yellow. |
| `nextColor(color)` | One tap's color (GUI page 02): white → yellow → green → blue, red → yellow; null for blue and unknown, which send nothing. |
| `opening(view, today)` | UI model page 06's decision. No day open: `day-closed`, offering the day after Last closed day, when that day is today or later, else `new-day` for today. A day open: `resume` if it is today, `day-left-open` with `daysAgo` if earlier, `planned-ahead` if later. |
| `ColorEdit` | `{itemId, field, expected, color}`: what the screens pass to `setColor`, which queues it. |
| `validDay`, `displayDay`, `localDay(now)`, `addDays`, `daysBetween` | Calendar checks, "Tuesday, Dec 1" display, the device's own local date, and whole-day arithmetic on dates with no time zone. |
| `initialOf(displayName, email)` | The avatar's letter: the first letter or digit (after NFC normalization) of the trimmed display name, else of the email before "@", in upper case, one character; `''` if neither has one. |

## Legacy part

`Status`, `Row`, `Group`, `View` and `makeView(uid, profile, records)` are the old Firestore view. The map no longer uses them. They remain only because `local-colors.ts`, which this sprint was told to leave unchanged, and its test import them. 08's page 24 named the new view `makeView` and `Group`. The tracker view uses `makeMapView` and `MapGroup` so that the unchanged file still compiles. Remove both with `local-colors.ts`.

```ts
const view = makeMapView(parseTracker(await response.json()));
view.groups[0].buckets[0].subBuckets;   // sub-bucket rows of the first bucket
```

Tests: [model.test.md](model.test.md).
