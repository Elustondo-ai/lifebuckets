# Sprint registry rows, proposed for 00

Status: a proposal from 07, 13 December 2026, updated on 17 December with rows 013 to 015. The registry at `docs/07-planning/sprints/README.md` is outside 07's write scope (check-write: `OUT_OF_SCOPE`), so 00 applies these rows or hands them on. The registry lists only Sprint 001 today; Sprints 002 to 015 are missing.
Sources: [sprint history](01-sprint-history.md) for 002 to 005; the closeout receipts in `.asfg/sprint-closeouts/` for 006 to 012, cited by their first 8 characters; and live Git on 13 December. Each goal is 07's short label: the full objective is in the receipt. When pasting, 00 links 002 to 005 to their folders, as row 001 does.

```mermaid
flowchart LR
    s06["006 tracker link<br/>closed 3 times"] --> s07["007 dev environment"] --> s08["008 push to deploy"]
    s08 --> s09["009 daily cycle"] --> s10["010 daily cycle v2.1"] --> s12["012 register, Drive, Close"]
    s11["011 reserved<br/>for Team 002"]
    s12 --> s13["013 hybrid access"] --> s14["014 voice commands"] --> s15["015 voice for every control"]
    classDef closed fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef none fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:6 4,color:#1f2937
    class s06,s07,s08,s09,s10,s12,s13,s14,s15 closed
    class s11 none
```

*Figure: Every sprint from 006 to 015 closed unfinished, with a receipt. 011 was never used by Team 001.*

## Rows to add, in the registry's own columns

| Sprint | Goal | State | Plan / Tasks approval |
| --- | --- | --- | --- |
| 002 — Local color editing | Pick a lucket's colors, saved on the device. | Built as an uncommitted diff, 14 unit tests passing (sprint history). | See its folder under `docs/07-planning/sprints/`. |
| 003 — Category status matrix | Every lucket's condition and action in its category. | 19 browser tests passed locally; deployed. | See its folder under `docs/07-planning/sprints/`. |
| 004 — ChatKit proof of concept | One authenticated conversation through ChatKit and back. | Hosted; Pablo confirmed real replies and asked for the merge into dev. | See its folder under `docs/07-planning/sprints/`. |
| 005 — Assistant dictation | Dictate into the Assistant composer. | Deployed; the hosted microphone check is pending. | See its folder under `docs/07-planning/sprints/`. |
| 006 — Drive access, then tracker link | Each user's life map reads and writes their own tracker. | CLOSED UNFINISHED three times: receipts `a3078b61` (1 Dec), `0809b0be` (2 Dec), `639b84b0` (4 Dec). Branch `codex/sprint-006-screen-fixes` is in dev. | ASFG 07 pages 08–23. |
| 007 — Dev environment | Safe, realistic testing at lifebuckets-dev. | CLOSED UNFINISHED, receipt `4398c6f4` (8 Dec). Branch in dev. | Started by Pablo; scope in the receipt. |
| 008 — Push to deploy | A push to dev deploys dev; a push to main deploys production. | CLOSED UNFINISHED, receipt `495bfbbf` (9 Dec). Branch in dev. | Scope in the receipt. |
| 009 — Daily cycle | Open, plan, do and close each day in the user's own tracker. | CLOSED UNFINISHED, receipt `499d6ea9` (10 Dec), continued as 010. Branch in dev. | ASFG 07 pages 24–35. |
| 010 — Daily cycle v2.1 | The v2.1 screens, Awareness to Close. | CLOSED UNFINISHED, receipt `dd22a260` (11 Dec). Branch in dev. | ASFG 07 pages 36–39. |
| 011 | Not used by Team 001. | Reserved for Team 002's proposed split. | — |
| 012 — Register, Drive and Close | Register at once; connect a Drive root folder; close each day into a verified copy. | CLOSED UNFINISHED, receipt `3fd576f4` (13 Dec). Dev runs `ab386a8`; the closure commits `5a2ac47` and `e7eb7f9` are not pushed. | ASFG 07 pages 40–43. |
| 013 — Hybrid Google access | Folder sharing plus `drive.file`, with security and privacy first. | CLOSED UNFINISHED, receipts `4182411a` (14 Dec) and `7133f6d9` (17 Dec). Branch in dev. | ASFG 07 pages 44–54. |
| 014 — Voice commands | The "Tell LifeBuckets…" bar with four commands and Undo. | CLOSED UNFINISHED, receipt `dddfffa4` (17 Dec). Branch in dev. | ASFG 07 page 55. |
| 015 — Voice for every control | Say what you would tap, on every daily screen, and watch it happen. | CLOSED UNFINISHED, receipt `9496aaa9` (17 Dec). Dev runs `3827b20`, the last code commit. | ASFG 07 pages 56 and 56.1. |

## Facts for the registry's checklist (live Git, 13 December)

- Every sprint branch from 006 to 010 is contained in `origin/dev`. None is deleted, so step 7's "branch cleanup" isn't recorded for any of them.
- `origin/main` is at `d83a585` and contains none of the work from 006 to 012.
- The 006 to 012 rows link to ASFG pages, because those sprints have no folder under `docs/07-planning/sprints/`.
