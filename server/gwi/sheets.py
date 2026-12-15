"""The Sheets adapter (05's pages 24 and 30): a member's spreadsheets, under the member's own grant.

`MemberSheets` offers the calls the tracker code already makes (tab titles, value reads and writes, grid sizes, one
atomic batchUpdate), so a linked member's tracker runs the same rules as before, now inside their root folder or as
their recorded tracker. It also reads and sets LifeBuckets' own developer metadata, `lifebuckets.schema`. Each call
passes the Drive adapter's boundary check first and is recorded in the audit.
"""
from urllib.parse import quote

from server.gwi import SHEET_MIME, GwiError

SCHEMA_KEY = "lifebuckets.schema"


class GoogleSheetsApi:
    """Sheets v4 over REST with the member's access token. Values are read unformatted and written RAW."""
    BASE = "https://sheets.googleapis.com/v4/spreadsheets"

    def __init__(self, http):
        self.http = http

    def _url(self, sheet_id, suffix=""):
        return f"{self.BASE}/{quote(sheet_id, safe='')}{suffix}"

    async def read_ranges(self, token, sheet_id, ranges):
        answer = await self.http.request("GET", self._url(sheet_id, "/values:batchGet"), token=token,
            params=[*(("ranges", r) for r in ranges), ("valueRenderOption", "UNFORMATTED_VALUE")])
        found = answer.get("valueRanges", [])
        return [r.get("values", []) for r in found]

    async def write_range(self, token, sheet_id, cells, rows):
        return await self.http.request("PUT", self._url(sheet_id, "/values/" + quote(cells, safe="")), token=token,
            params={"valueInputOption": "RAW"}, json={"range": cells, "majorDimension": "ROWS", "values": rows})

    async def sheet_grid(self, token, sheet_id):
        answer = await self.http.request("GET", self._url(sheet_id), token=token,
            params={"fields": "sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))"})
        found = []
        for sheet in answer.get("sheets", []):
            properties = sheet.get("properties", {})
            grid = properties.get("gridProperties", {})
            found.append({"sheetId": properties.get("sheetId", 0), "title": properties.get("title"),
                          "rowCount": grid.get("rowCount", 0), "columnCount": grid.get("columnCount", 0)})
        return found

    async def batch_update(self, token, sheet_id, requests):
        return await self.http.request("POST", self._url(sheet_id, ":batchUpdate"), token=token, json={"requests": requests})

    async def metadata(self, token, sheet_id, key):
        answer = await self.http.request("POST", self._url(sheet_id, "/developerMetadata:search"), token=token,
            json={"dataFilters": [{"developerMetadataLookup": {"metadataKey": key, "locationType": "SPREADSHEET"}}]})
        for match in answer.get("matchedDeveloperMetadata", []):
            meta = match.get("developerMetadata", {})
            if meta.get("metadataKey") == key:
                return meta.get("metadataId"), meta.get("metadataValue")
        return None, None


class MemberSheets:
    """The tracker code's Google interface, for one member: the boundary first, then the member's token."""

    def __init__(self, api, drive):
        self.api, self.drive = api, drive
        self.inflight: dict = {}   # the tracker's lock reads this; member calls end before answering
        self._checked: dict = {}   # sheet ID -> the identity its routing gave, once its boundary check passed

    async def _token(self, op, sheet_id):
        if sheet_id in self._checked:
            await self.drive.gate(op, sheet_id)
            return await self.drive.token_for(self._checked[sheet_id])
        token, meta, identity = await self.drive.check_as(op, sheet_id)
        if meta.get("mimeType") != SHEET_MIME:
            await self.drive._refuse(op, sheet_id)
        self._checked[sheet_id] = identity
        return token

    async def _done(self, op, sheet_id):
        await self.drive.audit.record(self.drive.p.reg_id, op, sheet_id, "ok", identity=self._checked.get(sheet_id))

    async def tab_titles(self, sheet_id):
        return [tab["title"] for tab in await self.sheet_grid(sheet_id)]

    async def read_ranges(self, sheet_id, ranges):
        found = await self.api.read_ranges(await self._token("sheets.read", sheet_id), sheet_id, ranges)
        await self._done("sheets.read", sheet_id)
        return found

    async def sheet_grid(self, sheet_id):
        found = await self.api.sheet_grid(await self._token("sheets.read", sheet_id), sheet_id)
        await self._done("sheets.read", sheet_id)
        return found

    async def write_range(self, sheet_id, cells, rows):
        answer = await self.api.write_range(await self._token("sheets.write", sheet_id), sheet_id, cells, rows)
        await self._done("sheets.write", sheet_id)
        return answer

    async def write_cell(self, sheet_id, cell, value):
        return await self.write_range(sheet_id, cell, [[value]])

    async def batch_update(self, sheet_id, requests):
        kinds = {next(iter(r)) for r in requests}
        op = "sheets.metadata" if kinds <= {"createDeveloperMetadata", "updateDeveloperMetadata"} else "sheets.write"
        if kinds & {"deleteSheet", "deleteDimension", "insertDimension", "deleteRange", "insertRange", "moveDimension"}:
            # The tracker rules never remove or insert a tab, row or column (S012-AC08).
            await self.drive.gate("sheets.structure", sheet_id)
        answer = await self.api.batch_update(await self._token(op, sheet_id), sheet_id, requests)
        await self._done(op, sheet_id)
        return answer

    async def schema(self, sheet_id):
        """The tracker's `lifebuckets.schema` as a whole number, or None when it carries none."""
        _, value = await self.api.metadata(await self._token("sheets.metadata", sheet_id), sheet_id, SCHEMA_KEY)
        await self._done("sheets.metadata", sheet_id)
        try:
            return int(value) if value is not None else None
        except (TypeError, ValueError):
            return None

    async def set_schema(self, sheet_id, version):
        token = await self._token("sheets.metadata", sheet_id)
        meta_id, _ = await self.api.metadata(token, sheet_id, SCHEMA_KEY)
        if meta_id is None:
            request = {"createDeveloperMetadata": {"developerMetadata": {"metadataKey": SCHEMA_KEY,
                "metadataValue": str(version), "location": {"spreadsheet": True}, "visibility": "DOCUMENT"}}}
        else:
            request = {"updateDeveloperMetadata": {"dataFilters": [{"developerMetadataLookup": {"metadataId": meta_id}}],
                "developerMetadata": {"metadataValue": str(version)}, "fields": "metadataValue"}}
        await self.api.batch_update(token, sheet_id, [request])
        await self._done("sheets.metadata", sheet_id)

    async def add_lifebuckets_tab(self, sheet_id):
        raise GwiError("operation_not_allowed")   # a member's tracker is created with its tabs at setup
