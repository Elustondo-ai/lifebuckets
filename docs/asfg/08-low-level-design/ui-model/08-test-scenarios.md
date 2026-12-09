# Daily cycle model: test scenarios

These scenarios check the daily cycle model against Pablo's real cases of 8 December 2026. They are written for 04, which owns acceptance criteria, and 09, which writes the tests. "Python" means the server suite with the simulated tracker and a replaceable clock; "Browser" means a browser test with a fake clock and, where needed, two browser contexts on one account. Each scenario checks the simulated tracker's write record as well as the screen.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for the check-in and Close day's History rows. Not reviewed; no test exists yet.

```mermaid
flowchart LR
    c1["Forgets to close,<br/>closes it next morning"] --> s1["DC-03"]
    c2["Open day 2 or more<br/>days old"] --> s2["DC-04"]
    c3["Plans tomorrow<br/>the night before"] --> s3["DC-05"]
    c4["Switches devices"] --> s4["DC-06, DC-07, DC-08"]
    c5["Offline"] --> s5["DC-12, DC-13"]
    c6["Goes back to<br/>redefine"] --> s6["DC-09, DC-10, DC-11"]
    c7["Check-in and<br/>Close day's History"] --> s7["DC-20, DC-21, DC-22"]
```

*Figure: Pablo's cases and the scenarios that cover them. DC-01, DC-02 and DC-14 to DC-19 cover the normal day, migration and failures.*

| ID | Scenario and expected result | Level |
| --- | --- | --- |
| DC-01 | Dec 8, no day open: open, Next three times, Close day. Each step writes only `LifeBuckets!A1:B10`, the revision rises by one each time, and Close day sends one batch that appends to History and blanks F2:F1000. The tab ends with B1 and B2 blank and Dec 8 as Last closed day. | Python, Browser |
| DC-02 | Load with no open day: the view is `new-day` and nothing is written, even after reloads and a second device. | Python, Browser |
| DC-03 | Stored Dec 7 at Do, device Dec 8 at 08:00: `day-left-open`, "1 day ago". Review goes to Close; Close day; the view is `new-day` for Dec 8; open stores Dec 8 at Feel. | Browser |
| DC-04 | Stored Dec 5 at Plan, device Dec 8: "3 days ago". Opening Dec 8 is refused with 409 and no write. "Go back to it" shows Plan and writes nothing; a reload asks again. After its Close day, Dec 8 opens; nothing is written for Dec 6 or 7. | Python, Browser |
| DC-05 | Close day Dec 8 at 22:40: `day-closed` offers Dec 9, and opening Dec 8 again answers 409 `already_closed`. Open Dec 9: `planned-ahead` at Feel. Move to Plan; set the clock to Dec 9 07:00: `resume` at Plan. Server: a date 2 days after its UTC date opens, 3 days answers `invalid_date`. | Python, Browser |
| DC-06 | Two contexts at Plan. Context A moves to Do. Context B, loaded or made visible again, shows Do. | Browser |
| DC-07 | Context B still shows Plan at revision 4 when A has reached Do at 5. B's Next answers 409 `changed`, nothing is written, and B shows Do. | Python, Browser |
| DC-08 | The same Next sent twice: the second answers 409 and writes nothing. A simulated timeout answers 502 `unconfirmed`; the next read shows whether it landed. | Python |
| DC-09 | At Do with two done marks, Back to Plan: only `LifeBuckets!A1:B10` is written, column F is unchanged, and Plan shows both marks. | Python, Browser |
| DC-10 | From Close, `back` to Feel in one write. `back` to New day, `next` from Close and `close` from Do answer 400 with no write. | Python |
| DC-11 | At Feel with column F blank or 0, cancel: B1, B2, B5 and B8 to B10 blank, view `new-day`. With one colored Day cell, cancel answers 409 `day_has_marks` with no write. | Python, Browser |
| DC-12 | Trusted device, network cut at Plan: Plan shows read-only with its read time, and every event control is disabled. Another device moves to Do. Back online: the device reads and shows Do. No write comes from the offline device. | Browser |
| DC-13 | Device not marked trusted, network cut: "cannot reach the server", and a storage scan finds no cycle or row data. | Browser |
| DC-14 | An old tab with only A1:B1 holding Dec 1, with yellow, red, green and blue Day cells; device Dec 9. GET answers `new-day`, revision 0, and writes nothing. Open Dec 9 sends one batch with no Close check: Dec 1 goes to History with no Check-in row, F2:F1000 is blank, and A1:B10 holds the ten labels, Dec 9 at Feel, Last closed day Dec 1 and revision 1. If the old day is Dec 9 itself, it still goes to History, B6 keeps its value, and Dec 9 opens. With B1 blank, open writes only the block. | Python |
| DC-15 | B2 holding " PLAN " reads as `plan`; B2 holding "later" or B3 holding "x" answers 422 `bad_cycle`; a renamed A4 answers `layout_changed`; text in B4 shows as unknown without an error. Nothing is written in any case. | Python |
| DC-16 | The simulated Google rejects Close day's batch: 502 `close_incomplete`, and no History, Day or LifeBuckets cell changes. Other headings in History's row 1 above a data row answer 422 `history_layout` with no write. A timeout answers 502 `unconfirmed`; when the batch had landed, the retry answers 409 and History holds the day once. | Python |
| DC-17 | Context A closes the day; context B, still on Do, marks a lucket done: 409 `changed`, no write, and B shows `day-closed` or `new-day`. | Python, Browser |
| DC-18 | `POST /api/tracker/day/open` and `/day/close` answer 410 `reload_needed` and write nothing. | Python |
| DC-19 | Linking a tracker without a LifeBuckets tab creates it with the ten labels and revision 0. | Python |
| DC-20 | At Feel, Next with energy 3, moods Calm and Tired and no note: B8 = 3, B9 = `Calm, Tired`, B10 blank, in the same write as B2 = `plan`. Back to Feel and a second context show them; Next with energy cleared blanks B8. Energy 6, an unknown mood or a 281-character note answers 400 with no write. A note starting with "=" is stored as text. No answer appears in the log. Offline, the check-in is read-only. | Python, Browser |
| DC-21 | Close day with the check-in answered: with no History tab, one batch creates it with the 18 headers, six copied from Daily's row 1, one row per Daily item with its 13 cells, and a `Check-in` row with the answers, and leaves F2:F1000 and B8 to B10 blank. A tab holding only the old 15-column header gets the new header in the same batch. The next Close appends below, with no second header. The view is `day-closed`, offering only tomorrow. | Python, Browser |
| DC-22 | Close day with a yellow Day cell, set on another device without moving the revision, answers 409 `still_open`, with no History row and no write. A green Day cell does not block. | Python |
