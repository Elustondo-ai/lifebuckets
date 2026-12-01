# Sprint 006 scenarios: AC07 to AC13

This page continues the [scenarios for AC01 to AC06](20-sprint-006-scenarios-ac01-ac06.md), with the same checks. It adds **Gate**, the whole-sprint run of every suite, and **Pablo**, the hosted check under 04's protocol.

```mermaid
flowchart LR
    canary["Canaries: client secret,<br/>refresh and access tokens,<br/>file name"] --> where{"Found outside<br/>its allowed place?"}
    where -- yes --> fail["Fails AC07,<br/>AC12 or AC13"]
    where -- no --> pass["Holds locally"]
    gate["Gate on Node 24"] --> a9["AC09"]
    pablo["Pablo, hosted"] --> a10["AC10"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class fail bad
    class pass ok
```

*Figure: The leak scan behind AC07, AC12 and AC13, and the two checks that need the whole sprint.*

| ID | AC | Given, when, then | Check |
| --- | --- | --- | --- |
| D23 | AC07 | The picker-token answer carries `no-store` and an access canary, and the Picker stand-in receives exactly that token. No other answer carries a token canary | Py, Web |
| D24 | AC07 | The client-secret, refresh and access canaries are absent from logs, other answers, the built app, browser storage, cookies and page addresses | Py, Web |
| D25 | AC07 | Production refuses the simulated provider, the memory store, an incomplete Drive set and a missing client secret, before creating any client | Py |
| D26 | AC07 | Outside production, `DRIVE_PROVIDER=google` is refused | Py |
| D27 | AC08 | Across all Python scenarios and the journey, simulated Google records only consent, exchange, refresh, metadata reads and revocation | Py, Web |
| D28 | AC08 | Map data and local colors are identical before and after the Drive journey | Web |
| D29 | AC09 | On Node 24 the typecheck, build, unit, rules, browser, production-configuration and Python suites pass, including the taxonomy test. The map and Assistant journeys run, no file mentions `08-specifications-as-code`, and every skipped test is listed with its reason | Gate |
| D30 | AC10 | Pablo follows 04's hosted protocol. For the read an hour later, the server log shows `drive token refreshed`, with no value | Pablo |
| D31 | AC11 | The named branch passes `committed_candidate()`. Another branch, a dirty tree or a different commit is refused with no `gcloud` or `firebase` command recorded | Py |
| D32 | AC11 | `backend` binds `OPENAI_API_KEY` and `DRIVE_CLIENT_SECRET` through `--set-secrets`, never the grant secret, and keeps one instance | Py |
| D33 | AC12 | After a read, a chat turn sends no `sim-file-name` to the simulated chat provider | Py |
| D34 | AC12 | After a read, local and session storage, IndexedDB, Cache Storage and cookies hold no `sim-file-name`, and reloading `/drive` shows no earlier result | Web |
| D35 | AC13 | When the cached server token expires, the next read refreshes it without consent and logs `drive token refreshed` | Py |
| D36 | AC13 | A second app using the same memory store is connected, with the same list | Py |
| D37 | AC13 | With a fake Secret Manager, save adds a version and destroys older ones, delete destroys them all, and loading after a restart returns the grant | Py |

## Notes for whoever runs them

- The Drive journey needs the local Python server, like the Assistant journey. It skips with a reason when the server is absent, so the whole-sprint check must show that it ran.
- D23 depends on the spike's P1.
- D30 depends on B5 and B9 and on real Google; agent runs never count.
- Nothing here proves that Google's Picker accepts a server token or that Google enforces per-file access; only the spike and AC10 can.
