"""The adopted tracker's copy (05's page 49; 06's page 26, C4) against a fake Sheets world built from the fixture. The
fake copyTo behaves as Google is expected to and as C4 must cope with: it names each tab itself, leaves a reference to
a tab not copied yet broken, keeps references to other tabs pointing at the source, and carries no named range,
protected range, developer metadata, locale or time zone. Three switches add what 06's phase 1 run suggested
(page 24, finding 5): `keep_text` keeps a broken reference's text but not its result, `drop_sizes` resets row and
column sizes, and `copies_named` brings a named range along with the wrong range. Day 2 (06's page 27) adds
`renames_named`: copyTo brings the range at its place but under another name. No live call."""
import copy
import json
import re
from pathlib import Path

import pytest
from server.gwi import GoogleError
from server.gwi.sheet_copy import ABOUT_TAB, KEPT, XLSX, SheetCopy, compare, fingerprint, kept

FIXTURE = json.loads((Path(__file__).resolve().parents[2] / "tests/fixtures/adopted-tracker.json").read_text())


class World:
    def __init__(self):
        self.docs = {"source": copy.deepcopy(FIXTURE)}
        self.meta = {"source": {"modifiedTime": "2026-12-14T10:00:00Z"}}
        self.revisions, self.comments, self.batches = {"source": 4}, {"source": 1}, []
        self.next_id = 1000
        self.keep_text = self.drop_sizes = self.copies_named = self.renames_named = False

    def empty(self, file_id):
        self.docs[file_id] = {"spreadsheetId": file_id, "properties": {"title": "New", "locale": "en_US",
                              "timeZone": "Etc/GMT"}, "sheets": [{"properties": {"sheetId": 0, "title": "Sheet1",
                              "index": 0, "gridProperties": {"rowCount": 1000, "columnCount": 26}}}]}

    def sheet(self, doc, sheet_id):
        return next(s for s in doc["sheets"] if s["properties"]["sheetId"] == sheet_id)

    def copy_to(self, source, sheet_id, target):
        src, dst = self.docs[source], self.docs[target]
        sheet = copy.deepcopy(self.sheet(src, sheet_id))
        self.next_id += 1
        new_id = self.next_id
        titles_now = {s["properties"]["title"] for s in dst["sheets"]}

        def remap(value):
            if isinstance(value, dict):
                return {k: (new_id if k in ("sheetId",) and v == sheet_id else remap(v)) for k, v in value.items()}
            if isinstance(value, list):
                return [remap(v) for v in value]
            return value
        sheet = remap(sheet)
        for block in sheet.get("data") or []:
            for row in block.get("rowData") or []:
                for cell in row.get("values") or []:
                    formula = (cell.get("userEnteredValue") or {}).get("formulaValue")
                    for ref in re.findall(r"([A-Za-z]+)!", formula or ""):
                        if ref not in titles_now:
                            if not self.keep_text:
                                cell["userEnteredValue"] = {"formulaValue": "=#REF!"}
                            cell["effectiveValue"] = {"errorValue": {"type": "REF"}}
        if self.drop_sizes:
            for block in sheet.get("data") or []:
                for key, size in (("rowMetadata", 21), ("columnMetadata", 100)):
                    block[key] = [{"pixelSize": size} for _ in block.get(key) or []]
        if self.copies_named:
            for named in src.get("namedRanges") or []:
                if named["range"]["sheetId"] == sheet_id:
                    self.next_id += 1
                    dst.setdefault("namedRanges", []).append({"namedRangeId": f"copied{self.next_id}",
                                                             "name": named["name"], "range": {"sheetId": new_id}})
        if self.renames_named:
            for named in src.get("namedRanges") or []:
                if named["range"]["sheetId"] == sheet_id:
                    self.next_id += 1
                    dst.setdefault("namedRanges", []).append({"namedRangeId": f"copied{self.next_id}",
                        "name": named["name"] + "1", "range": {**named["range"], "sheetId": new_id}})
        sheet.pop("protectedRanges", None)
        sheet.pop("developerMetadata", None)
        sheet["properties"].update(sheetId=new_id, title="Copy of " + sheet["properties"]["title"],
                                   index=len(dst["sheets"]), hidden=False)
        sheet["properties"].pop("tabColorStyle", None)
        dst["sheets"].append(sheet)
        return {"sheetId": new_id, "title": sheet["properties"]["title"], "index": sheet["properties"]["index"]}

    def batch(self, file_id, requests):
        doc = self.docs[file_id]
        self.batches.append([next(iter(r)) for r in requests])
        for request in requests:
            kind, body = next(iter(request.items()))
            if kind == "deleteSheet":
                raise AssertionError("no tab is ever deleted")
            if kind == "updateSheetProperties":
                props = self.sheet(doc, body["properties"]["sheetId"])["properties"]
                for field in body["fields"].split(","):
                    props[field] = body["properties"][field]
            elif kind == "addNamedRange":
                if any(n["name"] == body["namedRange"]["name"] for n in doc.get("namedRanges") or []):
                    raise GoogleError(400, "badRequest")   # Google refuses a second range with the same name
                doc.setdefault("namedRanges", []).append({"namedRangeId": f"added{len(self.batches)}",
                                                          **body["namedRange"]})
            elif kind == "updateNamedRange":
                named = next(n for n in doc["namedRanges"] if n["namedRangeId"] == body["namedRange"]["namedRangeId"])
                for field in body["fields"].split(","):
                    named[field] = body["namedRange"][field]
            elif kind == "updateDimensionProperties":
                rng = body["range"]
                block = self.sheet(doc, rng["sheetId"])["data"][0]
                key = "rowMetadata" if rng["dimension"] == "ROWS" else "columnMetadata"
                for i in range(rng["startIndex"], rng["endIndex"]):
                    block[key][i] = {k: v for k, v in body["properties"].items() if v is not False}
            elif kind == "appendDimension":
                raise AssertionError("the fake grid never shrinks")
            elif kind == "addSheet":
                self.next_id += 1
                doc["sheets"].append({"properties": {"sheetId": self.next_id, **body["properties"]}})
            elif kind == "addProtectedRange":
                rng = body["protectedRange"]
                self.sheet(doc, rng["range"]["sheetId"]).setdefault("protectedRanges", []).append(rng)
            elif kind == "createDeveloperMetadata":
                doc.setdefault("developerMetadata", []).append(body["developerMetadata"])
            elif kind == "updateSpreadsheetProperties":
                doc["properties"].update(body["properties"])
            elif kind == "updateCells":
                sheet = self.sheet(doc, body["start"]["sheetId"])
                r, c = body["start"]["rowIndex"], body["start"]["columnIndex"]
                block = sheet.setdefault("data", [{"startRow": 0, "startColumn": 0, "rowData": []}])[0]
                while len(block["rowData"]) <= r:
                    block["rowData"].append({"values": []})
                values = block["rowData"][r].setdefault("values", [])
                while len(values) <= c:
                    values.append({})
                cell = values[c]
                for field in body["fields"].split(","):
                    cell[field] = body["rows"][0]["values"][0][field]
                if "userEnteredValue" in body["fields"].split(","):
                    title = sheet["properties"]["title"]
                    truth = next((s for s in self.docs["source"]["sheets"] if s["properties"]["title"] == title), None)
                    found = truth and truth["data"][0]["rowData"][r]["values"][c].get("effectiveValue")
                    cell["effectiveValue"] = found if found and "formulaValue" in cell["userEnteredValue"] else \
                        {"numberValue": cell["userEnteredValue"].get("numberValue")}
            elif kind == "updateChartSpec":
                for sheet in doc["sheets"]:
                    for chart in sheet.get("charts") or []:
                        if chart["chartId"] == body["chartId"]:
                            chart["spec"] = body["spec"]
        return {}


class Client:
    def __init__(self, world, who):
        self.world, self.who, self.calls = world, who, []

    async def sheets_get(self, file_id, fields, item=None):
        assert "includeGridData" not in fields   # grid paths are named in the mask when the grid is read
        assert "rowData" in fields or fields == "sheets(properties(sheetId,title,index))"
        self.calls.append("get")
        return copy.deepcopy(self.world.docs[file_id])

    async def sheets_copy_to(self, source, sheet_id, target, item=None):
        assert self.who == "account"   # the account's only write
        return self.world.copy_to(source, sheet_id, target)

    async def sheets_batch(self, file_id, requests, item=None):
        assert self.who == "member" or file_id == "never"
        return self.world.batch(file_id, requests)

    async def sheets_values(self, file_id, cells, rows, item=None):
        title, a1 = cells.rsplit("!", 1)
        title = title.strip("'")
        if title == ABOUT_TAB:
            self.world.docs[file_id]["about"] = rows
            return
        sheet = next(s for s in self.world.docs[file_id]["sheets"] if s["properties"]["title"] == title)
        match = re.match(r"([A-Z]+)(\d+)", a1)
        column = sum((ord(ch) - 64) * 26 ** i for i, ch in enumerate(reversed(match.group(1)))) - 1
        self.world.batch(file_id, [{"updateCells": {"rows": [{"values": [{"userEnteredValue": {"stringValue": rows[0][0]}}]}],
                                                    "fields": "userEnteredValue", "start": {"sheetId": sheet["properties"]["sheetId"],
                                                    "rowIndex": int(match.group(2)) - 1, "columnIndex": column}}}])

    async def file_meta(self, file_id, item=None):
        return dict(self.world.meta[file_id])

    async def revisions(self, file_id, item=None):
        return self.world.revisions[file_id]

    async def comments_count(self, file_id, item=None):
        return self.world.comments[file_id]

    async def import_formats(self, item=None):
        return {XLSX: ["application/vnd.google-apps.spreadsheet"]}

    async def export_xlsx(self, file_id, item=None):
        return b"x" * 2048

    async def upload_sheet(self, name, folder, data, item=None):
        return {"id": "imported", "name": name}


@pytest.fixture
def world():
    w = World()
    w.empty("target")
    w.copy = SheetCopy(Client(w, "account"), Client(w, "member"))
    return w


async def test_the_tab_copy_restores_every_kept_item_and_leaves_the_original_untouched(world):
    source, before = await world.copy.snapshot("source")
    facts = await world.copy.copy_tabs(source, "source", "target")
    assert facts["tabs"] == 3 and facts["givenTitles"] == ["Copy of Daily", "Copy of Totals", "Copy of History"]
    assert facts["fixed"]["formulas"] >= 1 and facts["fixed"]["pivots"] == 1
    titles = [s["properties"]["title"] for s in sorted(world.docs["target"]["sheets"], key=lambda s: s["properties"]["index"])]
    assert titles == ["Daily", "Totals", "History", ABOUT_TAB]   # renamed, ordered, nothing deleted
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "pass", {k: v for k, v in result["kept"].items() if v["result"] != "yes"}
    assert set(result["kept"]) == set(KEPT) and all(result["originalUntouched"].values())
    assert world.docs["source"] == FIXTURE


async def test_one_altered_cell_is_a_mismatch_and_nothing_is_deleted(world):
    source, before = await world.copy.snapshot("source")
    await world.copy.copy_tabs(source, "source", "target")
    daily = next(s for s in world.docs["target"]["sheets"] if s["properties"]["title"] == "Daily")
    world.batch("target", [{"updateCells": {"rows": [{"values": [{"userEnteredValue": {"numberValue": 1}}]}],
                                            "fields": "userEnteredValue",
                                            "start": {"sheetId": daily["properties"]["sheetId"], "rowIndex": 1,
                                                      "columnIndex": 1}}}])
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "mismatch" and result["kept"]["values"]["result"] != "yes"
    assert "target" in world.docs and len(world.docs["target"]["sheets"]) == 4


def test_the_comparison_names_the_item_that_differs_with_counts_only():
    other = copy.deepcopy(FIXTURE)
    other["namedRanges"] = []
    other["properties"]["locale"] = "fr_CA"
    verdicts = compare(FIXTURE, other)
    assert verdicts["namedRanges"]["result"] == "no" and verdicts["localeTimeZone"]["result"] == "no"
    assert verdicts["formulas"]["result"] == "yes"
    assert "Daily" not in json.dumps(verdicts) and "Scores" not in json.dumps(verdicts)


def test_the_about_tab_is_skipped_and_ids_never_matter():
    other = copy.deepcopy(FIXTURE)
    for sheet in other["sheets"]:
        sheet["properties"]["sheetId"] += 5000
    other["sheets"].append({"properties": {"sheetId": 1, "title": ABOUT_TAB, "index": 3}})
    for name in ("namedRanges",):
        for item in other[name]:
            item["range"]["sheetId"] += 5000
    assert kept(FIXTURE)["tabs"] != {} and ABOUT_TAB not in kept(other)["tabs"]


def test_the_fingerprint_changes_only_when_content_changes():
    first = fingerprint(FIXTURE, {"modifiedTime": "t1"}, 4)
    assert fingerprint(copy.deepcopy(FIXTURE), {"modifiedTime": "t1"}, 4) == first
    changed = copy.deepcopy(FIXTURE)
    changed["sheets"][0]["data"][0]["rowData"][1]["values"][1]["userEnteredValue"] = {"numberValue": 1}
    assert fingerprint(changed, {"modifiedTime": "t1"}, 4)["content"] != first["content"]
    assert "Mind" not in json.dumps(first)


async def test_the_xlsx_fallback_checks_the_import_format_and_the_size_limit(world):
    made, facts = await world.copy.export_import("source", "Adopted tracker (C4c)", "folder")
    assert made["id"] == "imported" and facts == {"importable": True, "bytes": 2048}

    class NoImport(Client):
        async def import_formats(self, item=None):
            return {}
    blocked = SheetCopy(Client(world, "account"), NoImport(world, "member"))
    assert (await blocked.export_import("source", "x", "folder")) == (None, {"importable": False})

    class Huge(Client):
        async def export_xlsx(self, file_id, item=None):
            return b"x" * (10 * 1024 * 1024 + 1)
    big = SheetCopy(Huge(world, "account"), Client(world, "member"))
    made, facts = await big.export_import("source", "x", "folder")
    assert made is None and facts["tooLarge"] is True


async def test_the_about_tab_holds_the_link_and_the_verdict(world):
    source, _ = await world.copy.snapshot("source")
    await world.copy.copy_tabs(source, "source", "target")
    assert await world.copy.write_about("target", "https://docs.google.com/spreadsheets/d/source", "pass") is False
    assert world.docs["target"]["about"][2] == ["Validation: pass"]


async def test_a_file_without_the_about_tab_gets_it_added_last_and_nothing_deleted(world):
    world.docs["imported"] = copy.deepcopy(FIXTURE)   # C4c's import: no blank tab to rename (page 24, finding 6)
    assert await world.copy.write_about("imported", "https://docs.google.com/spreadsheets/d/source", "pass") is True
    titles = [s["properties"]["title"] for s in world.docs["imported"]["sheets"]]
    assert titles == ["Daily", "Totals", "History", ABOUT_TAB]
    assert world.docs["imported"]["sheets"][-1]["properties"]["index"] == 3
    assert world.docs["imported"]["about"][2] == ["Validation: pass"]


async def test_a_formula_whose_text_survived_but_not_its_result_is_re_entered_after_the_renames(world):
    world.keep_text = True   # 06's C4b: the text matched, the result didn't
    source, before = await world.copy.snapshot("source")
    facts = await world.copy.copy_tabs(source, "source", "target")
    assert facts["fixed"]["formulas"] == 0 and facts["fixed"]["reentered"] == 2
    assert [t["errors"] for t in facts["afterCopy"]["tabs"]] == [[0, 1], [0, 1], [0, 0]]
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "pass", result.get("diagnosis")


async def test_sizes_the_copy_drops_are_diagnosed_then_restored(world):
    world.drop_sizes = True
    source, before = await world.copy.snapshot("source")
    facts = await world.copy.copy_tabs(source, "source", "target")
    daily = facts["afterCopy"]["tabs"][0]
    assert daily["rows"]["sizeDiffer"] == 1 and daily["columns"] == {"lengths": [3, 3], "sizeDiffer": 3,
                                                                    "hiddenDiffer": 0, "toUsual": 3}
    assert facts["restored"]["sizeRequests"] >= 2 and facts["restored"]["gridAppends"] == 0
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "pass", result.get("diagnosis")


async def test_a_named_range_the_copy_brought_is_updated_not_added_twice(world):
    world.copies_named = True
    source, before = await world.copy.snapshot("source")
    facts = await world.copy.copy_tabs(source, "source", "target")
    assert facts["afterCopy"]["namedRanges"] == {"source": 1, "target": 1, "sameName": 1,
                                                 "keysDiffer": ["range.endColumnIndex", "range.endRowIndex",
                                                                "range.startColumnIndex", "range.startRowIndex"]}
    assert facts["restored"]["namedRanges"] == {"updated": 1, "renamed": 0, "added": 0, "leftOver": 0}
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "pass", result.get("diagnosis")
    assert len(world.docs["target"]["namedRanges"]) == 1


async def test_a_named_range_the_copy_brought_under_another_name_is_renamed_not_added(world):
    world.renames_named = True   # day 2 on dev: source 1, target 2, sameName 0 (06's page 27)
    source, before = await world.copy.snapshot("source")
    facts = await world.copy.copy_tabs(source, "source", "target")
    assert facts["afterCopy"]["namedRanges"] == {"source": 1, "target": 1, "sameName": 0, "keysDiffer": []}
    assert facts["restored"]["namedRanges"] == {"updated": 0, "renamed": 1, "added": 0, "leftOver": 0}
    assert [n["name"] for n in world.docs["target"]["namedRanges"]] == [source["namedRanges"][0]["name"]]
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "pass", result.get("diagnosis")


async def test_a_copied_range_matching_nothing_is_counted_and_kept(world):
    world.renames_named = True
    source, before = await world.copy.snapshot("source")
    moved = copy.deepcopy(source)
    moved["namedRanges"][0]["range"]["endRowIndex"] += 5   # the copy's range sits elsewhere: no name, no place
    facts = await world.copy.copy_tabs(moved, "source", "target")
    assert facts["restored"]["namedRanges"] == {"updated": 0, "renamed": 0, "added": 1, "leftOver": 1}
    assert len(world.docs["target"]["namedRanges"]) == 2   # nothing is deleted


async def test_a_mismatch_carries_a_diagnosis_without_titles_names_or_values(world):
    world.drop_sizes = True
    source, before = await world.copy.snapshot("source")
    await world.copy.copy_tabs(source, "source", "target")
    world.docs["target"]["namedRanges"][0]["range"]["endRowIndex"] = 99
    result = await world.copy.validate(source, "target", before, "source")
    assert result["verdict"] == "mismatch"
    assert result["diagnosis"]["namedRanges"]["keysDiffer"] == ["range.endRowIndex"]
    text = json.dumps(result)
    for word in ("Daily", "Totals", "History", "Scores", "Mind", "SUM("):
        assert word not in text
