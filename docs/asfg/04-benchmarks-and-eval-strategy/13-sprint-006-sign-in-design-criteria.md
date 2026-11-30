# Sprint 006 criteria if Drive were requested at sign-in (not chosen)

Pablo chose between two designs and, on 30 November 2026, picked the stored-token design. The [final criteria](11-sprint-006-drive-criteria.md) follow it: the owner connects Drive separately from sign-in, and the server keeps a refresh token.
Pablo's earlier implementation instead requested Drive permission through the existing Firebase Google sign-in ("Simple as that."). Under that design, consent happens at sign-in, the browser passes a short-lived Google token to the server, and nothing is stored. This page gave one replacement line for each criterion that would have changed.
**Status.** Considered and not chosen. It is kept as a record of the alternative and is not part of the sprint's criteria. 05's assessment is in its `16-sprint-006-sign-in-token-option.md`. Nothing here was verified against Google.

```mermaid
flowchart LR
    choice{"Pablo's<br/>design choice"}
    choice -->|"stored token"| p11["Page 11 as written"]
    choice -->|"Drive at sign-in"| swap["Swap in from this page:<br/>AC01–AC07,<br/>AC10 and AC13"]
    same["AC08, AC09,<br/>AC11, AC12"] --> both["Same under<br/>both designs"]
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class swap warn
    class same,both ok
```

*Figure: Which criteria change with the design. Four criteria hold either way.*

## Replacement wording under the sign-in design

| ID | Criterion if Drive is requested at Google sign-in |
| --- | --- |
| S006-AC01 | Drive permission is requested only on Google's sign-in consent screen, which names Drive access. No Drive request is made until the owner opens the Drive page and picks a file, and page load and the Assistant never make one. |
| S006-AC02 | The sign-in consent asks for Google's sign-in scopes and `drive.file` only; any broader Drive scope fails the check. |
| S006-AC03 | The owner approves individual files only, in Google's Picker. A read returns an approved file's name, type and modified time, never its contents; any other file, including one pasted by link, is refused with no details shown. |
| S006-AC04 | Every Drive endpoint answers 401 without a valid sign-in and 403 for any other account, before any Google call. The server accepts only a Google token issued to LifeBuckets with `drive.file`, and uses it only for the request that carries it. |
| S006-AC05 | Disconnecting revokes the grant at Google, discards the browser's Google token, clears every approval and shows "not connected". Reads are refused until the owner grants Drive again. If Google does not confirm the revocation, the page says so. |
| S006-AC06 | If Google ends access, the next read returns no file details; the browser discards its token, approvals are cleared, and the page asks the owner to grant Drive again, showing nothing read earlier. |
| S006-AC07 | No refresh token exists anywhere. The browser's short-lived Google token is kept only in memory and sent only with Drive requests; it never appears in browser storage, cookies, addresses, responses or logs, and the server keeps nothing after the request. |
| S006-AC10 | As on page 11, except: Pablo signs in with Google (the consent names Drive) instead of connecting, and after the token expires the page asks Pablo to sign in again before reading. |
| S006-AC13 | Nothing from Google is stored on the server. When the browser's token has expired, the next read asks the owner to sign in with Google again instead of failing silently. |

## What changes beyond the wording

- **S006-CONNECT itself.** Connecting is no longer separate from sign-in, so the owner may be unable to sign in with Google without granting Drive. Pablo's objective says "connect Google Drive explicitly". Whether sign-in consent is explicit enough is for Pablo, with 02.
- **AC03's refusal.** With nothing stored, the server may keep no approved list, so Google's `drive.file` limit would refuse the unpicked file. The check then observes "refused, no details" rather than "refused before calling Drive".
- **Unverified, for 05 and 06:**
  - whether the owner can decline Drive at sign-in and still use the map;
  - whether Firebase keeps the Google token in browser storage (the leak scan would catch it);
  - whether re-granting Drive restores files picked earlier;
  - how long the token lasts.
- **Tests.** The Auth emulator issues no real Google token, so the browser journey must stub the sign-in token as well as the Picker. Email sign-in would have no Drive access at all.
