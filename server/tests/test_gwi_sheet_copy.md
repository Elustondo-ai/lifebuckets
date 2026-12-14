# Tracker copy tests

[Source: test_gwi_sheet_copy.py](test_gwi_sheet_copy.py) checks [the tracker copy](../gwi/sheet_copy.md) against a fake Sheets world built from [the fixture](../../tests/fixtures/adopted-tracker.md). The fake copyTo names tabs itself, breaks references to tabs not copied yet, keeps other tabs' references pointing at the source, and carries no ranges, metadata, locale or time zone. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Tab copy | Titles from copyTo's answer are replaced by the source's; order restored; nothing deleted; broken formulas and the pivot fixed; every kept item compares yes; the original is untouched | S013-AC05, Q9 |
| One altered cell | A mismatch, the new file kept and marked, never deleted | S013-AC05 |
| Comparison | Names the item that differs, with counts and no title or value | S013-AC05 |
| About tab, IDs | The About tab is skipped; sheet IDs don't matter | |
| Fingerprint | Changes only with content, and holds no value | S013-AC05 |
| xlsx fallback | Checks the import format and the 10 MB limit | C4c |
| About tab | Holds the link and the verdict | |
