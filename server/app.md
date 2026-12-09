# Chat and tracker server

[Source: app.py](app.py) is the FastAPI service on Cloud Run (`lifebuckets-chat`) and locally on port 8001. It serves the owner-only Assistant at `/api/chatkit` and every signed-in user's tracker at `/api/tracker`. Specifications: 08's pages 23 and 27, and the daily cycle's UI model page 07.

```mermaid
flowchart TB
    req["Request to /api/tracker/..."] --> s{"Tracker set up?"}
    s -- no --> e503["503 not_configured"]
    s -- yes --> a{"Bearer token<br/>verified?"}
    a -- no --> e401["401 signed_out"]
    a -- yes --> v{"Verified Google email?<br/>(password accounts locally)"}
    v -- no --> e403["403 email_unverified"]
    v -- yes --> l{"Under the limits?"}
    l -- no --> e429["429 rate_limited"]
    l -- yes --> b{"No query, body at most 4 KB,<br/>exactly the listed fields?"}
    b -- no --> e400["400 invalid_request"]
    b -- yes --> t["Tracker work (tracker.py)"]
```

*Figure: The check order. Nothing reaches Google before every check passes.*

## Entry points

| Name | Contract |
| --- | --- |
| `create_app(verifier, provider, store, allowed_owner, tracker=None, accept_password=False, limiter=None)` | Builds the app. Without `tracker`, every tracker route answers 503. |
| `configured_app()` | Reads the environment. Production needs one of the two approved projects in `APPROVED_PROJECTS`, `lifebuckets-bd43d` (production) or `lifebuckets-dev` (the dev environment, Sprint 007), and refuses any other. It also needs `LIFEBUCKETS_TRACKER=google` and a service-account `LIFEBUCKETS_TRACKER_SHARE_WITH`, and uses `GoogleSheets` with `FirestoreLinkStore`. Other runs need `simulated` (the default), refuse `google`, and keep links in the emulator's `lifebuckets-links` database when `FIRESTORE_EMULATOR_HOST` is `127.0.0.1:8080`, or else in memory. |
| `verified_email(claims, accept_password)` | The email only if `email_verified` is true and the provider is `google.com`, or `password` when accepted. |
| `may_use_assistant(uid, allowed_owner)` | The one owner rule: true when no owner is configured (local runs) or the UID is `CHATKIT_OWNER_UID`. The chat route's 403 and the tracker's `assistant` flag both use it, so they cannot disagree. |

## Routes

`GET /api/tracker` (page 23's answer with the daily cycle's `cycle` object, plus `"assistant": true|false` for the caller, never the owner's UID), `POST /api/tracker/link {link}` and `POST /api/tracker/status {itemId, field, expected, color, openDay?}`.
`POST /api/tracker/cycle {event, shown: {openDay, phase, revision}, date?, to?, checkIn?}` asks for one move of UI model page 02. `valid_cycle` checks only the shape: one of the six events, a consistent shown state, `date` exactly with `open`, `to` exactly with `back`, and `checkIn` only with `next`, where `valid_check_in` takes energy 1 to 5 or null, distinct moods from the six labels, and a note of up to 280 characters. Whether the event fits the stored phase is the tracker's check. It answers `{openDay, cycle, writtenAt}`.
`POST /api/tracker/day/open` and `/day/close` are retired: after sign-in they answer 410 `reload_needed` and call no Google API (S009-AC12).
Every answer carries `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, and every error is `{"error", "code", "shareWith"}`. With the simulated tracker only, `GET` and `POST /api/tracker/simulated` report and control the simulated spreadsheets, without sign-in. They do not exist otherwise.

The Assistant route is unchanged: it still answers 403 for any account other than `CHATKIT_OWNER_UID` in production.

## Logs

`configure_logging()` sets the `lifebuckets` loggers to INFO with a message-only stderr handler, because uvicorn leaves the root logger at WARNING; Cloud Run collects stderr. The `lifebuckets.tracker` logger writes only `tracker op=<route> code=<code> google=<HTTP status>`, where the status is this request's own (`GOOGLE_STATUS`) and the cycle's op is `cycle`. Chat writes `chat request=<id> duration_ms=<n>`. No line carries a token, sheet ID, email, cell value, check-in answer or Google answer.

## Example

```bash
CHATKIT_FIREBASE_PROJECT=demo-lifebuckets FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
  server/.venv/bin/python -m uvicorn server.app:app --port 8001
```

Collaborators: [auth.md](auth.md) for claims, [tracker.md](tracker.md) for the work. Tests: [test_tracker.md](tests/test_tracker.md) and [test_hosted.md](tests/test_hosted.md).
