# SPRINT-013: migrating an adopted tracker, with its formulas and formatting

Pablo approved Q9 option A on 13 December and answered Q9b on 14 December ([07's page 46](../07-planning/46-sprint-013-pablos-decisions.md)). A tracker LifeBuckets did not create is moved into a new LifeBuckets-made tracker, preserving "relevant data, formulas, formatting, history and spreadsheet functionality", and the result is validated. LifeBuckets reads nothing outside the registered folder: the user first moves or copies the old tracker into their shared folder, and no exception exists for files outside it. A native `files.copy` needs `drive.file` access to the source, which an adopted tracker never gives without a Picker, so the tabs are copied with the Sheets API instead (06's C4b).

**Status.** ASFG-05, 14 December 2026, during SPRINT-013. Planning only; 06's C4 picks the method. The old tracker is never changed.

```mermaid
flowchart LR
    u["User moves or copies<br/>the old tracker into the folder"] --> c["Member's grant creates<br/>an empty tracker there"]
    c --> t["Integration account copies<br/>each tab with copyTo"]
    t --> r["Member's grant restores names,<br/>order, ranges, protections"]
    r --> v{"Both read<br/>and compared"}
    v -- match --> s["One transaction switches<br/>to the new tracker"]
    v -- mismatch --> k["Old stays active; new is<br/>kept, marked, reported"]
```

*Figure: Copy the tabs as the account, restore and check as the member, then switch. Nothing outside the folder is read, and nothing is deleted on either path.*

## The method, C4b, and its fallbacks

1. **Inside the folder first.** Until the old tracker is inside the registered folder, the member stays `linked_no_folder` at the `tracker-outside` step, and LifeBuckets reads nothing of it. The source's fingerprint is taken for `changed_during_copy`. Before consent, the copy offer says plainly that LifeBuckets reads the whole old tracker, makes a new one, leaves the old one unchanged, and does not carry comments, scripts or collaborators.
2. **Create.** The member's grant creates an empty tracker in the folder, tagged, so its later Close copies are native.
3. **Copy the tabs.** The integration account can read the source and edit the new file through the folder share. It calls `spreadsheets.sheets.copyTo` for each tab, in order, in one pass on the shared quota. This is the only time it writes the tracker, and it happens before the switch.
4. **Restore.** The member's grant renames the tabs to the source's titles (Google does not document the titles copyTo gives) and sets their order. Nothing is deleted, not even the new file's empty default tab, because copyTo always adds a tab and cannot fill an existing one. That tab is renamed "About this migration" and placed last; the comparison skips it. The member's grant then recreates what copyTo leaves behind: named ranges pointing at the new tabs' sheet IDs, protected ranges, developer metadata, locale and time zone, and row and column sizes if C4 confirms copyTo drops them.
5. **Validate.** Both trackers are read in full, with the grid paths named in `fields`, since Google ignores `includeGridData` when a field mask is set. Grid data is held in memory only, and no cell content is logged. They are compared tab by tab. Every formula that reads another tab is re-entered from the source's text after all renames, even when its text already matches, so Sheets resolves it again; 06's first C4b run showed equal text with unresolved results. A mismatch keeps the old tracker active and the new one marked "(not verified)".
6. **Switch.** One transaction records the new tracker. "About this migration" links to the old file, which keeps its version history, and records the validation result; the user may remove the tab. If Pablo prefers no extra tab, the default tab instead becomes the first source tab, filled by the rebuild's steps, with only the other tabs copied.

**Fallbacks, only if C4b loses a kept item.**
- C4c: the account exports the source as xlsx, held in memory only, and the member's grant imports it as a Sheet. Google limits the export to 10 MB, so 06 records the tracker's size; the import first checks `about.importFormats`. Google states no fidelity for the conversion.
- C4d: the full rebuild from a full grid read with `batchUpdate`, which 05 drafted first. Pivot tables are written with `updateCells`, as Google documents; rebuilding charts from their specs is unverified. 06 runs it only if both fail.
- Size (09): C4b about 3–4 days, the rebuild about 6–8, either in the new `server/gwi/sheet_copy.py`.

## What is kept, and what is not

| Kept, compared by C4 (Google documents none of what copyTo carries) | Not kept, and why (expected; C4 confirms) |
| --- | --- |
| Values, formulas and their results; number and date formats (per C4) | Version history: it stays with the old file, which the new tracker links to |
| Fonts, colours, borders, widths, heights, frozen rows, merges, notes (per C4) | Comments: Drive keeps them on the old file |
| Data validation, conditional formatting, banding, filter views (per C4) | Apps Script bound to the old file |
| Charts and pivot tables, including cross-tab sources (per C4) | Direct collaborators: the new file has none of its own, though it inherits the folder's sharing |
| Tab names, order, colours and hidden tabs; named and protected ranges; locale and time zone (restored) | Images placed over cells, if copyTo drops them (C4 records it) |
| LifeBuckets' tabs, History and developer metadata (copied or restored) | `IMPORTRANGE` links, which the user must allow again; and other files' links to the old one |

**C4, agreed with 06 (its page 26).** T1's "Adopted tracker" carries formulas across tabs, a named range, validation, a conditional format and a chart. 05 asks 06 to add a protected range, a filter view and a pivot table. C4b passes if every kept row compares equal after the restore. C4a's expected failure records why `files.copy` is not used.
