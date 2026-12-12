# Register and Log in

A person who opens LifeBuckets signed out first chooses Register or Log in. Both use their Google account, but a Google sign-in alone never creates a LifeBuckets account. A new user who registers gets working buckets in this browser at once, with no Drive setup. A returning user who logs in finds their own tracker, local or in Drive.

**Status.** New on 11 December 2026 for SPRINT-012 (R1), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11". Updated on 12 December 2026 for Pablo's Drive architecture of that day: the LifeBuckets sign-in creates no Drive access; Connect Google Drive is a separate step ([page 28](28-connect-a-folder.md)), and "Drive needs approval" is [page 32](32-account-menu-and-drive-approval.md)'s. This is a GUI Specs proposal: not reviewed, and not built. The membership is 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md): `GET /api/registration` answers `none`, `local`, `linked` or `linked_no_folder`, and `POST /api/register` makes it. State names follow UI model [page 14](../ui-model/14-registration-states.md): `registration.state` is `none`, `local`, `linked` or `linked_no_folder`, and the screens are `choosing`, `no-account` and `already-registered`. A closed account returns to `none`. Updated again on 12 December: anyone may register and use local mode (**Confirmed by Pablo**, "Anyone locally"); only connecting Google Drive is limited ([page 28](28-connect-a-folder.md)).

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Choose: signed out
    Choose --> Google: Register or Log in
    Google --> Choose: sign-in cancelled
    Google --> NoAccount: Log in, not registered
    Google --> Already: Register, already registered
    Google --> Local: Register, new
    Google --> Returning: Log in, registered
    NoAccount --> Local: Register
    Already --> Returning: Log in
    Returning --> Local: local tracker
    Returning --> Linked: tracker in Drive
```

*Figure: From signed out to a tracker. Only Register creates a membership; every other path changes nothing.*

## The choice, when signed out

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Title and line | LifeBuckets · Plan your day across your whole life. | `<h1>` and plain text | No map and no day: nothing is open before an account exists |
| 2 | Register, dark, full width, 52 px | Register | "Register with your Google account" | Opens Google sign-in, then registers. Shows "Registering…" and is disabled until the answer. A repeat with the same request key gets the same registration, so a double tap creates nothing twice |
| 3 | Log in, outlined, full width, 52 px | Log in | "Log in with your Google account" | Opens Google sign-in, then looks for the membership |
| 4 | Note, 13 px grey | Both use your Google account. Signing in with Google alone doesn't create a LifeBuckets account. | Linked to both buttons | **Confirmed by Pablo** (brief, R1) |

## What each answer shows

| Situation | Exact text | Buttons | Mark |
| --- | --- | --- | --- |
| Registered, new | New day, with the local notice ([page 27](27-local-mode.md)) and the starter buckets | As [New day](03-new-day.md) | Confirmed by Pablo (R1, D4) |
| Log in, state `none`: `no-account` | **There's no LifeBuckets account for this Google account.** You're signed in with Google as {account}, but you haven't registered with LifeBuckets. | **Register** · Use another Google account · Cancel | Confirmed by Pablo (brief). With `formerLink: true` from `GET /api/registration`, a former linked user the migration skipped, the text adds "Your tracker in Google Sheets is untouched; LifeBuckets no longer opens it." Registering for local mode clears the flag, so the line shows only before then (05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md)) |
| Register, 409 `already_registered`: `already-registered` | The app continues as Log in. The first screen shows once: "You already have an account, so you're logged in. Nothing changed." | As usual | Confirmed by Pablo (brief); nothing is created |
| Log in, local tracker in this browser | The stored phase's screen, with the local notice | As usual | Confirmed by Pablo (R1) |
| Log in, local tracker not in this browser | [Page 27](27-local-mode.md)'s missing-copy screen | – | Confirmed: never silently replaced |
| Log in, tracker in Drive | The stored phase's screen, as before SPRINT-012 | As usual | Existing, kept |
| 403 `grant_ended` on any tracker call: approval missing, revoked or expired | **Google Drive needs your approval again, so LifeBuckets can't open or save your tracker.** | **Reconnect Google** · Sign out | Confirmed by Pablo (12 December); [page 32](32-account-menu-and-drive-approval.md) |
| Google account picked differs, `account_mismatch` | You picked a different Google account. Choose {account} to continue. | **Try again** · Sign out | Proposed wording |

{account} is the signed-in Google account's name as Google shows it. "Cancel" and "Use another Google account" sign out of the app and return to the choice. Closing an account and registering again starts a new registration, kept apart from the old one ([page 30](30-close-account.md)).

## States

| State | What changes |
| --- | --- |
| Offline, with no registration in this browser | Both buttons are disabled with "Connect to the internet to register or log in." (R1). A browser that holds a registration opens from it and checks back once online |
| Google sign-in cancelled or failed | Back to the choice, with "Google sign-in didn't finish. Nothing changed." |
| LifeBuckets unreachable | "We couldn't reach LifeBuckets. Nothing changed. Try again." |
| Already signed in | The choice is skipped: a registered user goes to their tracker |
| 403 `not_registered` on a later call, such as after the account was closed elsewhere | "This account was closed." Then the app signs out ([page 30](30-close-account.md)) |
| 409 `membership_changed` | "This account changed on another device, so this tab signed out." Then the app signs out; nothing is written |
| 422 `tracker_too_new` | "Your tracker was saved by a newer version of LifeBuckets. Reload to get it." with Reload; nothing is written |
