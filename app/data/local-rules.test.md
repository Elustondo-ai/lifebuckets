# Local rules tests

[Source: local-rules.test.ts](local-rules.test.ts) runs the rules in Vitest's Node environment, then the shared fixture when `tests/fixtures/rule-scenarios.json` exists (09 writes it; until then that block is skipped).

```mermaid
flowchart LR
    t["tracker(phase, days)"] --> r["applyChanges / applyEvent"] --> e["expect: results, code, tracker"]
    f["rule-scenarios.json"] -.-> r
```

*Figure: Hand-written cases from UI model pages 02, 04 and 20, then the cases the Python tests share.*

| Case | What it shows |
| --- | --- |
| Changes | Saved, already saved, refused; status and Day; no revision change. |
| Days and reflections | A closed day refused; text trimmed; empty text clears. |
| Outcomes | Not today, Still to do (red back, green to yellow), the square checked, Done clearing it. |
| Order | Done, Not today, Done: three saved, blue with no outcome. |
| Pairs | A stale state is `changed`; every pair the server refuses is `invalid_request`. |
| Open | The window, the last closed day, an impossible date. |
| Next, back, review | The check-in only from Feel; a long new note refused. |
| Undo opening | Refused for a color, a reflection or an outcome. |
| Close | `still_open`; a white Not today passes; the snapshot day and a valid reset. |

Run with `npm run test:unit`.
