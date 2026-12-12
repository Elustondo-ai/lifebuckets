# Docs adapter tests

[Source: test_gwi_docs.py](test_gwi_docs.py) checks [the Docs adapter](../gwi/docs.md) for S012-AC18 against a simulated Drive: a Doc another app made in a subfolder of the root, never tagged by LifeBuckets, and the same Doc in a folder outside the root.

| Test | Shows | Criteria |
| --- | --- | --- |
| Found and changed once | Found by name and type inside the root, its known text read, one marker appended, one revision | S012-AC18 |
| Outside left alone | Not found, and reading or appending answers `outside_root`; its text and revisions are unchanged and no Docs call names it | S012-AC18 |
| Only read and append | The adapter offers nothing else; appended text is 1 to 1,000 characters; a Sheet isn't a Doc | 05's page 30 |
