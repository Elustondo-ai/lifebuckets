"""The adopted tracker's copy (05's page 49; 06's page 26, C4) against a fake Sheets world built from the fixture. The
fake copyTo behaves as Google is expected to and as C4 must cope with: it names each tab itself, leaves a reference to
a tab not copied yet broken, keeps references to other tabs pointing at the source, and carries no named range,
protected range, developer metadata, locale or time zone. No live call."""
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
                            cell["userEnteredValue"] = {"formulaValue": "=#REF!"}
                            cell["effectiveValue"] = {"errorValue": {"type": "REF"}}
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
                doc.setdefault("namedRanges", []).append(body["namedRange"])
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
        assert "includeGridData" not in fields and "rowData" in fields   # grid paths named in the mask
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
    await world.copy.write_about("target", "https://docs.google.com/spreadsheets/d/source", "pass")
    assert world.docs["target"]["about"][2] == ["Validation: pass"]
