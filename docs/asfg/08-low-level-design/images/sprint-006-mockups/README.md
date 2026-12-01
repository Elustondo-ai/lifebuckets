# Sprint 006 tracker: mockups at phone width

These seven mockups show Pablo what the hosted Sprint 006 tracker app will look like on a phone, 390 px wide. They are not screenshots of the hosted app. ASFG-08 ran the components 09 built in commit `14558e7` in Chrome: `LifeMap.tsx`, `ColorPicker.tsx`, `map.css` and `home.tsx`. A stand-in for `client.ts` supplied the states and sample data. So the labels, messages and layout come from the code.
**Status.** ASFG-08 made these on 1 December 2026 at 00 Governance's request. Nobody has reviewed them. Each image carries an amber "Mockup" banner and short notes.

**Sample content.** The categories and buckets are the real names from the [taxonomy](../../../../08-low-level-design/taxonomy.json). The sub-buckets A21 Fasting, A22 Walk, A23 Yoga, A34 Family and B26 EmployInsurance, and the Current Focus "Martin, Flor", are rows 00 Governance named from Pablo's Daily tab. The colors are samples. The tracker values map to 2 blue, 1 green, 0 or blank white, −1 yellow and −2 red. The service-account address and the pasted link are placeholders, so no project ID or sheet ID appears.

| Mockup | Screen | What it shows |
| --- | --- | --- |
| <a href="1-first-visit.png"><img src="1-first-visit.png" width="110" alt="Link your tracker panel: the server's message, the two steps to share as Editor and paste the link, an empty link field and a Link button."></a> | [1 · First visit](1-first-visit.png) | No tracker is linked yet. The share instructions say sharing gives edit access; below them is the paste-link form. |
| <a href="2-linked-map.png"><img src="2-linked-map.png" width="110" alt="Map headed Tuesday, Dec 1, with categories A Life to G Fun collapsed, each with a small matrix of circles over squares."></a> | [2 · Linked map](2-linked-map.png) | The open day in the header, the seven categories collapsed with their matrices, and the footer saying when the tracker was loaded. |
| <a href="3-bucket-expanded.png"><img src="3-bucket-expanded.png" width="110" alt="A Life open, with A2 Body showing A21 Fasting, A22 Walk and A23 Yoga, and A3 We showing A34 Family with Current Focus Martin, Flor."></a> | [3 · Buckets open](3-bucket-expanded.png) | Each row shows its circle, square, code, name and Current Focus. Buckets open and close their sub-buckets. |
| <a href="4-color-picker.png"><img src="4-color-picker.png" width="110" alt="Status picker for EmployInsurance listing Blue, Green, White, Yellow ticked, and Red, with a Cancel button."></a> | [4 · Color picker](4-color-picker.png) | The Status picker open on B26 EmployInsurance. A choice is written to the tracker before the map changes. |
| <a href="5-close-day-confirm.png"><img src="5-close-day-confirm.png" width="110" alt="Account menu open and a confirmation asking to close Tuesday, Dec 1, saying it erases today's action colors and the Day column."></a> | [5 · Close day](5-close-day-confirm.png) | The confirmation, which says closing erases today's action colors and the Day column, and that they are not saved. |
| <a href="6-offline-read-only.png"><img src="6-offline-read-only.png" width="110" alt="Map with an Offline, loaded Dec 1, 2026, 9:14 AM, read-only notice and dimmed circles and squares."></a> | [6 · Offline](6-offline-read-only.png) | The copy saved on a trusted device, with the time it was loaded. The map is read-only. |
| <a href="7-link-refused.png"><img src="7-link-refused.png" width="110" alt="Link form with a pasted link and a red message saying LifeBuckets could not link that spreadsheet."></a> | [7 · Refused link](7-link-refused.png) | Someone else's sheet, or one not yet shared, gets the same refusal. Any earlier link is kept. |

## Where the code differs

None of the seven screens differs from 08's specs, [pages 23 to 26](../../23-sprint-006-tracker-specs.md). Several things differ from 03's [concept mockup](../../../03-system-model-and-use-cases/images/tracker-map-mockup.svg), or are worth noticing in the code:

- **Linking.** There is no Copy button, and the address appears twice. The two steps have no numbers, because the app's Tailwind reset removes list markers.
- **Close day** is in the account menu that the avatar opens, not a header button. The dialog is the browser's own `confirm`, so screen 5 draws it only approximately. The text was captured from the running code.
- **A refused link** gets one message for every reason, as page 26 decides, instead of "belongs to another Google account".
- **The avatar** shows "P" for every user. The **Assistant ↗** link shows to every signed-in user, even offline, but only the owner can use the Assistant.
- **Screen 3** has two buckets open, not one, so that Current Focus shows.

Rendering: Chrome at 390 × 844 with 2× pixels, the UTC time zone and US English. The rendering scripts were kept only in the session's scratch space.
