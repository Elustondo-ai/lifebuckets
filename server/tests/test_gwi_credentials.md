# Credential manager tests

[Source: test_gwi_credentials.py](test_gwi_credentials.py) checks [the credential manager](../gwi/credentials.md) with a simulated Google and KMS, and `KmsCipher` with a fake HTTP client.

| Test | Shows | Criteria |
| --- | --- | --- |
| Binding | The ciphertext decrypts only with this project, uid and kind; a record copied to another uid fails | S012-AC03 |
| Cache | Two calls make one refresh; an hour later a new token | 05's page 24 |
| Grant ended | No record answers `grant_ended`; Google's `invalid_grant` answers it with reason `ended` | S012-AC03 |
| Ended grant deleted | Google's `invalid_grant` also deletes the record, so the next Connect asks for consent; a 401, `invalid_client` or `unauthorized_client` keeps it; a grant a Connect saved in the meantime is kept | 06's finding 9; 05's page 43, Ending |
| Scope | A grant without drive is not used for Drive | S012-AC03 |
| Revoke | Revoked at Google, then `already`; after `forget` the record is gone and revoke answers `none` | S012-AC13, AC19 |
| Refused revoke | `revoke_failed`, with the record and the grant unchanged | S012-AC13, AC19 |
| Plaintext | No refresh token in the store or in an access token, and no method returns one | S012-AC03 |
| KMS | Encrypt and decrypt go as the runtime identity with the binding as base64 AAD; a key name that isn't a full resource name is refused | 05's page 24 |
| Proof store | A drive.file grant lives in `proof_credentials` under its own kind, apart from the full-drive grant | S013-AC26 |
| Mint evidence | Each token is recorded as minted or cached, after an expiry or not, with Google's scopes and never the token | S013-AC26 |
