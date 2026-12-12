# Daily cycle model: test scenarios

These scenarios check the daily cycle model against Pablo's real cases of 8 December 2026, and, from DC-23, against v2.1. They are written for 04, which owns acceptance criteria, and 09, which writes the tests. "Python" means the server suite with the simulated tracker and a replaceable clock; "Browser" means a browser test with a fake clock and, where needed, two browser contexts on one account. Each scenario checks the simulated tracker's write record as well as the screen.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for the check-in and Close day's History rows. Updated on 10 December for v2.1, on Pablo's choices of that day ([decisions](../gui-specs/v2/06-decisions.md)): DC-11, DC-20 and DC-21 changed, and DC-23 to DC-31 added, which S010-AC13 covers for 04's S010-AC21 to AC33 ([page 19](../../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md)). Sprint 009 built tests for the version before, last at `d237d84`, and Sprint 010 for v2.1, last at `7a338b8`. SPRINT-012's scenarios, DC-32 to DC-51, are on [page 21](21-sprint-012-test-scenarios.md). DC-11 now includes an outcome; DC-43 replaces DC-21 and DC-01's History append, and DC-53 replaces DC-14's. Not reviewed.

```mermaid
flowchart LR
    c1["Forgets to close,<br/>closes it next morning"] --> s1["DC-03"]
    c2["Open day 2 or more<br/>days old"] --> s2["DC-04"]
    c3["Plans tomorrow<br/>the night before"] --> s3["DC-05"]
    c4["Switches devices"] --> s4["DC-06, DC-07, DC-08"]
    c5["Offline"] --> s5["DC-12, DC-13"]
    c6["Goes back to<br/>redefine"] --> s6["DC-09, DC-10, DC-11"]
    c7["Check-in and<br/>Close day's History"] --> s7["DC-20, DC-21, DC-22"]
    c8["v2.1: Awareness,<br/>steps and views"] --> s8["DC-23, DC-24"]
    c9["v2.1: the queue,<br/>reflections, migration"] --> s9["DC-25 to DC-31"]
```

*Figure: Pablo's cases, v2.1's changes, and the scenarios that cover them. DC-01, DC-02 and DC-14 to DC-19 cover the normal day, migration and failures.*

| ID | Scenario and expected result | Level |
| --- | --- | --- |
| DC-01 | Dec 8, no day open: open, Next three times, Close day. Each step writes only `LifeBuckets!A1:B13`, the revision rises by one each time, and Close day sends one batch that appends to History and blanks F2:F1000. The tab ends with B1 and B2 blank and Dec 8 as Last closed day. | Python, Browser |
| DC-02 | Load with no open day: the view is `new-day` and nothing is written, even after reloads and a second device. | Python, Browser |
| DC-03 | Stored Dec 7 at Do, device Dec 8 at 08:00: `day-left-open`, "1 day ago". Review goes to Close; Close day; the view is `new-day` for Dec 8; open stores Dec 8 at Feel. | Browser |
| DC-04 | Stored Dec 5 at Plan, device Dec 8: "3 days ago". Opening Dec 8 is refused with 409 and no write. "Go back to it" shows Plan and writes nothing; a reload asks again. After its Close day, Dec 8 opens; nothing is written for Dec 6 or 7. | Python, Browser |
| DC-05 | Close day Dec 8 at 22:40: `day-closed` offers Dec 9, and opening Dec 8 again answers 409 `already_closed`. Open Dec 9: `planned-ahead` at Feel. Move to Plan; set the clock to Dec 9 07:00: `resume` at Plan. Server: a date 2 days after its UTC date opens, 3 days answers `invalid_date`. | Python, Browser |
| DC-06 | Two contexts at Plan. Context A moves to Do. Context B, loaded or made visible again, shows Do. | Browser |
| DC-07 | Context B still shows Plan at revision 4 when A has reached Do at 5. B's Next answers 409 `changed`, nothing is written, and B shows Do. | Python, Browser |
| DC-08 | The same Next sent twice: the second answers 409 and writes nothing. A simulated timeout answers 502 `unconfirmed`; the next read shows whether it landed. | Python |
| DC-09 | At Do with two done marks, Back to Plan: only `LifeBuckets!A1:B13` is written, column F is unchanged, and Plan shows both marks. | Python, Browser |
| DC-10 | From Close, `back` to Feel in one write. `back` to New day, `next` from Close and `close` from Do answer 400 with no write. | Python |
| DC-11 | On Awareness with column F blank or 0, cancel: B1, B2, B5 and B8 to B12 blank, view `new-day`. With one colored Day cell, a reflection or, from SPRINT-012, an outcome kept, cancel answers 409 `day_has_marks` with no write. | Python, Browser |
| DC-12 | Trusted device, network cut at Plan: Plan shows with its read time, and every event control is disabled. Another device moves to Do. Back online: the device reads and shows Do. No event comes from the offline device; its marks are DC-29's. | Browser |
| DC-13 | Device not marked trusted, network cut: "cannot reach the server", and a storage scan finds no cycle or row data. | Browser |
| DC-14 | An old tab with only A1:B1 holding Dec 1, with yellow, red, green and blue Day cells; device Dec 9. GET answers `new-day`, revision 0, and writes nothing. Open Dec 9 sends one batch with no Close check: Dec 1 goes to History with no Check-in row, F2:F1000 is blank, and A1:B13 holds the thirteen labels, Dec 9 at Feel, Last closed day Dec 1 and revision 1. If the old day is Dec 9 itself, it still goes to History, B6 keeps its value, and Dec 9 opens. With B1 blank, open writes only the block. | Python |
| DC-15 | B2 holding " PLAN " reads as `plan`; B2 holding "later" or B3 holding "x" answers 422 `bad_cycle`; a renamed A4 answers `layout_changed`; text in B4 shows as unknown without an error. Nothing is written in any case. | Python |
| DC-16 | The simulated Google rejects Close day's batch: 502 `close_incomplete`, and no History, Day or LifeBuckets cell changes. Other headings in History's row 1 above a data row answer 422 `history_layout` with no write. A timeout answers 502 `unconfirmed`; when the batch had landed, the retry answers 409 and History holds the day once. | Python |
| DC-17 | Context A closes the day; context B, still on Do, marks a lucket done: 409 `changed`, no write, and B shows `day-closed` or `new-day`. | Python, Browser |
| DC-18 | `POST /api/tracker/day/open` and `/day/close` answer 410 `reload_needed` and write nothing. | Python |
| DC-19 | Linking a tracker without a LifeBuckets tab creates it with the thirteen labels and revision 0. | Python |
| DC-20 | On the check-in, Next with Energy 4, Mood 6, Stress and Motivation not set, and the note "Slept badly": B8 = 4, B9 = 6, B10 and B11 blank, B12 the note, in the same write as B2 = `plan`. Back to Feel lands on the check-in, and a second context shows the answers; Next with Energy cleared blanks B8. Words alone, with every slider unset, are accepted. Energy 11, -1 or 4.5, or a 281-character note, answers 400 with no write. A note starting with "=" is stored as text. No answer appears in the log. Offline, the check-in is read-only. | Python, Browser |
| DC-21 | Sprint 010's close, replaced in SPRINT-012 by DC-43 ([page 21](21-sprint-012-test-scenarios.md)). Close day with the check-in answered: with no History tab, one batch creates it with the 20 headers, six copied from Daily's row 1, one row per Daily item with its 13 cells, with any reflection in its Note, and a `Check-in` row with the five answers, and leaves F2:F1000, B8 to B12 and A14:B1012 blank. A tab holding only the old 15-column header gets the new header in the same batch. The next Close appends below, with no second header. The view is `day-closed`, offering only tomorrow. | Python, Browser |
| DC-22 | Close day with a yellow Day cell, set on another device without moving the revision, answers 409 `still_open`, with no History row and no write. A green Day cell does not block. | Python |
| DC-23 | Open Dec 8: the page shows Awareness, with red circles counted by category and the red luckets on request, read-only. The step to the check-in, and a reload, write nothing, and the URL keeps the step; a second context opens Awareness. | Browser |
| DC-24 | In Do, open We from its name, then Family from We: each is a view with Return and no phase buttons. Return goes to We, then to Do at the same scroll, and nothing is written. A link to `planning` while the day is at Do opens it as a view; with nothing behind it, Return goes to Do. | Browser |
| DC-25 | In planning, 20 quick taps: each mark shows at once with a dot. Batches of up to 25 go 2 s after the last tap, one in flight and at least 4 s apart; each is one request with no GET after it, and its answer clears the dots. No 429 occurs. | Python, Browser |
| DC-26 | A queued yellow-to-green change meets a cell that turned blue elsewhere: refused, the mark shows blue, the row says "Not saved", and it is not retried. A change whose cell already holds `to` counts as saved. A Day change after the day closed elsewhere is refused. | Python, Browser |
| DC-27 | Close day with three changes queued: "Saving 3 changes…", one batch, then the checks. A refused change stops Close at "Not saved". A yellow left after the batch answers 409 `still_open`. | Browser |
| DC-28 | The batch route answers 502 five times: retries at 5, 10, 20, 40 and 80 s, then Paused. Answers 429: a 60 s wait, and Paused after three in a row. Answers 401: one refresh, then Paused, "Sign in again". Answers 422: Paused, with no retry. Sync now resumes; the queue is never dropped. | Browser |
| DC-29 | Trusted device in planning: two changes queue, then the connection drops. Three more taps and a reflection still work; the chip at the top says Offline · 6, and Start Do is disabled. Close and reopen the app online: the six go in one batch at once. An untrusted device offline allows no marks, and a storage scan finds no queue. | Browser |
| DC-30 | On a thinking step, writing a reflection changes no color; the next batch saves it as a reflection change, in LifeBuckets row 14 with the Item ID in A. Done for today writes blue and leaves the circle as it was. A second context shows the text. Close day puts it in that item's History Note and blanks A14:B1012. A refused reflection keeps its text on the phone, marked Not saved. No log line carries the text. | Python, Browser |
| DC-31 | A dev tab with Sprint 009's labels, Energy 3, Moods and a note: GET shows the sliders unset and keeps the note. The next transition writes the thirteen labels, blanks B8 to B11, and puts "Energy 3 of 5 · Calm · " and the note in B12. Back to Feel and Next with that note unchanged is accepted even past 280 characters; an edited one over 280 answers 400. A History tab with rows under the 18-column header answers 422 `history_layout` at Close, with no write. | Python |
