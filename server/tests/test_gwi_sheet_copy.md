# Tracker copy tests

[Source: test_gwi_sheet_copy.py](test_gwi_sheet_copy.py) checks [the tracker copy](../gwi/sheet_copy.md) against a fake Sheets world built from [the fixture](../../tests/fixtures/adopted-tracker.md). The fake copyTo names tabs itself, breaks references to tabs not copied yet, keeps other tabs' references pointing at the source, and carries no ranges, metadata, locale or time zone. Three switches add what 06's phase 1 run suggested (page 24, finding 5): `keep_text` keeps a broken reference's text but not its result, `drop_sizes` resets sizes, and `copies_named` brings a named range with the wrong range. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Tab copy | Titles from copyTo's answer are replaced by the source's; order restored; nothing deleted; broken formulas and the pivot fixed; every kept item compares yes; the original is untouched | S013-AC05, Q9 |
| One altered cell | A mismatch, the new file kept and marked, never deleted | S013-AC05 |
| Comparison | Names the item that differs, with counts and no title or value | S013-AC05 |
| About tab, IDs | The About tab is skipped; sheet IDs don't matter | |
| Fingerprint | Changes only with content, and holds no value | S013-AC05 |
| xlsx fallback | Checks the import format and the 10 MB limit | C4c |
| About tab | Holds the link and the verdict, and isn't added twice | |
| Import without the tab | The About tab is added last, nothing deleted, then written | 06's page 24, finding 6 |
| Text kept, result lost | Cross-tab formulas are re-entered after the renames; the diagnosis counts the errors the copy left | finding 5; 05's page 49 |
| Sizes dropped | The diagnosis counts the sizes the copy changed, then they are restored and every item compares yes | finding 5; 05's page 49 |
| Named range brought | A same-name range is updated, not added twice; the diagnosis names the differing key paths | finding 5; 05's page 49 |
| Named range renamed | A range the copy brought under another name at the same place is renamed, not added: one range, every item compares yes | 06's page 27, day 2 |
| Named range unmatched | A copied range matching no name and no place is counted as left over and kept; the source's is added | 06's page 27, day 2 |
| Diagnosis | A mismatch carries counts, lengths and key paths, never a title, a range's name or a value | S013-AC05 |
