# Sprint 006 screen fixes

Pablo checked the hosted tracker app on 2 December 2026. This page specifies six small fixes for 09 Build and Test: four to the screens recorded with the [mockups](images/sprint-006-mockups/README.md), plus updating the app without closing every tab, and the release branch. 04's draft criteria [S006-AC16 to AC19](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md) cover fixes 1 to 5. AC01 to AC15 stay unchanged, apart from the question about AC14 at the end.
**Status.** ASFG-08 proposed this on 2 December 2026 at 00 Governance's request. Pablo approved starting the fixes, then added fix 5 and the Assistant avatar. The paths listed under [outside today's scope](#paths-outside-todays-scope) need the sprint restarted with a wider scope. Nobody has reviewed this page, and nothing is built. It changes [page 23](23-sprint-006-tracker-specs.md) only where noted.

## The fixes

1. **Numbered steps.** In `map.css`, `.link-tracker ol` gets `list-style: decimal`, a 24 px indent and 8 px between steps. The app's CSS is outside Tailwind's layers, so this rule wins over the reset.
2. **The address once, with Copy.** The link screen names the share address only in step 1. Two messages in `server/tracker.py` change, replacing these rows of page 23. Error bodies still carry `shareWith`, and `not_editor` keeps the address, because it shows on the map, where step 1 isn't visible.
   - `not_linked`: "No tracker is linked to this account yet."
   - `link_refused`: "LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, shared as Editor with the address above."
   - In step 1, a small **Copy** button follows the address. It is at least 32 px high with 14 px text, and appears only when the browser has `navigator.clipboard`. A tap writes the address with `writeText`, and the button then reads "Copied" for 2 seconds. If the write fails, it reads "Select the address to copy it".
3. **The user's own initial.** `model.ts` gets `initialOf(displayName, email)`. It returns the first letter or digit of the trimmed display name, or else of the email's part before "@", in upper case; if neither has one, it returns an empty string. `client.ts` computes it from the signed-in Firebase user and stores only the result in the state, as `initial`. The map's avatar (`LifeMap`, through `home.tsx`) and the Assistant page's avatar (`assistant.tsx`) both show it. Before the session is ready, or when the initial is empty, the avatar is a plain circle, labelled "Account". The email never reaches the state, the page text, a title or a label.
4. **The Assistant link for the owner, online only.** The browser never learns the owner's UID; the server answers only yes or no for the caller.
   - **Server.** `GET /api/tracker` adds `"assistant": true` or `false` to page 23's answer. It is true when no owner is configured (local runs) or the caller's verified UID equals `CHATKIT_OWNER_UID`. `create_app` passes `allowed_owner` to the tracker routes, and both they and the chat route use one helper, so the two can't disagree.
   - **Browser.** `client.ts` sets `assistant` only from a server answer, and the saved offline copy never holds it. `home.tsx` shows "Assistant ↗" only when the phase is ready, `assistant` is true, the map is not the offline copy and `navigator.onLine` is true, checking again on the `online` and `offline` events.
5. **A new release without closing every tab.** Today the generated worker waits until every tab closes, and it serves the cached page first, so a reload keeps showing the old release.
   - **The worker** (`sw.js`, which `e2e/build-shell.mjs` generates). Install caches the new shell and calls `self.skipWaiting()`. Activate claims open tabs, keeps the current and the previous shell caches (named in a small `lifebuckets-state` cache) and deletes older ones. Page loads of `/` and `/index.html` try the network first, with `cache: "no-cache"`, and fall back to the current shell cache on an error or after 3 seconds. Files under `/assets/` come from any shell cache, or else the network, so a tab on the previous release keeps finding its files.
   - **The version.** `build-shell.mjs` also writes `<meta name="lifebuckets-shell" content="<version>">` into `index.html`, replacing any earlier one. The worker answers `{type: "version"}` over a `MessageChannel`.
   - **The page** (`OfflineShell.tsx`, which `assistant.tsx` also renders). On `controllerchange`, a tab that already had a controller asks the new worker for its version. If that differs from the tab's own meta, it shows "A new version of LifeBuckets is ready." with a **Reload** button. It never reloads by itself and never asks to close tabs, and the old "Close all LifeBuckets tabs" text is removed. While the tab is visible, it calls `registration.update()` at most once every 10 minutes.
   - The release that ships this fix still loads through the old worker, so for that one release a new version can take two reloads to show.
6. **The release branch.** In `scripts/chatkit/deploy.py`, line 19 becomes `RELEASE_BRANCH = "codex/sprint-006-screen-fixes"`, and `deploy.md` says so; see the question below.

```mermaid
flowchart LR
    b["GET /api/tracker"] --> s{"May this caller<br/>use the Assistant?"} -- "owner, or<br/>no owner set" --> t["assistant: true"] --> v{"Online, and not<br/>the offline copy?"} -- yes --> show["Show Assistant ↗"]
    s -- "anyone else" --> f["assistant: false"] --> hide["No link"]
    v -- no --> hide
```

*Figure: How fix 4 decides. The owner's UID stays on the server; the browser receives only a yes or no for the signed-in caller.*

## Files and the tests that prove each fix

| Fix | Files (with their `.md` companions) | Tests |
| --- | --- | --- |
| 1 (AC16) | `app/features/life-map/map.css`, `LifeMap.md` | `e2e/tracker/tracker.spec.ts`, "a user with no tracker sees how to link one…": the steps' `list-style-type` is `decimal`, and the saved screenshot shows 1 and 2. |
| 2 (AC16) | `server/tracker.py`, `app/features/life-map/LifeMap.tsx`, `map.css` | `server/tests/test_tracker.py`, new `test_link_messages_leave_the_address_to_share_with`: the `not_linked` and `link_refused` errors don't contain the address, and `shareWith` does. `map.test.ts`, "explains how to link a tracker": the markup names the address once. `tracker.spec.ts`: the page text holds the address once on the first visit and once after a refusal (update the refusal text it expects). A new test grants clipboard access, taps Copy and reads the address back. |
| 3 (AC17) | `app/data/model.ts`, `client.ts`, `app/routes/home.tsx`, `LifeMap.tsx`, `app/routes/assistant.tsx`, `scripts/fixtures/seed.mjs` | `model.test.ts`, new "takes the initial from the name, else the email": a plain name, an accented name, a name starting with punctuation, a digit, the email fallback and an empty result. `map.test.ts`, new "shows the user's own initial in the avatar". `tracker.spec.ts`, new "the avatar shows each user's own initial and never the email": `owner` shows O, from the email, and `other` shows Z, from the display name "Zoë Example" that `seed.mjs` adds. `e2e/chatkit/assistant.spec.ts`: the Assistant page's avatar shows O. Neither page's HTML ever contains the email. |
| 4 (AC18) | `server/app.py`, `client.ts`, `home.tsx` | `test_tracker.py`, new `test_assistant_flag_follows_the_owner_rule`: with an owner set, the owner gets true and another user false, and that user's answer never contains the owner's UID; with no owner, every user gets true. `tracker.spec.ts`, new "the Assistant link shows only to an allowed user, and only online": the link shows for `owner`. It is hidden when `page.route` sets the answer to false, on a trusted device's offline copy, and after `context.setOffline(true)`, and it shows again online. |
| 5 (AC19) | `app/shell/OfflineShell.tsx`, `e2e/build-shell.mjs`, `assistant.tsx` | `e2e/app.spec.ts`, new "a new release shows after one reload while another tab stays open". Two trusted tabs open on the first build, and the first install shows no notice. The test backs up `build/client`'s `index.html` and `sw.js`, adds a visible marker to `index.html` and reruns `build-shell.mjs`. One reload shows the marker. The other tab stays open, shows the Reload notice and still opens a category. No text asks to close tabs. With the network cut, a reload shows AC08's offline view with the marker. Both files are restored afterwards. The existing test "a trusted device opens the last tracker offline…" still passes. |
| 6 (AC14) | `scripts/chatkit/deploy.py`, `deploy.md` | `server/tests/test_hosted.py`: the release cases accept `codex/sprint-006-screen-fixes` and refuse `codex/sprint-006-tracker-sheet`, and its other refusals are unchanged. |

The companion pages of the changed tests (`model.test.md`, `map.test.md`, `test_tracker.md`, `tracker.spec.md`, `seed.md`, `assistant.spec.md`, `app.spec.md`, `test_hosted.md`) are updated too. `server/auth.py` doesn't change.

## Paths outside today's scope

`sprint check-implementation` blocks these today; every other path above is allowed.
- Fix 3: `app/routes/assistant.tsx`, and a new companion `app/routes/assistant.md`, which also covers fix 5's `OfflineShell` there.
- Fix 5: `app/shell/OfflineShell.tsx`, `e2e/build-shell.mjs`, and new companions `app/shell/OfflineShell.md` and `e2e/build-shell.md`. Their tests live in `e2e/app.spec.ts` and `e2e/chatkit/assistant.spec.ts`, both already in scope.

**For 11 and 09: release state.** The local `.env.chatkit-release.json` is bound to commit `c272413`. While it exists, `deploy.py` refuses a different commit ("Existing release state belongs to a different candidate or owner"), so releasing these fixes needs 11's decision on that file. 08 leaves that decision to 11.
**After the release** (Pablo's hosted check, as in AC16 to AC19): his initial shows on both pages, with "Assistant ↗"; a second account sees its own initial and no link; the link steps are numbered and the address shows once.

**Question for Pablo, through 00 (fix 6):** S006-AC14 names `codex/sprint-006-tracker-sheet` as the one branch the release script accepts. After fix 6, the script refuses that branch, so AC14 as written would fail. My recommendation: when the sprint restarts, 04 restates AC14 with `codex/sprint-006-screen-fixes` and changes nothing else.

**Verdict: READY_FOR_09** for fixes 1 to 5, once the restart adds the paths above. Fix 6 waits for the answer on AC14.
