# Sprint 006 alignment review: 05 Architecture

This is ASFG-05's first-pass review of SPRINT-006, "connect Google Drive". It answers blocker B3 and the shared question of whether a smaller scope would do.
It was written on 30 November 2026, read-only against the baseline below. It changes no sprint, code or other stage's file, and claims no acceptance.
**Superseded in part.** After Pablo's decisions, the [correction round](15-sprint-006-correction-round.md) revised pages 11 to 14 and the decision record, and its verdict replaces the one below. This page stays as the first-pass record.

```mermaid
flowchart LR
    q["B3: how does the<br/>design deliver?"]
    d["Design, flow,<br/>trace: pages 11-13"]
    s["Smaller scope:<br/>page 14, 36 to 23"]
    c["Decision package:<br/>options A to D"]
    v(["NEEDS_DECISION:<br/>connection lifetime"])
    q --> d & s & c --> v
```

*Figure: How the review is organized. The [design](11-sprint-006-drive-design.md), [OAuth flow](12-sprint-006-oauth-and-revocation.md), [trace](13-sprint-006-commitments-traced.md), [smaller scope](14-sprint-006-smaller-scope.md) and [decision](decisions/Google%20Drive%20access%20for%20the%20server/README.md) hold the detail.*

## Baseline, sources and independence

- **Baseline.** Branch `codex/sprint-006-google-drive-access` at `0ec542d`. `.asfg/sprint.json` SHA-256 starts `2953d11bbf9b`, and brief pages 13 and 14 start `79b44123e47b` and `8e80deec4e4e`.
- **Sources.** Every source in the brief matched its listed hash, except 02's two pages, which 02 is editing. I also read `app/data/client.ts` (`af04827a4ef5`), `vite.config.ts` (`157dbdfdd193`), `e2e/serve.mjs` (`b86307dd5779`), the container and ignore files, `server/pyproject.toml` and its lock, `firestore.rules` and `scripts/check-production.mjs`.
- **Google.** Six documentation pages were read on 30 November 2026 ([facts](decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md)). Any other Google behavior is marked unverified.
- **Independence.** Before saving, I saw 02's uncommitted edit recording D2, and lines in 03's pages naming UC-10, SC-08 and SC-09. I read no Sprint 006 review or scenario from 02, 03 or 04.
- **Commitments covered.** All twelve IDs, each traced to a mechanism and an observation.

## Findings

| # | Kind | Finding | Owner |
| --- | --- | --- | --- |
| F1 | Confirmed | Planning's assumption holds. The Drive endpoints join the existing Python service under `/api/drive` and reuse its owner check, in one module rather than a package. | 05 |
| F2 | Missing | How long a connection lasts. Keeping it in memory stores no credential. A durable connection needs a token store and new IAM. The owner sees the difference. | Pablo |
| F3 | Contradiction | AC04 requires 401 without a sign-in, but Google's redirect to the callback cannot carry the Firebase token. A single-use state bound to the owner must protect it instead. | 04 |
| F4 | Contradiction | Google recommends `drive.file`, but for existing files it needs the Picker's browser token, which S006-SECRETS forbids. The minimum workable scope is `drive.readonly`, which is restricted. | 05; 11 for B5 |
| F5 | Ambiguous | What can be approved. Reading inside a folder conflicts with AC03's "before calling Drive" unless child lists are cached. Files only is smallest. | 03 |
| F6 | Ambiguous | On untrusted devices, sign-in lives in memory, so the trip to Google signs the owner out. | 03, 08 |
| F7 | Scope | 15 paths are not needed and 2 replace them, giving 23 in place of 36. | Pablo |

## Required amendments (proposals)

1. Pablo decides F2. The recommendation is option A: memory only, reconnect at each visit.
2. 04 rewords AC04 for the callback (F3).
3. AC02's recorded scope is `https://www.googleapis.com/auth/drive.readonly` alone, from a Drive-only OAuth client.
4. Pablo decides whether to adopt page 14's scope. Firestore storage under option B would bring back the conditional rules tests.

## Downstream effects

- **03:** files or folders; reconnecting at each visit under option A; signing in again on untrusted devices.
- **04:** observations on page 13; revocation timing at Google is unverified for AC06.
- **06:** a proof of concept with the project's real OAuth client, covering the restricted-scope consent, the warning and revocation.
- **07:** carry the proposed scope to Pablo.
- **08:** endpoint and error contracts from page 11.
- **09:** `--set-secrets` must name both secrets.
- **11 (B5):** the Drive-only client, the redirect address `/api/drive/callback`, the consent-screen status, and the Drive API.
- **OD-06:** stays a separate 05 record, not a Sprint 006 blocker; Drive does not change sign-in.

Verdict: NEEDS_DECISION
