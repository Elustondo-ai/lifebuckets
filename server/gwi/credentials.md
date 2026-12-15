# Credential manager

[Source: credentials.py](credentials.py) keeps each member's Google grant and is the only code that decrypts a refresh token (05's page 29, refinement 3).

| Name | Responsibility | Collaborators |
| --- | --- | --- |
| `record_id(uid)` | An opaque document ID, `sha256("google:" + uid)`, so `credentials/` names no uid | |
| `KmsCipher(http, key_name)` | Cloud KMS `encrypt` and `decrypt` over REST as the runtime identity, with `project|uid|kind` as additional authenticated data, so a ciphertext moved to another uid, project or kind cannot be decrypted | `HttpClient` |
| `GoogleTokens(http, client_id, client_secret)` | Google's token endpoint (code exchange, refresh), the revoke endpoint, and ID-token verification against this client | `HttpClient`, `google.oauth2.id_token` |
| `CredentialManager(docs, cipher, tokens, project, clock)` | `save`, `update_scopes`, `has`, `scopes`, `access_token(uid, scope)`, `revoke`, `forget`, `forget_cached` | `docs`, `cipher`, `tokens` |

- **The record** is `credentials/{record_id}` with the uid, regId, kind `google`, the ciphertext, the granted scopes and when it was saved.
- **Access tokens** are kept in memory per uid until 60 seconds before they expire. No record, or a token without the scope asked for, answers `grant_ended`. Google's `invalid_grant` answers `grant_ended` with reason `ended` and deletes the record, in a transaction and only if it is still the record refreshed, so a dead token is never kept and the next Connect asks for consent (06's finding 9; 05's page 43, Ending). A 401, `invalid_client` or `unauthorized_client` also answers `grant_ended` but keeps the record, since those are the client's, not the member's. A KMS failure is raised as itself, never mistaken for an ended grant.
- **Revoke** ends every scope the grant holds. No record answers `none`, a token Google already calls invalid `already`, and any other refusal `revoke_failed`, changing nothing. Revoke never deletes the record: Close account deletes it in its own transaction after the revoke, and Disconnect calls `forget` (05's page 25).
- Nothing logs, returns or stores a refresh token in plaintext.

Tests: [test_gwi_credentials.md](../tests/test_gwi_credentials.md).

**SPRINT-013.** `CredentialManager(..., collection, kind, default_scope)`: the proof keeps its drive.file grants in `proof_credentials`, with the kinds `google-proof` and `google-proof-2`, under the same KMS key and apart from the full-drive grant; `record_id(uid, kind)` keeps the IDs opaque. `access_token(uid, scope=None)` uses the default scope. `evidence[uid]` holds whether the last token was minted from the stored grant, whether an earlier one had expired, the scopes Google returned and when: facts for experiment E, never a token.
