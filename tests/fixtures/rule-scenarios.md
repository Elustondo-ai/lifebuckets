# Shared rule scenarios

[rule-scenarios.json](rule-scenarios.json) is one list of tracker rules, run by both rule sets so local mode and the server never fork (05's page 25; 08's task table, T5):

- [server/tests/test_rule_scenarios.py](../../server/tests/test_rule_scenarios.md) writes each case's tracker into a simulated sheet and runs it through the server's `Tracker`.
- `app/data/local-rules.test.ts` runs it through the browser's local rules (`applyChanges`, `applyEvent`).

```mermaid
flowchart LR
    f["rule-scenarios.json"] --> py["test_rule_scenarios.py<br/>server Tracker on a simulated sheet"]
    f --> ts["local-rules.test.ts<br/>browser local rules"]
```

*Figure: one fixture, two rule sets.*

## Shape

`{"version": 1, "cases": [...]}`. Each case has:

| Field | Meaning |
| --- | --- |
| `name` | Unique; the test's name on both sides |
| `tracker` | The tracker before, in `GET /api/tracker`'s shape: `openDay`, `cycle`, `rows`, `readAt`, `reflections`, `outcomes` |
| `changes` | A batch, as `POST /api/tracker/changes` takes it, run in order. Or: |
| `event` | One phase event: `{event: "open", date}`, `{event: "next", checkIn?}`, `{event: "back", to}`, `cancel`, `review` or `close` |
| `shown` | Optional; the shown day, phase and revision, when they differ from the tracker's |
| `now`, `today` | The UTC time written into the cycle, and the UTC date the date window is measured from |
| `expect.results` | For a batch: `{outcome, code?}` per change |
| `expect.code` | For a refused event: the code; nothing may change |
| `expect.tracker` | The tracker after; compared without `readAt` |

## What it covers

- **Changes:** a Day color from the color shown; a cell changed elsewhere refused as `changed`; a cell already holding `to` saved; a Status color with no day open; a Day color for a day no longer open; reflections written and cleared in order, a stale one refused, one for an unknown item refused.
- **Outcomes:** Not today keeps the replaced color; clearing it restores red or yellow, and otherwise yellow; any other Day change clears it; Done, Not today and Done on one item are three changes; an outcome for a moved square is refused; a resent one is saved.
- **Events:** open with an empty check-in, `already_closed`, `invalid_date`, a stale revision (`changed`), next with the check-in, back, review, `invalid_request`, cancel refused by a mark or a kept outcome, cancel on an unmarked day, `still_open`, and a close that passes a white Not today and resets the day.

Times are whole seconds, such as `2026-12-12T20:00:00Z`, as the server writes and reads them. A stored time in another form reads as unknown.

The cases are written by a small generator kept outside the repository; edit this JSON directly, and keep each case's tracker valid for both parsers.
