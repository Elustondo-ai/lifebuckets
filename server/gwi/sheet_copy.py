"""Moving an adopted tracker into a new LifeBuckets-made tracker, with its formulas and formatting (Pablo's Q9 and
Q9b; 05's page 49; 06's page 26, C4).

The old tracker must already be inside the registered folder: nothing outside it is read. The member's grant creates
an empty tracker in the folder. The integration account copies each tab into it with `spreadsheets.sheets.copyTo`,
the only time it writes the tracker, before any switch. The member's grant then renames each tab to its source's
title (taken from the sheet properties copyTo returns, since Google documents no title), restores the order, the
named and protected ranges, the developer metadata, the locale and the time zone, and, once every tab is copied and
renamed, rewrites each broken formula, chart source or pivot source from the source's text. After 06's phase 1 run
(page 24, finding 5; 05's page 49) it also re-enters every formula that reads another tab or a named range, even when
its text already matches, since a reference made before its tab had its name stays unresolved; recreates the named
ranges against the new sheet IDs, updating one the copy brought rather than adding a second, and renaming one the copy
brought under another name at the same place (06's page 27, day 2), so a range is added only when nothing matches and
a copied range left over is counted, never deleted; and restores each row's
and column's size where the copy differs. Before restoring, it records a diagnosis of what the copy itself kept, in
counts and lengths only. No tab is ever deleted: the new file's empty default tab becomes "About this migration",
placed last, and the comparison skips it; a file without one (an import) gets it added. If the tab copy loses a kept
item, C4c exports the source as xlsx (held in memory only) and the member's grant imports it.

Both trackers are read in full with the grid paths named in `fields` (Google ignores `includeGridData` when a field
mask is set), held in memory only, and compared item by item against 05's kept rows. Only counts, verdicts and hashes
leave this module: never a cell's content, a formula, a range's name or a tab title. Tabs are named by their order.
"""
import copy
import hashlib
import json
import re
from collections import Counter

ABOUT_TAB = "About this migration"
CELL_FIELDS = "userEnteredValue,effectiveValue,userEnteredFormat,note,dataValidation,pivotTable"
GRID_FIELDS = ("spreadsheetId,properties(title,locale,timeZone),namedRanges,developerMetadata,"
               "sheets(properties,merges,conditionalFormats,filterViews,basicFilter,protectedRanges,charts,"
               "bandedRanges,developerMetadata,data(startRow,startColumn,rowMetadata(pixelSize,hiddenByUser),"
               f"columnMetadata(pixelSize,hiddenByUser),rowData(values({CELL_FIELDS}))))")
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
EXPORT_LIMIT = 10 * 1024 * 1024
BATCH = 500   # requests per batchUpdate
# 05's page 49: what C4 compares, in order.
KEPT = ("values", "formulas", "results", "numberFormats", "styles", "sizes", "frozen", "merges", "notes", "validation",
        "conditionalFormats", "banding", "filterViews", "charts", "pivots", "tabs", "namedRanges", "protectedRanges",
        "localeTimeZone", "developerMetadata")
_IDS = {"chartId", "filterViewId", "bandedRangeId", "protectedRangeId", "namedRangeId", "metadataId", "objectId",
        "editors", "requestingUserCanEdit"}


def _canon(value, titles):
    """`value` with every sheet ID replaced by its sheet's title and every object ID dropped, so two files compare."""
    if isinstance(value, dict):
        found = {}
        for key, item in value.items():
            if key in _IDS:
                continue
            if key in ("sheetId", "sourceSheetId") and isinstance(item, int):
                found["sheet"] = titles.get(item, "?")
            else:
                found[key] = _canon(item, titles)
        return found
    if isinstance(value, list):
        return [_canon(item, titles) for item in value]
    return value


def _cells(sheet):
    """`{(row, column): cell}` for every cell a grid read returned."""
    found = {}
    for block in sheet.get("data") or []:
        top, left = block.get("startRow", 0), block.get("startColumn", 0)
        for r, row in enumerate(block.get("rowData") or []):
            for c, cell in enumerate(row.get("values") or []):
                if cell:
                    found[(top + r, left + c)] = cell
    return found


def _sizes(sheet):
    rows, cols = [], []
    for block in sheet.get("data") or []:
        rows += [(block.get("startRow", 0) + i, m.get("pixelSize"), m.get("hiddenByUser", False))
                 for i, m in enumerate(block.get("rowMetadata") or [])]
        cols += [(block.get("startColumn", 0) + i, m.get("pixelSize"), m.get("hiddenByUser", False))
                 for i, m in enumerate(block.get("columnMetadata") or [])]
    return {"rows": rows, "columns": cols}


def kept(doc, skip=(ABOUT_TAB,)):
    """Each kept item of a spreadsheet read with GRID_FIELDS, keyed by tab title, with sheet IDs as titles."""
    sheets = [s for s in doc.get("sheets") or [] if (s.get("properties") or {}).get("title") not in skip]
    titles = {s["properties"]["sheetId"]: s["properties"]["title"] for s in doc.get("sheets") or []}
    items = {name: {} for name in KEPT}
    for order, sheet in enumerate(sheets):
        props, title = sheet["properties"], sheet["properties"]["title"]
        cells = _cells(sheet)
        uev = {k: c.get("userEnteredValue") for k, c in cells.items() if c.get("userEnteredValue") is not None}
        items["values"][title] = {str(k): v for k, v in uev.items() if "formulaValue" not in v}
        items["formulas"][title] = {str(k): v["formulaValue"] for k, v in uev.items() if "formulaValue" in v}
        items["results"][title] = {str(k): c["effectiveValue"] for k, c in cells.items() if "effectiveValue" in c}
        fmt = {k: c.get("userEnteredFormat") or {} for k, c in cells.items()}
        items["numberFormats"][title] = {str(k): f["numberFormat"] for k, f in fmt.items() if "numberFormat" in f}
        items["styles"][title] = {str(k): {n: f[n] for n in ("textFormat", "backgroundColor", "backgroundColorStyle",
                                                              "borders", "horizontalAlignment", "wrapStrategy") if n in f}
                                  for k, f in fmt.items() if f}
        items["notes"][title] = {str(k): c["note"] for k, c in cells.items() if "note" in c}
        items["validation"][title] = {str(k): _canon(c["dataValidation"], titles) for k, c in cells.items()
                                      if "dataValidation" in c}
        items["pivots"][title] = {str(k): _canon(c["pivotTable"], titles) for k, c in cells.items() if "pivotTable" in c}
        items["sizes"][title] = _sizes(sheet)
        grid = props.get("gridProperties") or {}
        items["frozen"][title] = [grid.get("frozenRowCount", 0), grid.get("frozenColumnCount", 0)]
        for name, key in (("merges", "merges"), ("conditionalFormats", "conditionalFormats"), ("banding", "bandedRanges"),
                          ("charts", "charts"), ("protectedRanges", "protectedRanges"),
                          ("developerMetadata", "developerMetadata")):
            items[name][title] = _canon(sheet.get(key) or [], titles)
        items["filterViews"][title] = _canon([*(sheet.get("filterViews") or []),
                                              *([sheet["basicFilter"]] if sheet.get("basicFilter") else [])], titles)
        items["tabs"][title] = [order, bool(props.get("hidden")), _canon(props.get("tabColorStyle") or
                                                                         props.get("tabColor") or {}, titles)]
    items["namedRanges"]["*"] = sorted((_canon(n, titles) for n in doc.get("namedRanges") or []),
                                       key=lambda n: json.dumps(n, sort_keys=True))
    props = doc.get("properties") or {}
    items["localeTimeZone"]["*"] = [props.get("locale"), props.get("timeZone")]
    items["developerMetadata"]["*"] = _canon(doc.get("developerMetadata") or [], titles)
    return items


def compare(source, target):
    """Per kept item: yes, partial or no, with counts only. A tab missing from either side counts against every item."""
    a, b = kept(source), kept(target)
    verdicts = {}
    for name in KEPT:
        keys = set(a[name]) | set(b[name])
        same = sum(json.dumps(a[name].get(k), sort_keys=True) == json.dumps(b[name].get(k), sort_keys=True) for k in keys)
        verdicts[name] = {"result": "yes" if same == len(keys) else ("partial" if same else "no"),
                          "tabs": len(keys), "differ": len(keys) - same}
    return verdicts


def _paths(a, b, prefix=""):
    """The key paths where two structures differ: schema field names only, never their values."""
    if isinstance(a, dict) and isinstance(b, dict):
        found = set()
        for key in set(a) | set(b):
            found |= _paths(a.get(key), b.get(key), f"{prefix}.{key}" if prefix else key)
        return found
    return set() if json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True) else {prefix or "."}


def _size_diff(want, got):
    """Counts for one dimension of one tab: the lengths on both sides and how the shared indices differ."""
    common = min(len(want), len(got))
    usual = Counter(size for _, size, _ in got).most_common(1)
    usual = usual[0][0] if usual else None
    sizes = [i for i in range(common) if want[i][1] is not None and want[i][1] != got[i][1]]
    return {"lengths": [len(want), len(got)], "sizeDiffer": len(sizes),
            "hiddenDiffer": sum(want[i][2] != got[i][2] for i in range(common)),
            "toUsual": sum(got[i][1] == usual for i in sizes)}


def _errors(sheet):
    return sum("errorValue" in (c.get("effectiveValue") or {}) for c in _cells(sheet).values())


def diagnose(source, target, skip=(ABOUT_TAB,)):
    """What differs in sizes, named ranges and formula results, in counts, lengths and key paths only (06's page 24,
    finding 5). Tabs are matched by title and named by their order in the source."""
    mine = {s["properties"]["title"]: s for s in target.get("sheets") or []
            if s["properties"]["title"] not in skip}
    tabs = []
    for order, sheet in enumerate(source.get("sheets") or []):
        got = mine.get(sheet["properties"]["title"])
        if got is None:
            tabs.append({"tab": order, "missing": True})
            continue
        a, b = _sizes(sheet), _sizes(got)
        grid_a, grid_b = (sheet["properties"].get("gridProperties") or {}), (got["properties"].get("gridProperties") or {})
        tabs.append({"tab": order, "rows": _size_diff(a["rows"], b["rows"]), "columns": _size_diff(a["columns"], b["columns"]),
                     "grid": [[grid_a.get("rowCount"), grid_a.get("columnCount")],
                              [grid_b.get("rowCount"), grid_b.get("columnCount")]],
                     "errors": [_errors(sheet), _errors(got)]})
    titles_a = {s["properties"]["sheetId"]: s["properties"]["title"] for s in source.get("sheets") or []}
    titles_b = {s["properties"]["sheetId"]: s["properties"]["title"] for s in target.get("sheets") or []}
    want = {n.get("name"): _canon(n, titles_a) for n in source.get("namedRanges") or []}
    got = {n.get("name"): _canon(n, titles_b) for n in target.get("namedRanges") or []}
    paths = set()
    for name in set(want) & set(got):
        paths |= _paths(want[name], got[name])
    return {"tabs": tabs, "namedRanges": {"source": len(want), "target": len(target.get("namedRanges") or []),
                                          "sameName": len(set(want) & set(got)), "keysDiffer": sorted(paths)}}


def _runs(want, got, sheet_id, dimension):
    """updateDimensionProperties for each run of indices whose size or hidden state differs, from the source's."""
    requests, i, common = [], 0, min(len(want), len(got))
    while i < common:
        if want[i][1] is None or (want[i][1], want[i][2]) == (got[i][1], got[i][2]):
            i += 1
            continue
        j = i + 1
        while j < common and want[j][1:] == want[i][1:] and want[j][1:] != got[j][1:]:
            j += 1
        requests.append({"updateDimensionProperties": {
            "range": {"sheetId": sheet_id, "dimension": dimension, "startIndex": i, "endIndex": j},
            "properties": {"pixelSize": want[i][1], "hiddenByUser": bool(want[i][2])}, "fields": "pixelSize,hiddenByUser"}})
        i = j
    return requests


def _cross_tab(formula, names):
    """Whether a formula reads another tab or a named range, so it is re-entered after every tab has its name."""
    return "!" in formula or any(re.search(r"(?<![\w.])" + re.escape(n) + r"(?![\w.])", formula, re.IGNORECASE)
                                 for n in names if n)


def fingerprint(doc, meta=None, revisions=None):
    """Hashes of the source, for `changed_during_copy` and to show the original untouched: its modified time, its
    revision count, and every tab's values and formulas. Never the values themselves."""
    rows = []
    for sheet in doc.get("sheets") or []:
        title = sheet["properties"]["title"]
        for (r, c), cell in sorted(_cells(sheet).items()):
            rows.append([title, r, c, cell.get("userEnteredValue"), cell.get("effectiveValue")])
    return {"content": hashlib.sha256(json.dumps(rows, sort_keys=True).encode()).hexdigest()[:16],
            "modified": hashlib.sha256(str((meta or {}).get("modifiedTime")).encode()).hexdigest()[:8],
            "revisions": revisions}


def _map(value, ids):
    """`value` with source sheet IDs replaced by the target's, through `ids`, and object IDs dropped for a new add."""
    if isinstance(value, dict):
        return {key: (ids.get(item, item) if key in ("sheetId", "sourceSheetId") else _map(item, ids))
                for key, item in value.items() if key not in _IDS}
    if isinstance(value, list):
        return [_map(item, ids) for item in value]
    return value


def _same(got, want):
    """Whether a target structure already equals the wanted one, sheet IDs included and object IDs ignored."""
    return json.dumps(_map(got, {}), sort_keys=True) == json.dumps(want, sort_keys=True)


class SheetCopy:
    """C4b and C4c for one source tracker. `account` and `member` are identity-bound clients offering sheets_get,
    sheets_copy_to, sheets_batch, export_xlsx, upload_sheet, import_formats, comments_count, revisions and file_meta."""

    def __init__(self, account, member):
        self.account, self.member = account, member

    async def read(self, client, file_id, item):
        return await client.sheets_get(file_id, GRID_FIELDS, item=item)

    async def snapshot(self, source_id):
        """The source's grid read and fingerprint, plus its comment and revision counts, as the account."""
        doc = await self.read(self.account, source_id, "source")
        meta = await self.account.file_meta(source_id, item="source")
        revisions = await self.account.revisions(source_id, item="source")
        comments = await self.account.comments_count(source_id, item="source")
        return doc, {**fingerprint(doc, meta, revisions), "comments": comments}

    async def copy_tabs(self, source_doc, source_id, target_id):
        """C4b. Returns facts: the titles Google gave (for the proof's evidence only), and how many references were
        fixed. The target is a Sheet the member's grant made in the folder."""
        target = await self.read(self.member, target_id, "new tracker")
        default = target["sheets"][0]["properties"]["sheetId"]
        given, ids = [], {}
        for sheet in source_doc.get("sheets") or []:
            props = await self.account.sheets_copy_to(source_id, sheet["properties"]["sheetId"], target_id,
                                                      item="tab copy")
            given.append(props.get("title"))
            ids[sheet["properties"]["sheetId"]] = props["sheetId"]
        count = len(source_doc.get("sheets") or [])
        restore = [{"updateSheetProperties": {"properties": {"sheetId": ids[s["properties"]["sheetId"]],
                    "title": s["properties"]["title"], "index": i, "hidden": bool(s["properties"].get("hidden")),
                    **({"tabColorStyle": s["properties"]["tabColorStyle"]} if s["properties"].get("tabColorStyle") else {})},
                    "fields": "title,index,hidden" + (",tabColorStyle" if s["properties"].get("tabColorStyle") else "")}}
                   for i, s in enumerate(source_doc.get("sheets") or [])]
        restore.append({"updateSheetProperties": {"properties": {"sheetId": default, "title": ABOUT_TAB, "index": count},
                                                  "fields": "title,index"}})
        await self.member.sheets_batch(target_id, restore, item="restore tabs")
        copied = await self.read(self.member, target_id, "new tracker")
        after_copy = diagnose(source_doc, copied)   # what copyTo kept by itself, before anything is restored
        extra, named = self._named_requests(source_doc.get("namedRanges") or [], copied.get("namedRanges") or [], ids)
        for sheet in source_doc.get("sheets") or []:
            extra += [{"addProtectedRange": {"protectedRange": _map(p, ids)}} for p in sheet.get("protectedRanges") or []]
        extra += [{"createDeveloperMetadata": {"developerMetadata": _map(m, ids)}}
                  for m in source_doc.get("developerMetadata") or []]
        props = source_doc.get("properties") or {}
        extra.append({"updateSpreadsheetProperties": {"properties": {"locale": props.get("locale"),
                      "timeZone": props.get("timeZone")}, "fields": "locale,timeZone"}})
        sizes = self._size_requests(source_doc, copied)
        await self._batch(target_id, extra + sizes, "restore ranges")
        fixed = await self.fix_references(source_doc, target_id, ids)
        return {"givenTitles": given, "tabs": count, "fixed": fixed, "afterCopy": after_copy,
                "restored": {"namedRanges": named, "sizeRequests": sum("updateDimensionProperties" in r for r in sizes),
                             "gridAppends": sum("appendDimension" in r for r in sizes)}}

    @staticmethod
    def _named_requests(wanted_ranges, copied_ranges, ids):
        """Restores the source's named ranges on the copy (06's page 27, day 2): a range copyTo brought under the same
        name is updated where its range differs; one it brought under another name at the same place is renamed; only
        a name nothing matches is added. A copied range left unmatched is counted, never deleted."""
        requests, named = [], {"updated": 0, "renamed": 0, "added": 0, "leftOver": 0}
        by_name = {n.get("name"): n for n in copied_ranges}
        used = {by_name[w.get("name")]["namedRangeId"] for w in wanted_ranges if w.get("name") in by_name}
        for wanted in wanted_ranges:
            mapped = _map(wanted, ids)
            there = by_name.get(wanted.get("name"))
            if there is not None:
                if not _same(there.get("range"), mapped.get("range")):
                    requests.append({"updateNamedRange": {"namedRange": {"namedRangeId": there["namedRangeId"],
                                     "name": wanted.get("name"), "range": mapped.get("range")}, "fields": "range"}})
                    named["updated"] += 1
                continue
            placed = next((n for n in copied_ranges if n["namedRangeId"] not in used
                           and _same(n.get("range"), mapped.get("range"))), None)
            if placed is not None:
                used.add(placed["namedRangeId"])
                requests.append({"updateNamedRange": {"namedRange": {"namedRangeId": placed["namedRangeId"],
                                 "name": wanted.get("name")}, "fields": "name"}})
                named["renamed"] += 1
            else:
                requests.append({"addNamedRange": {"namedRange": mapped}})
                named["added"] += 1
        named["leftOver"] = sum(n["namedRangeId"] not in used for n in copied_ranges)
        return requests, named

    def _size_requests(self, source_doc, target):
        """Restores row and column sizes and hidden states where the copy differs, and appends rows or columns where
        its grid is smaller. Nothing is deleted, so a larger grid is only reported."""
        mine = {s["properties"]["title"]: s for s in target.get("sheets") or []}
        requests = []
        for sheet in source_doc.get("sheets") or []:
            got = mine.get(sheet["properties"]["title"])
            if got is None:
                continue
            sheet_id = got["properties"]["sheetId"]
            a, b = _sizes(sheet), _sizes(got)
            for key, dimension in (("rows", "ROWS"), ("columns", "COLUMNS")):
                short = len(a[key]) - len(b[key])
                if short > 0 and b[key]:
                    requests.append({"appendDimension": {"sheetId": sheet_id, "dimension": dimension, "length": short}})
                    b[key] = b[key] + [(len(b[key]) + i, None, False) for i in range(short)]
                requests += _runs(a[key], b[key], sheet_id, dimension)
        return requests

    async def _batch(self, target_id, requests, item):
        for start in range(0, len(requests), BATCH):
            await self.member.sheets_batch(target_id, requests[start:start + BATCH], item=item)

    async def fix_references(self, source_doc, target_id, ids):
        """After every tab is copied and renamed: rewrites each formula, chart source or pivot source that differs
        from the source's, from the source's own text, and re-enters every formula that reads another tab or a named
        range even when its text matches (05's page 49). Returns how many of each were fixed or re-entered."""
        target = await self.read(self.member, target_id, "new tracker")
        by_title = {s["properties"]["title"]: s for s in target.get("sheets") or []}
        names = [n.get("name") for n in source_doc.get("namedRanges") or []]
        requests, fixed = [], {"formulas": 0, "reentered": 0, "charts": 0, "pivots": 0}
        for sheet in source_doc.get("sheets") or []:
            title, mine = sheet["properties"]["title"], by_title.get(sheet["properties"]["title"])
            if mine is None:
                continue
            theirs = _cells(mine)
            for (r, c), cell in _cells(sheet).items():
                want = (cell.get("userEnteredValue") or {}).get("formulaValue")
                pivot = cell.get("pivotTable")
                got = theirs.get((r, c), {})
                fields, value = [], {}
                if want is not None and (got.get("userEnteredValue") or {}).get("formulaValue") != want:
                    fields.append("userEnteredValue")
                    value["userEnteredValue"] = {"formulaValue": want}
                    fixed["formulas"] += 1
                elif want is not None and _cross_tab(want, names):
                    fields.append("userEnteredValue")
                    value["userEnteredValue"] = {"formulaValue": want}
                    fixed["reentered"] += 1
                if pivot is not None and _same(got.get("pivotTable"), _map(pivot, ids)) is False:
                    fields.append("pivotTable")
                    value["pivotTable"] = _map(pivot, ids)
                    fixed["pivots"] += 1
                if fields:
                    requests.append({"updateCells": {"rows": [{"values": [value]}], "fields": ",".join(fields),
                                     "start": {"sheetId": mine["properties"]["sheetId"], "rowIndex": r,
                                               "columnIndex": c}}})
            source_charts, target_charts = sheet.get("charts") or [], mine.get("charts") or []
            for want, got in zip(source_charts, target_charts):
                spec = _map(want.get("spec") or {}, ids)
                if _same(got.get("spec"), spec) is False:
                    requests.append({"updateChartSpec": {"chartId": got["chartId"], "spec": spec}})
                    fixed["charts"] += 1
        await self._batch(target_id, requests, "fix references")
        return fixed

    async def export_import(self, source_id, name, folder_id):
        """C4c: the account exports xlsx, held in memory only; the member's grant imports it as a Sheet, after
        checking Drive accepts the conversion. Returns the new file's metadata and the export's size."""
        formats = await self.member.import_formats(item="import formats")
        if "application/vnd.google-apps.spreadsheet" not in (formats.get(XLSX) or []):
            return None, {"importable": False}
        data = await self.account.export_xlsx(source_id, item="xlsx export")
        size = len(data)
        if size > EXPORT_LIMIT:
            return None, {"importable": True, "bytes": size, "tooLarge": True}
        made = await self.member.upload_sheet(name, folder_id, data, item="xlsx import")
        return made, {"importable": True, "bytes": size}

    async def write_about(self, target_id, source_url, verdict):
        """The "About this migration" tab: where the tracker came from and how it compared. No cell content. A file
        without the tab, such as C4c's import, gets it added last first (06's page 24, finding 6). Returns whether it
        was added."""
        doc = await self.member.sheets_get(target_id, "sheets(properties(sheetId,title,index))", item="about tab")
        sheets = doc.get("sheets") or []
        added = all((s.get("properties") or {}).get("title") != ABOUT_TAB for s in sheets)
        if added:
            await self.member.sheets_batch(target_id, [{"addSheet": {"properties": {"title": ABOUT_TAB,
                                                                                    "index": len(sheets)}}}], item="about tab")
        rows = [["This tracker was copied from your earlier tracker, which stays unchanged."], [source_url],
                ["Validation: " + verdict]]
        await self.member.sheets_values(target_id, f"'{ABOUT_TAB}'!A1:A3", rows, item="about tab")
        return added

    async def validate(self, source_doc, target_id, before, source_id):
        """Reads the new tracker, compares every kept item, and takes the source's fingerprint again."""
        target = await self.read(self.member, target_id, "new tracker")
        verdicts = compare(source_doc, target)
        _, after = await self.snapshot(source_id)
        untouched = {k: before.get(k) == after.get(k) for k in ("content", "modified", "revisions", "comments")}
        passed = all(v["result"] == "yes" for v in verdicts.values())
        found = {"verdict": "pass" if passed else "mismatch", "kept": verdicts, "originalUntouched": untouched}
        if not passed:
            found["diagnosis"] = diagnose(source_doc, target)
        return found
