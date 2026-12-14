# Integration account token tests

[Source: test_gwi_integration.py](test_gwi_integration.py) checks [the integration account token](../gwi/integration.md) with a fake HTTP client. No live call.

| Test | Shows | Criteria |
| --- | --- | --- |
| Minted and cached | One IAM `generateAccessToken` call, as the runtime identity, with the account's scope and a one-hour lifetime; the second ask uses the cache | S013-AC25 |
| Renewed before expiry | A new token is minted within two minutes of the old one's end | S013-AC25 |
| Failures | No token, or a refusal, raises and caches nothing | S013-AC25 |
| Address | Only a service-account address is accepted | |
