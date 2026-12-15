# Docs adapter

[Source: docs.py](docs.py) reads a Google Doc inside the root and appends text at its end, and does nothing else (05's page 29, refinement 7). It exists for S012-AC18: find, read and change a document that LifeBuckets neither made nor picked, such as a ChatGPT document or a bucket README, and leave the same document outside the root alone.

| Name | Responsibility |
| --- | --- |
| `GoogleDocsApi(http)` | `text(doc)`: the body's text runs joined; `append(doc, text)`: one `insertText` at the end of the body |
| `MemberDocs(api, drive)` | `read(doc_id)` and `append(doc_id, text)`, each after the Drive adapter's check, which must find a Doc inside the root (the recorded tracker doesn't count); appended text is 1 to 1,000 characters; each call runs as the identity the Drive adapter's routing gives (the integration account for a Doc LifeBuckets didn't make, in SPRINT-013's flow) and is recorded in the audit with it |

Tests: [test_gwi_docs.md](../tests/test_gwi_docs.md).
