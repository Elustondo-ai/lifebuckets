"""The Docs adapter (05's page 29, refinement 7): read a Doc inside the root, and append text at its end.

S012-AC18 needs LifeBuckets to find, read and change a document in the root that it neither made nor picked, such as a
ChatGPT document or a bucket README, and to leave the same document outside the root alone. So this adapter offers
exactly two operations, `docs.read` and `docs.append`, each after the Drive adapter's boundary check; no other edit.
"""
from server.gwi import DOC_MIME


class GoogleDocsApi:
    BASE = "https://docs.googleapis.com/v1/documents"

    def __init__(self, http):
        self.http = http

    async def text(self, token, doc_id):
        doc = await self.http.request("GET", f"{self.BASE}/{doc_id}", token=token,
                                      params={"fields": "body(content(paragraph(elements(textRun(content)))))"})
        parts = []
        for block in doc.get("body", {}).get("content", []):
            for element in (block.get("paragraph") or {}).get("elements", []):
                parts.append((element.get("textRun") or {}).get("content", ""))
        return "".join(parts)

    async def append(self, token, doc_id, text):
        await self.http.request("POST", f"{self.BASE}/{doc_id}:batchUpdate", token=token,
            json={"requests": [{"insertText": {"endOfSegmentLocation": {}, "text": text}}]})


class MemberDocs:
    def __init__(self, api, drive):
        self.api, self.drive = api, drive
        self._identities: dict = {}   # doc ID -> the identity its last routed call used, for the audit

    async def _token(self, op, doc_id):
        token, meta, identity = await self.drive.check_as(op, doc_id, allow_tracker=False)
        if meta.get("mimeType") != DOC_MIME:
            await self.drive._refuse(op, doc_id)
        self._identities[doc_id] = identity
        return token

    async def read(self, doc_id):
        text = await self.api.text(await self._token("docs.read", doc_id), doc_id)
        await self.drive.audit.record(self.drive.p.reg_id, "docs.read", doc_id, "ok", identity=self._identities.get(doc_id))
        return text

    async def append(self, doc_id, text):
        if not isinstance(text, str) or not 0 < len(text) <= 1000:
            raise ValueError("Append between 1 and 1000 characters")
        await self.api.append(await self._token("docs.append", doc_id), doc_id, text)
        await self.drive.audit.record(self.drive.p.reg_id, "docs.append", doc_id, "ok", identity=self._identities.get(doc_id))
