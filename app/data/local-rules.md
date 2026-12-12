# Local rules

[Source: local-rules.ts](local-rules.ts) applies the server's tracker rules in the browser for a local member (UI model page 15, 05's page 25), so the screens never fork. It is a TypeScript twin of `server/tracker.py`'s `changes` and `cycle`, with Sprint 012's outcome. Both run the shared scenarios in `tests/fixtures/rule-scenarios.json`.

```mermaid
flowchart LR
    c["changes, in order"] --> ac["applyChanges:<br/>saved, or refused changed"]
    m["phase event + shown"] --> ae["applyEvent:<br/>the pair and its guard"]
    ae -- "close" --> sn["the day as it was,<br/>for the snapshot"]
```

*Figure: Pure functions: no clock, no store. client.ts writes what they answer.*

| Name | Contract |
| --- | --- |
| `applyChanges(tracker, changes)` | Each change checked against the one before. Saved when the cell already holds `to`; applied when it holds `from`; otherwise refused `changed`, as is any change for a day no longer open. A Day change clears the outcome. An outcome checks C and the square shown: Not today writes white and keeps the color before; clearing writes red or yellow back, else yellow. |
| `applyEvent(tracker, move, shown, now, today)` | `changed` for a stale shown state. `open` within −1 to +2 days and after the last closed day (`invalid_date`, `already_closed`). `next` with the check-in only from Feel. `back` to an earlier phase. `cancel` refused `day_has_marks` while a color, reflection or outcome is kept. `review` to Close. `close` refused `still_open` while anything is red or yellow, else it answers the reset tracker and the day as it was. Anything else is `invalid_request`. |
| `RuleError`, `RULE_MESSAGES` | The server's code and words. |

Tests: [local-rules.test.md](local-rules.test.md).
