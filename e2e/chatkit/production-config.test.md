# Hosted build check tests

[Source: production-config.test.mjs](production-config.test.mjs) runs [check-production.mjs](../../scripts/check-production.md) as a separate Node process with test settings, so no settings file is read or written. Run it with `node --test e2e/chatkit/production-config.test.mjs`.

| Test | What it proves |
| --- | --- |
| Missing or localhost ChatKit domain key | Production refuses an empty, localhost or malformed key. |
| Wrong project and API override | Production refuses the demo project and an Assistant address override. |
| Public configuration syntax | Complete production settings pass, without claiming the domain key is registered. |
| Dev target | `--target dev` accepts the dev project with its own sign-in domain, and refuses production settings or production's sign-in domain. |
| Production target and unknown targets | Without `--target`, the dev project is refused; `--target staging` and `--target constructor` are refused. |

The tests check settings only. They do not prove that either hosted site works; S007-AC07 does that.
