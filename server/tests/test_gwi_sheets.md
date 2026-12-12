# Sheets adapter tests

[Source: test_gwi_sheets.py](test_gwi_sheets.py) checks [the Sheets adapter](../gwi/sheets.md) against a simulated Drive with a Sheet already in the root that LifeBuckets neither made nor picked, the same Sheet outside the root, and a recorded tracker.

| Test | Shows | Criteria |
| --- | --- | --- |
| AC18, a Sheet | Found by name inside the root, read, and changed by exactly one write; the copy outside is neither read nor written, with no Sheets call on it | S012-AC18 |
| Recorded tracker | Read by its ID outside the root | S012-AC06 |
| Schema | `lifebuckets.schema` is unset, then 2, then 3 | 05's page 24 |
| Structure | Deleting a tab or inserting or deleting a row or column is refused with no write | S012-AC08 |
| Not a Sheet | A Doc can't be read as a Sheet | S012-AC08 |
