# Sprint 010 test runs

This folder keeps ASFG-09's test logs for SPRINT-010 (GUI v2.1). Each log records the date, the branch, the base commit and the tool versions, because 10's Sprint 009 review found that the Node version and the logs were missing. Every run uses the simulated tracker and provider: no live Google or OpenAI call.

| Log | Task | What ran |
| --- | --- | --- |
| [T5 and T6 server run](t5-t6-server-run.md) | T5, the batch route, check-in rows, reflections and 20-column History; T6, the ask route | The Python suite |
| [Final run, T5 to T9](t5-t9-final-run.md) | All of SPRINT-010's build tasks, after the browser rounds with GUI — React | Python, typecheck, unit, build, production configuration, rules and browser |
