# SPRINT-013 hybrid access proof: C4, copying an adopted tracker

On 13 December Pablo approved Q9 ([07's page 46](../07-planning/46-sprint-013-pablos-decisions.md)): a tracker LifeBuckets didn't create is copied once into a new tracker that LifeBuckets creates, and the original stays untouched. Pablo asked that the copy keep the tracker's data, formulas, formatting, history and spreadsheet features, and that the result be validated.

C4 tries three methods, in the order 05 set on [page 49](../05-high-level-design-and-architecture/49-sprint-013-adopted-tracker-migration.md). The first that passes wins, and all are judged by one comparison against page 49's kept rows:
- **C4b, the per-tab copy:** the cheapest, at about 3 to 4 days by 09's sizing.
- **C4c, an `.xlsx` round trip:** the fallback.
- **C4d, 05's rebuild from grid data:** about 6 to 8 days, run only if both of the others fail.

Under Pablo's Q9b the source is always inside the folder first, moved or copied in by T1, and nothing is read through an old share. C4 runs right after C1 ([page 19](19-sprint-013-experiments-a-to-d.md)), with [page 18](18-sprint-013-hybrid-proof-setup.md)'s evidence rules.

```mermaid
flowchart TB
    orig["Adopted tracker in LB013-root,<br/>made by T1 by hand"] --> fp["The SA reads it and<br/>takes its fingerprint"]
    subgraph m["First to pass wins"]
        b["C4b: the SA copies tabs;<br/>T1's grant restores"] -->|"fails"| c["C4c: xlsx out<br/>and back in"] -->|"fails"| d["C4d: T1's grant<br/>rebuilds"]
    end
    fp --> m
    m -->|"all fail"| gate["Pablo decides at the gate"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class gate bad
```

*Figure: C4's methods in 05's order. A method passes when every kept row is equal, T1 owns the new tracker and the original is unchanged. A mismatch never deletes anything: the old tracker stays active and the new one is marked.*

## C4. Copying an adopted tracker (unknown; decides Q9's method)

- **Setup:** Pablo made "Adopted tracker" in LB013-root by hand on 15 December, from `lifebuckets-master/lifebuckets-tracker-template-v1.xlsx` saved as a Google Sheet. Its "Checks" tab has 8 of the 10 planned features (11's S7):
  - three formulas that read other tabs, and a named range;
  - a conditional format, a drop-down validation, a merged range, a protected range, a chart and one comment;
  - no filter view and no pivot table, because the template has neither; Pablo agreed. Both are recorded as "not made", never as failures. Step 1's read records which features the source really has, the protected range included.
- **Steps:**
  1. The SA reads the tracker with grid data and takes the fingerprint: the modified time, the head revision, and a hash of every tab's values and formulas. Google ignores `includeGridData` when a field mask is set, so each read either names the grid paths in `fields` or uses no mask. Grid data stays in memory, and no cell content is logged.
  2. **C4b:** T1's grant creates an empty Sheet in LB013-root.
     - The SA copies each tab into it (`sheets.copyTo`).
     - No tab is deleted (Pablo's no-deletion rule, 05 page 49). T1's grant renames the new file's default tab "About this migration" and moves it last. It holds the link to the original and the validation result, and the comparison skips it.
     - T1's grant then renames each tab to its source title, taken from the sheet properties `copyTo` returns, and records the titles Google actually gave (it documents none). It also restores the order, the named and protected ranges, the developer metadata, and the locale and time zone, so protections list T1, not the SA.
     - Only after all tabs are copied and renamed (not by copy order, which can't handle cycles), the run checks whether formulas, chart sources and pivot sources point to the right tabs. It rewrites each broken one from the source's text and records how many needed fixing; C4b can pass only after that (05 page 49, step 5).
  3. **C4c, only if C4b fails:** the SA exports the source as `.xlsx`, held in memory only, and T1's grant imports it as a Google Sheet in LB013-root. The run records the tracker's size against the 10 MB export limit, and checks `about.importFormats` before the import.
  4. **C4d, only if C4c fails too:** T1's grant builds the tracker from the grid data, as on 05 page 49. Pivot tables would be written with `updateCells`, untested here because the source has none; rebuilding charts is unverified.
  5. After each method, both trackers are read again and compared on the kept rows, and the original's fingerprint is retaken. A proof-only switch then alters one cell in the winning copy, to show that a mismatch is caught.
- **Evidence:**
  - per method, equal or not on each kept row (values after recalculation), with the reference check before and after any fix. For C4b every row is also an observation, because Google documents nothing about what `copyTo` carries, the tab titles it gives or cross-tab formulas;
  - observations of what isn't kept: version history, the comment, Apps Script, sharing, images over cells, `IMPORTRANGE`. Since Google states nothing about it, the run also confirms that the original still has its comment and its version history;
  - the owner, each identity's Sheets calls, and both fingerprints, as counts and hashes only.
- **Pass:** one method gives every kept row equal, a tracker T1 owns, and an unchanged original. In the switched run, the old tracker stays active and the new one is marked, never deleted.
- **Failure means:** if the original's fingerprint changes, the run stops. If no method passes, Pablo decides at the gate, shown what each one loses. Later Close copies are native, because the new tracker is LifeBuckets-made (05 page 41).
