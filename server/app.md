# Chat and tracker server

[Source: app.py](app.py) is the FastAPI service on Cloud Run (`lifebuckets-chat`) and locally on port 8001. It serves the owner-only Assistant at `/api/chatkit`, its read-only help at `/api/chatkit/ask`, and every signed-in user's tracker at `/api/tracker`. Specifications: 08's pages 23 and 27, the daily cycle's UI model page 07, and 05's pages 21 to 23 for v2.1.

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
    l -- yes --> b{"No query, body at most 4 KB<br/>(16 KB for changes),<br/>exactly the listed fields?"}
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
`POST /api/tracker/cycle {event, shown: {openDay, phase, revision}, date?, to?, checkIn?}` asks for one move of UI model page 02. `valid_cycle` checks only the shape: one of the six events, a consistent shown state, `date` exactly with `open`, `to` exactly with `back`, and `checkIn` only with `next`, where `valid_check_in` takes `energy`, `mood`, `stress` and `motivation`, each a whole number from 0 to 10 or null, and a note or null of up to 1,000 characters. The note's 280-character limit, and whether the event fits the stored phase, are the tracker's checks. It answers `{openDay, cycle, writtenAt}`.
`POST /api/tracker/changes {changes: [...]}` takes 1 to 25 queued changes, each `{itemId, field, from, to}` with `openDay` for a `day` color or a `reflection` and never for a `status` color; colors are named, and a reflection's text is up to 1,000 characters. Two changes for one cell are refused, as is any other field (`valid_changes`). The body may reach 16 KB, it counts once against the limit, and it answers `{results, openDay, cycle, reflections, rows, readAt}`.
`POST /api/tracker/day/open` and `/day/close` are retired: after sign-in they answer 410 `reload_needed` and call no Google API (S009-AC12).
Every answer carries `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, a 429 also carries `Retry-After: 60`, and every error is `{"error", "code", "shareWith"}`. With the simulated tracker only, `GET` and `POST /api/tracker/simulated` report and control the simulated spreadsheets, without sign-in. They do not exist otherwise.

The Assistant route is unchanged: it still answers 403 for any account other than `CHATKIT_OWNER_UID` in production.

On dev only, `LIFEBUCKETS_ASSISTANT_EVERYONE=on` lifts the owner rule, so every signed-in account has the assistant and its command bar (Pablo, 17 December). Any project but `lifebuckets-dev` refuses to start with it, and the owner UID stays required.

`POST /api/chatkit/command` (SPRINT-014, widened by SPRINT-015) takes the same body plus `controls`, the controls the screen shows and lets you use. It passes the same checks and the same 10-a-minute limit, shared with the help. `controls` is required here and refused on the ask route. `valid_controls` checks it before any read (C2), and the body may reach `MAX_COMMAND_BYTES` (24 KB): the seed's tree with every row open lists 126 controls in under half of that, while the ask keeps 8 KB. After the read, a row control naming an Item ID the tracker doesn't hold answers 400. The provider is then given the screen with its controls and has 15 seconds to answer with steps. The route answers `{steps, answer}` after [the check](commands.md), with `refused: true` when the check refused. It writes nothing either, and keeps no pending state (C1).

`POST /api/chatkit/ask {question, screen, step, itemIds, item?, checkIn?}` is the bottom bar's read-only help (`add_ask_route`). It answers 503 without the assistant or the tracker set up, 401 without a valid sign-in, 403 for an unverified email or anyone the owner rule refuses, 413 over 8 KB, 400 for any other shape (`valid_ask`: a question of 1 to 2,000 characters, lowercase screen and step names, distinct Item IDs, an `item` only from among them, and `checkIn` only on `feel`, in the cycle's shape), and 429 with `Retry-After: 60` after 10 questions a minute, a limit apart from the tracker's 30. It then reads the caller's tracker through their link, and `screen_context` sends the provider the phase and, for each Item ID the tracker holds, its name, place, circle and square, and only what that screen shows besides (10's R1, M3): Current Focus for every row on `do`; Current Focus and the reflection of `item` alone on `workspace`, whose child rows show neither; the reflection of `item` alone on a `thinking` step, and none on its list; and the check-in only on Feel. It calls no write, keeps nothing, and answers `{answer}`; a provider failure answers 503 with a safe message.

## Logs

`configure_logging()` sets the `lifebuckets` loggers to INFO with a message-only stderr handler, because uvicorn leaves the root logger at WARNING; Cloud Run collects stderr. The `lifebuckets.tracker` logger writes only `tracker op=<route> code=<code> google=<HTTP status>`, where the status is this request's own (`GOOGLE_STATUS`), the cycle's op is `cycle`, and the batch's op is `changes`, with ` size=<n>` for its number of changes. Chat writes `chat request=<id> duration_ms=<n>`, and the ask route `ask code=<code> duration_ms=<n>`. A command writes `command steps=<n> controls=<names>`, then `command code=<code> duration_ms=<n>`: codes, the step count and control names only, never words, values or text (C9). No line carries a token, sheet ID, email, cell value, check-in answer, reflection, question, answer or Google answer.

## Example

```bash
CHATKIT_FIREBASE_PROJECT=demo-lifebuckets FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
  server/.venv/bin/python -m uvicorn server.app:app --port 8001
```

Collaborators: [auth.md](auth.md) for claims, [tracker.md](tracker.md) for the work. Tests: [test_tracker.md](tests/test_tracker.md) and [test_hosted.md](tests/test_hosted.md).

## SPRINT-012: membership and accounts

`create_app` also takes `membership` and `credentials`. With a membership, every tracker route and the ask route first check it (`server/membership.py`): the page sends its regId in `X-LifeBuckets-Registration`. No membership answers 403 `not_registered`, another regId 409 `membership_changed`, and the member is kept in `CURRENT_MEMBER` for the request. The ask route also refuses a `local` member with 403 `local_mode` (D8).

`add_account_routes` adds, after sign-in, the verified email and the limit:

| Route | Body | Answer |
| --- | --- | --- |
| `GET /api/registration` | none | `{state, regId, driveAllowed, formerLink, local}`, where `local` is `{started, snapshotDay, snapshots}` for a member (each null until posted) and null otherwise; writes nothing |
| `POST /api/register` | `{requestKey}`, 16 to 128 characters | The registration; 409 `already_registered` with `state` and `regId` |
| `POST /api/registration/local` | `{started?, snapshotDay?, snapshots?}`: days as `YYYY-MM-DD`, the count a whole number | The content-free local facts kept on the membership, as `{started, snapshotDay, snapshots}`; the first `started` is kept |
| `POST /api/account/close/start` | `{}` | `{challenge, expiresIn}`; 403 `recent_sign_in_needed` |
| `POST /api/account/close/confirm` | `{challenge, text}` | `{closed, revoked, hadGrant, sharedTracker, state}`; 400 `challenge_invalid` or `confirmation_invalid`, 410 `challenge_expired`, 502 `revoke_failed` |

Their log lines are `account op=<route> code=<code>`, with no email, regId or challenge.

**SPRINT-013.** After the limit, the account and Drive routes call `sweep_states_quietly`, which deletes the member's expired consent states, both formats (05's page 43; [oauth.md](gwi/oauth.md)). A store error defers that to the next request and never refuses this one.

## SPRINT-012: Connect Google Drive

`create_app` also takes `setup`, a [DriveSetup](drive_setup.md). `add_drive_routes` adds these routes, each after sign-in, the verified email, the limit and the membership guard, except Google's callback, whose state names the member:

| Route | Body | Answer |
| --- | --- | --- |
| `POST /api/drive/connect` | `{purpose}`: `connect`, `reconnect` or `folder` | `{url}`, the consent URL the page opens; 403 `not_invited`, 409 `wrong_state` |
| `GET /api/drive/callback?code&state` or `?error&state` | none | 302 to `/?drive=<outcome>`; the outcome names no account, code or state |
| `POST /api/drive/callback` | `{state, code}` or `{state, error}`, from the static page `/drive-callback.html` (SPRINT-013, ADR-15), with no sign-in: the state names the member | `{outcome}`, the same names |
| `POST /api/drive/folder` | `{link}` (SPRINT-013) | `{shared: true}`; or what to fix, such as 409 `folder_unreachable` or `folder_not_editable` |
| `GET /api/drive/folders?parent=` | none | `{parent, folders: [{id, name}]}` |
| `POST /api/drive/setup` | `{folderId, choice?, tracker?}`, up to 300 KB; SPRINT-013 sends `folderLink` instead of `folderId` | `{state, rootId, historyId, trackerId, created, trackerOutside}`; 409 `choose_tracker` with `trackers`; 400 `folder_invalid`; 502 `verify_failed` |
| `POST /api/drive/snapshots` | `{snapshotId, day, closedAt, tracker}` | `{snapshotId, fileId, status, created}`; 429 `rate_limited` |
| `POST /api/drive/disconnect` | `{}` | `{disconnected, state}`; 502 `revoke_failed` |
| `GET /api/registration/starter` | none | The starter's `{daily, lifebuckets}`, for a member |

An ended grant answers 403 `grant_ended` with `reason`, on these routes and on the tracker routes, where a member's own Google call refused as `outside_root` or `operation_not_allowed` answers 403 with that code. A tracker error's extra fields, such as `reason` or `kept`, reach the answer. The batch route also takes `outcome` changes (between `null` and `"not today"`, with `day`, the square shown); two changes in a row for one item and field are refused, while other changes on the same item may come between them. Their log lines are `drive op=<route> code=<code> google=<status>`. Without the Drive settings, these routes answer 503 `drive_not_configured`.

`configured_app` builds the membership on the links database, and the integration component: in production from `LIFEBUCKETS_OAUTH_CLIENT_ID`, `LIFEBUCKETS_OAUTH_CLIENT_SECRET`, `LIFEBUCKETS_OAUTH_REDIRECT_URI` (`https://…/api/drive/callback`) and `LIFEBUCKETS_KMS_KEY` (`google_component`): none of them leaves Drive off, and only some of them stops the server from starting. **SPRINT-013's constrained flow** (05's pages 41 and 43; S013-AC05, AC07): `LIFEBUCKETS_DRIVE_FLOW=constrained` also needs `LIFEBUCKETS_INTEGRATION_ACCOUNT` (a full service-account address) and a redirect to the static page `https://…/drive-callback.html` (ADR-15). It builds the OAuth manager by Google subject, requiring drive.file, refusing full drive and asking no merged grants; a credential manager whose default scope is drive.file; and the integration account's token through IAM (`account`), which the Drive and Sheets adapters use for 05's routing. It starts only in a project listed in `CONSTRAINED_RELEASED_PROJECTS` (dev only, until Pablo's release adds production in one reviewed commit: no setting lifts it), and only when the project the runtime's own credentials report matches; the integration account must belong to that project (ADR-11). Production refuses it as it refuses the proof flag, so the previous revision keeps serving (05's page 41). Any other value of the flow setting stops the start; unset keeps SPRINT-012's legacy Connect, with no account. The constrained consent and callback routes, and the static page, are T5's; until then `/api/drive/connect` under the constrained flow answers `account_mismatch`. The release script doesn't set the flow yet: that's 11's dev setting, with Pablo's yes. Local runs use the simulated Google on the tracker's spreadsheets, with two test-only routes: `GET /api/drive/simulated/consent`, a stand-in for Google's consent page (`account=` to answer as another account, `deny=1` to refuse), and `POST /api/drive/simulated` to reset the links database, set the allowlist, set failures, or seed `members` for the browser suites: each `{uid, email, sheet, folder}` is migrated as a member linked before folders, keeping its link, and with `folder` (the default) takes the real folder step, consent then setup. `folders` (`[{email, name, parent?}]`) and `trackers` (`[{email, name, parent}]`, Sheets made from the starter) place files in an account's simulated My Drive for the folder browser and choose-tracker. `GET /api/drive/simulated` reads the simulated Drive's files and calls.

**SPRINT-013 phase 1.** `configured_app` adds the experiment endpoint ([proof.md](proof.md)) only when `LIFEBUCKETS_PROOF=on`; without it, `server/proof.py` isn't even imported, so its Drive client, which can create, never runs in anything that ships (05's page 41). The flag is refused at start on any project but lifebuckets-dev and local demo runs, so production fails rather than serve it; on dev it needs every proof setting. Local runs use the simulated Google and `SimulatedProofDrive`.
