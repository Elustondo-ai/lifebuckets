# Map model tests

[Source: model.test.ts](model.test.ts) runs in Vitest's Node environment with no network.

| Case | What it shows | Unit |
| --- | --- | --- |
| Business dates | Impossible dates refused; display independent of the device's time zone. | `validDay`, `displayDay` |
| Legacy view | The old Firestore view's rules still hold for `local-colors.ts`. | `makeView` |
| Nesting | Categories, buckets and sub-buckets in sheet order, with colors, unknown values and Current Focus. | `parseTracker`, `makeMapView` |
| Open day | With no open day, no square is editable. | `makeMapView` |
| Refusals | Bad colors, levels, dates, read times and rows, orphan rows and duplicates throw. | `parseTracker`, `makeMapView` |
| Cycle | The answer's cycle reaches the view unchanged. A wrong phase, a phase that disagrees with the open day, a bad revision, time or last closed day, a missing cycle, a measure out of 0 to 10 or not whole, a missing measure and Sprint 009's moods throw. A long migrated note reads. | `parseTracker` |
| Reflections | The open day's text by Item ID; none when the field is missing; none, and nothing else allowed, without a day. | `parseTracker` |
| Feel's answers | All unset, all set, or a note alone pass; 11, −1, 2.5, a 281-character note, a missing measure or moods fail; a longer note passes only unchanged from the tracker. | `validCheckIn` |
| Outcomes | Read by Item ID, kept only on a white square, bad ones refused, none without a day. | `parseTracker`, `makeMapView` |
| Choices and counts | One choice per row; the five counts from the outcome; Still to do's color. | `choiceOf`, `dayCounts`, `stillToDoColor` |
| GS-03 | Blank and 0 step to yellow, −1 to green, 1 to blue, −2 to yellow; 2 (blue) and `x` (unknown) send nothing. | `nextColor` |
| Page on load | UI model page 06's eight worked cases, and a day planned ahead and closed early. | `opening` |
| Day arithmetic | Month and year ends, and days between dates, in a far-east time zone. | `addDays`, `daysBetween` |
| Local date | At 03:00 UTC, Toronto opens the previous date and Kiritimati the same date. | `localDay` |
| Avatar initial | A plain name, accented names (composed and decomposed), a name starting with punctuation, a digit, the email fallback, no letter or digit, and one character at most. | `initialOf` |

```mermaid
flowchart LR
    f["Fixture rows r(...)"] --> p["parseTracker"] --> m["makeMapView"] --> e["expect"]
```

*Figure: Small fixture rows go through the same checks as server answers.*

Run with `npm run test:unit`.
