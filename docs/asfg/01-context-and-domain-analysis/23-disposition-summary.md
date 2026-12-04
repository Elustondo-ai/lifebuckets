# What happened to every old document

Before the old `docs/` folders are deleted, this record accounts for all 152 tracked files under them at commit `5737a9b`. That is `docs/README.md`, `docs/reference/`, `docs/templates/` and the twelve old stage folders.
Each file has exactly one outcome. The five tables linked below list them file by file.

```mermaid
pie showData
    title 152 old files, by outcome
    "Migrated into docs/asfg" : 80
    "Copied byte for byte" : 31
    "Stays: code reads or writes it" : 13
    "Dropped, with reason" : 28
```

*Figure: Outcome totals. They are computed from the same table that produced the five lists, so they cannot disagree.*

## What the outcomes mean

- **Migrated (80).** The content now lives in a `docs/asfg/` page, rewritten and checked against the code. The row links the page that holds it. Old approval labels and commit references were not carried over as acceptance.
- **Copied (31).** A screenshot, log or audit file was copied unchanged into a stage's `images/` or `evidence/` folder. Logs gained a `.txt` ending because the ownership check refuses `.log`.
- **Stays (13).** Code reads or writes the file, so deleting it would break something. That covers `taxonomy.json`, the seven Sprint 003 screenshots, and five Sprint 004–005 files the browser tests write. All but `taxonomy.json` also have a frozen copy.
- **Dropped (28).** These are navigation pages, empty placeholders, thirteen blank forms, and the two interactive HTML prototypes, which ASFG treats as code. Each row gives the reason. Every dropped file stays readable in Git history with `git show 5737a9b:<path>`.

## File lists

1. [`docs/README.md`, reference, templates, stages 01–04, 06 and 12](24-disposition-index-reference-and-early-stages.md): 33 files.
2. [Architecture and detailed design (old 05 and 08)](25-disposition-architecture-and-design.md): 30 files.
3. [Planning (old 07)](26-disposition-planning.md): 29 files.
4. [Build and test (old 09)](27-disposition-build-and-test.md): 32 files.
5. [Engineering, review and operations (old 09-engineering, 10, 11)](28-disposition-engineering-review-operations.md): 28 files.

## Check these before deleting

- **Keep `docs/08-low-level-design/taxonomy.json`.** The seed script, the owner initializer and a browser test read the taxonomy. Today they look for an older path that is already missing ([repository drift](10-repository-drift.md)). Commit `2e7b462` on `origin/main` ("cleaned up old folders") deleted this file along with the whole tree, and `cd8aaac` reverted it. Repeating that deletion would remove the taxonomy's only copy.
- **Keep the folders the tests write into:** `docs/09-build-and-test/sprint-003-evidence/`, `docs/09-engineering/sprint-004/` and `docs/09-engineering/sprint-005/`. The tests recreate them on their next run, because the screenshot calls create missing folders. Deleting them would only bring the old tree back as untracked output. Where test output should go is a Build and Test decision.
- **The two HTML mockups exist only in the old tree.** If they are wanted as runnable files, keep them somewhere outside `docs/asfg/` before deleting. Their screenshots are copied ([Assistant mockups](17-assistant-mockups.md)).
- **Nothing else is lost by deleting the working copies.** Everything stays in Git history at `5737a9b`. Commit `2e7b462` also removed the two `asfg-create-team-new*.zip` files at the repository root, which are outside this record.
