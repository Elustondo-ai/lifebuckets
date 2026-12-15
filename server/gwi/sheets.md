# Sheets adapter

[Source: sheets.py](sheets.py) gives the tracker code a member's own spreadsheets, under the member's grant, inside the root or as their recorded tracker (05's pages 24 and 30).

| Name | Responsibility |
| --- | --- |
| `GoogleSheetsApi(http)` | Sheets v4 over REST with the member's token: `read_ranges` (unformatted), `write_range` (RAW), `sheet_grid`, `batch_update`, and `metadata(key)` through developer-metadata search |
| `MemberSheets(api, drive)` | The tracker's Google interface: `tab_titles`, `read_ranges`, `sheet_grid`, `write_range`, `write_cell`, `batch_update`, plus `schema` and `set_schema` for `lifebuckets.schema`. The first call on a file passes the Drive adapter's boundary check and must find a Sheet, and keeps the identity its routing gave (the member's grant for a tracker LifeBuckets made, else the integration account, in SPRINT-013's flow); every call is gated and recorded in the audit with that identity |

- **Structure stays.** A batch that would delete or insert a tab, row or column is refused with `operation_not_allowed` (S012-AC08). A batch of developer-metadata requests counts as `sheets.metadata`, anything else as `sheets.write`.
- **The schema version** is spreadsheet-level developer metadata `lifebuckets.schema`, a whole number, created or updated in place.
- `add_lifebuckets_tab` is refused: a member's tracker gets its tabs when setup creates it.

Tests: [test_gwi_sheets.md](../tests/test_gwi_sheets.md).
