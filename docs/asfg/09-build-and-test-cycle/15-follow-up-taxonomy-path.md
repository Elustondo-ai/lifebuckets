# Follow-up for coding: fix the taxonomy path

**Status: open.** Raised by ASFG-09 (Build and Test) on 30 November 2026, from the owner's review note, for a future coding sprint. Not started; no sprint is active.

LifeBuckets keeps its fixed list of seven categories and 49 luckets in one data file, `taxonomy.json`. Three pieces of code still look for it in a folder that was renamed, so seeding, local review, the browser tests and production owner setup all stop before doing anything.

```mermaid
flowchart TB
    local["npm run local"]
    e2e["npm run test:e2e"]
    owner["Production owner setup<br/>dry run and --apply"]
    seed["scripts/fixtures/seed.mjs<br/>line 17"]
    spec["e2e/app.spec.ts<br/>line 36"]
    init["scripts/production/<br/>initialize-owner.mjs line 12"]
    wrong["docs/08-specifications-as-code/<br/>taxonomy.json: does not exist"]
    real["docs/08-low-level-design/<br/>taxonomy.json: the real file"]
    local --> seed
    e2e --> seed
    e2e --> spec
    owner --> init
    seed --> wrong
    spec --> wrong
    init --> wrong
    wrong -.->|"folder renamed"| real
    classDef broken fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class wrong broken
    class real ok
```

*Figure: Every path to the taxonomy goes through one of three callers, and all three read the old folder name. Read from the code at commit `5737a9b`.*

## Where the file is

`docs/08-low-level-design/taxonomy.json` exists on branch `asfg/team/001` and on `main`, where commit `cd8aaac` restored the old `docs/` tree; its files match `5737a9b` exactly. The folder was renamed before this repository's history begins on 3 November 2026.

## What breaks (inferred from the code, not run)

- **Seeding:** `seed.mjs` fails on its first read, before writing any synthetic rows.
- **Local review:** `npm run local` seeds before serving, so the app never opens.
- **Browser tests:** `npm run test:e2e` seeds first, so no browser test runs; `app.spec.ts` also fails its own read.
- **Production owner setup:** `initialize-owner.mjs` reads the file before its dry run, so both the dry run and `--apply` stop before touching Firebase.
- Not affected: the unit, rules and chat suites, and the production build.

## What the fix needs

1. **Agree the file's final home with 08 Detailed Design (Specs) first.** The old `docs/` folders are due to go, so pointing the code at `docs/08-low-level-design/` could just move the break. 08 describes the file in its [taxonomy page](../08-low-level-design/04-taxonomy.md).
2. **An active, human-started sprint** that scopes the three files, with the implementation gate checked for each.
3. **One path for all three callers**, then rerun the browser suite and local review, and the initializer's dry run, which only reads.

**Done when** the three callers read the agreed path, seeding succeeds in the browser suite and local review, and the dry run reports 7 categories and 49 luckets. 07 Planning schedules it.
