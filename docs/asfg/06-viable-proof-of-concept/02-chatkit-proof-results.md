# What the ChatKit proof showed

All five hypotheses from [the proof](01-chatkit-assistant-proof.md) held on 12 September 2026, on one laptop, against local Firebase emulators with synthetic accounts. Two checks the plan asked for were never made.
These results come from the Sprint 004 records and were not re-run for this page. The implementing agent recorded them, and no independent reviewer checked them. The records are cited by path under `docs/09-engineering/sprint-004/` at commit `5737a9b`.

```mermaid
flowchart LR
    subgraph sim["Simulated provider, every run"]
        h1["H1 SDK beside static app"]
        h2["H2 Firebase identity"]
        h3["H3 Key stays on server"]
        h5["H5 Life map unaffected"]
    end
    subgraph live["Paid live check, opt-in"]
        h4["H4 Real GPT, 2 turns"]
    end
    gap1["Physical phone keyboard"]
    gap2["Actual cost of the live run"]
    h1 --> ok["Supported"]
    h2 --> ok
    h3 --> ok
    h4 --> ok
    h5 --> ok
    gap1 --> no["Never checked"]
    gap2 --> no
    classDef pass fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef open fill:#fef3c7,stroke:#b45309,color:#1f2937
    class h1,h2,h3,h4,h5,ok pass
    class gap1,gap2,no open
```

*Figure: Green hypotheses were supported by recorded evidence. Amber items were planned or obviously needed but never measured.*

## Evidence for each hypothesis

| | What the records report | Source |
| --- | --- | --- |
| H1 | Greeting and follow-up streamed through the real Python SDK and the real widget. The browser test covered New chat, reload and 320, 390 and 1440 px layouts. Typecheck, build and the existing 18 unit and 19 browser tests still passed. | `validation.md` |
| H2 | 10 Python tests, among them: no token or a bad token is rejected before any provider work, one owner cannot reach another's thread, and emulator tokens are refused in production mode. | `validation.md` |
| H3 | The key was found in no public build file, and `.env.local` is ignored by Git. Provider errors reach the user and the logs only as fixed safe messages. | `validation.md` |
| H4 | `gpt-4.1-mini` introduced itself, then answered a question about San Martín and recalled the first request. The record is dated 2026-09-12T16:20Z, two turns. | `live-result.json`, `README.md` |
| H5 | Back on the map, pending local colors were still there. A draft typed while offline was kept. The provider boundary carries only conversation text. | `validation.md`, [`provider.py`](../../../server/provider.py) |

## What running the proof uncovered

- **SDK timestamps.** The SDK mixed timestamps with and without a time zone, which broke a follow-up. Thread ordering was fixed.
- **Phone height.** The chat left empty space on a phone until it was made to fill the viewport.
- **Fragile live check.** A first live assertion watched network events and missed replies. The final check reads the rendered messages instead.
- **Upstream warnings.** The Python SDK prints deprecation warnings about widgets. No test failed because of them.

## Limits of this evidence

- **Not checked:** the physical phone keyboard. The plan required it; neither the local nor the hosted records report it done.
- **Not measured:** the actual charge. Diagnostic retries are reported as staying inside the US$0.10 budget.
- **Local only:** synthetic accounts and loopback addresses. Hosted behavior was tested later, under the hosted deployment work, and is not part of this proof.
