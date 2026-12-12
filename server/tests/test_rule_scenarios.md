# Shared rule scenario tests

[Source: test_rule_scenarios.py](test_rule_scenarios.py) runs [the shared rule scenarios](../../tests/fixtures/rule-scenarios.md) against the server's [Tracker](../tracker.md). The browser's local rules run the same file in `app/data/local-rules.test.ts`.

| Test | Shows | Criteria |
| --- | --- | --- |
| Coverage | The fixture names every case once and covers all four change fields and all six events | S012-AC09, AC07, AC14 |
| Each scenario | The case's tracker is written into a simulated sheet as the sheet would hold it (Daily A to I; the LifeBuckets block, then each reflection or outcome in A to D from row 14) and reads back exactly as given. A batch gives the expected result per change and the expected tracker in its answer. An event either raises the expected code and changes nothing, or leaves the expected tracker on the next read. | S012-AC09, AC07, AC14 |

The tracker has no membership here, so it goes through the link and the runtime identity; a member's tracker follows the same rules through [resolve](../tracker.md).
Run with `server/.venv/bin/python -m pytest server/tests -q`.
