# Tracker copy

[Source: sheet_copy.py](sheet_copy.py) moves an adopted tracker into a new LifeBuckets-made tracker, keeping its formulas and formatting (Pablo's Q9 and Q9b; 05's page 49; 06's page 26, C4). Phase 1's proof runs it as C4, and T6 reuses it.

```mermaid
flowchart LR
    read["Account reads the source<br/>grid paths in fields"] --> create["Member's grant creates<br/>an empty tracker"]
    create --> copy["Account: copyTo per tab<br/>(its only write)"] --> restore["Member's grant: titles, order,<br/>ranges, metadata, locale"]
    restore --> fix["Fix broken references<br/>from the source's text"] --> check["Compare every kept item;<br/>fingerprint again"]
```

*Figure: C4b. The original is only read; no tab is deleted on either file.*

| Interface | Contract |
| --- | --- |
| `kept(doc)` | Each kept item of 05's page 49, keyed by tab title with sheet IDs as titles: values, formulas, results, number formats, styles, sizes, frozen rows, merges, notes, validation, conditional formats, banding, filter views, charts, pivots, tabs (order, hidden, colour), named ranges, protected ranges (editors aside), locale and time zone, developer metadata. "About this migration" is skipped. |
| `compare(source, target)` | Per item: `yes`, `partial` or `no`, with counts only. |
| `fingerprint(doc, meta, revisions)` | Hashes of the content and modified time, and the revision count: never a value. |
| `SheetCopy.snapshot(source_id)` | The account's grid read, the fingerprint and the comment count. |
| `SheetCopy.copy_tabs(source_doc, source_id, target_id)` | C4b: copyTo per tab as the account; then, as the member's grant, the source titles from the properties copyTo returned (no "Copy of" assumed), order, hidden and colour, the default tab renamed "About this migration" and placed last, named and protected ranges, developer metadata, locale and time zone; then `fix_references`. Returns the titles Google gave, for the proof's evidence only, and the counts fixed. |
| `SheetCopy.fix_references(...)` | After every tab is copied and renamed: each formula, pivot source or chart source that differs from the source's is rewritten from the source's text. |
| `SheetCopy.export_import(source_id, name, folder_id)` | C4c: checks `about.importFormats`, exports xlsx as the account (memory only, 10 MB limit) and imports it with the member's grant. |
| `SheetCopy.validate(...)` | Compares every kept item and takes the fingerprint again; `pass` or `mismatch`, and whether the original is untouched. |
| `SheetCopy.write_about(...)` | The About tab's three lines: where it came from, the link, the verdict. |

Grid reads name their paths in `fields`, since Google ignores `includeGridData` with a mask. Nothing here logs; callers log counts only. C4d, 05's full rebuild, is built only if C4b and C4c both fail. Tests: [test_gwi_sheet_copy.md](../tests/test_gwi_sheet_copy.md); fixture: [adopted-tracker.md](../../tests/fixtures/adopted-tracker.md).
