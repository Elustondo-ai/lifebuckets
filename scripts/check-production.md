# Hosted build check

[Source: check-production.mjs](check-production.mjs) runs before every hosted build and stops it unless the target's settings are complete and approved. It reads settings only; it changes nothing.

```mermaid
flowchart LR
    b1["npm run build:production"] -->|"no --target"| p["prod: .env.hosted,<br/>lifebuckets-bd43d"]
    b2["npm run build:dev"] -->|"--target dev"| d["dev: .env.hosted-dev,<br/>lifebuckets-dev"]
    p --> c["checks"] --> ok["build continues"]
    d --> c
```

*Figure: Each build checks only its own target's settings file and project.*

## What it checks

`node scripts/check-production.mjs [--target dev]`. Without `--target` the target is production; any target other than `dev` is refused.

- `VITE_APP_ENV=production` and the target's own project: production accepts only `lifebuckets-bd43d`, dev only `lifebuckets-dev`, so a dev build refuses production settings and the reverse (S007-AC04).
- The public Firebase values are present, and the sign-in domain is the target project's own `.firebaseapp.com` or `.web.app`.
- The sign-in method is `email` or `google`.
- A registered ChatKit domain key (`domain_pk_…`, not the localhost one).
- No `VITE_` setting points the Assistant at another API address; hosted chat uses the same-origin `/api/chatkit`.
- No `VITE_` setting carries a Google Drive setting (SPRINT-012, 05's pages 24 and 30): nothing named for the OAuth client or its secret, the KMS key, a refresh or access token, a Picker or Google API key, or Drive. The browser starts consent and browses folders only through the same-origin `/api/drive` routes; `LIFEBUCKETS_OAUTH_CLIENT_ID`, `LIFEBUCKETS_OAUTH_CLIENT_SECRET`, `LIFEBUCKETS_OAUTH_REDIRECT_URI` and `LIFEBUCKETS_KMS_KEY` are Cloud Run settings, set by [deploy.py](chatkit/deploy.md).

Settings from the environment override the target's file, which is how the tests run it. Collaborators: [config.md](../app/data/config.md) applies the same project rules in the browser. Tests: [production-config.test.md](../e2e/chatkit/production-config.test.md); the Drive rule is run from `server/tests/test_hosted.py`.
