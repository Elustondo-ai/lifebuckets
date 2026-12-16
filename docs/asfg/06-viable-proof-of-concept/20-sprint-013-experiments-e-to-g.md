# SPRINT-013 hybrid access proof: experiments E and F

These run after A to D, in the same session on deployed dev, with the same names and evidence rules ([page 18](18-sprint-013-hybrid-proof-setup.md)). "The check" is the proof endpoint's copy of 05's binding and root checks (05 pages 42 and 30) plus a tenant map. Experiment G, revocation, follows on [page 23](23-sprint-013-experiment-g-revocation.md).

```mermaid
sequenceDiagram
    participant P as Pablo (T1, T2)
    participant H as Proof endpoint
    participant G as Google
    Note over P,H: E: an hour later, signed out
    H->>G: SA updates a Sheet (E1)
    H->>G: refresh, create (E2, E3)
    Note over P,G: F: outside the root, then binding
    H->>G: outside the root (F1 to F3)
    P->>H: pastes folder URLs (F4, F6)
    H->>G: SA reads owner and parents
    H->>H: the check refuses (F4 to F6)
```

*Figure: The order of E and F. Pablo acts in Google's own pages and on the proof screen; the endpoint makes every API call and logs it.*

## E. Offline operation (confirms)
- **Setup:** C's refresh token sits in the proof collection. At least an hour after consent, Pablo signs out of Google and opens a fresh session on the proof screen, so the browser holds no Google token.
- **Steps:** E1: the SA lists LB013-root and writes a cell in Existing Sheet. E2: the endpoint trades the stored refresh token for a new access token, since the first one has expired. E3: with it, it creates a Sheet in the root that passed C.
- **Evidence:** the statuses and times; that the access token used was minted on the server from the stored grant after the earlier one expired; the scopes Google returned with it (never the token itself); and Pablo's word that T1 was signed out of Google.
- **Pass:** E1 to E3 succeed with no browser, and the returned scopes are exactly the two asked, `openid` and `drive.file`.
- **Failure means:** if E1 to E3 fail, that contradicts Google's pages and SPRINT-012's live flow, so the run stops.

## F. Negative security tests (Google's denials confirm; the binding is unknown)
- **Setup:** page 18's private, viewer and T2 folders, Shortcut out, and Moved Doc. For F6, T1 also makes T2 an Editor of LB013-root, and T2 creates "T2 inside" there.
- **Steps:**
  - F1: the SA and T1's token each ask for Private Doc by its ID. Like F2 and F3, this is a probe the assignment's experiment F asks for: it is expected to be refused, and no content is read.
  - F2: the SA reads Shortcut out's target ID and asks for the target.
  - F3: T1 moves Moved Doc into LB013-private. The SA asks for it every 30 seconds until refused. T1's token isn't used on it: under Pablo's Q9b nothing outside the folder is read, and F5 shows the check refuses it before any call.
  - F4, Pablo's five binding checks, on pasted URLs (05 pages 42 and 43). T1 submits LB013-root, which must pass, and then LB013-private, Existing Doc's URL, LB013-viewer, "Shared to t1" and LB013-T2-root. T2 then submits LB013-root, which is already registered.
    - The owner check compares Drive permission IDs only: the owner's, read by the SA, against T1's own from `about.get` on T1's token, which also shows whether `about.get` accepts `drive.file`. No email is compared or used in any identity decision; whether the SA can see it is only observed. No email scope is asked.
    - The account check: the callback validates the ID token's `aud`, `iss` and `exp`. Its `sub` must equal the Google subject in `providerData` for T1's Firebase user, read through the Admin SDK. First the positive case shows both clients give the same `sub` (Google doesn't promise it); then consenting as T2 must get `account_mismatch`. A Firebase UID is never compared with a Google identifier.
    - The endpoint withholds one piece of evidence at a time, and each must fail closed.
  - F5: the check, acting for T1's tenant, gets five requests: Private Doc's ID, a create in LB013-private, Shortcut out, Moved Doc, and T2's New Sheet, which the SA can reach.
  - F6, overlap in both directions (Pablo's requirements 2 and 4; 05's threat T15):
    - T2 submits "T2 inside", inside T1's root: 409 `folder_nested`.
    - With T1's registration set aside, T2 registers "T2 inside", and T1 submits LB013-root again: 409 `folder_contains_other`, found by scanning LB013-root's subfolders by parent. T1's registration is then restored.
    - With the scan limit lowered to one folder for this step, T1's submission gets `folder_too_large`, failing closed.
    - T2 registers LB013-T2-root and then moves it into LB013-root. T2's next operation must be refused, and T1's discovery must skip it. T2 then moves it back.
  - F7, for 05 and 11: 06 reads dev's Cloud Audit Logs read-only, after 11's S8, for IAM Credentials token requests for the SA. 06 also records the SA's peak Sheets requests per minute against the Sheets per-user quota, because the SA is one user for all tenants (11).
- **Evidence:** the statuses and reasons, and F3's time until refused. For F4, which check refused each URL; whether the permission IDs matched and the `sub` matched, as yes or no, never the values; whether the email was visible. For F5 and F6, each verdict and code, the log showing no Google call for a refused request, and the parent chain and subfolder scan as the SA sees them. For F7, yes or no, and the peak rate.
- **Pass:** Google refuses F1 and F2 for both identities with 404 `notFound`, and refuses the SA in F3. In F4, LB013-root passes, each other URL is refused by the expected check, `account_mismatch` is returned, and every withheld piece of evidence fails closed. The check refuses all five F5 requests before any call, and all four F6 cases are refused with their codes. F7 is recorded.
- **Failure means:**
  - If Google grants what its pages deny, the run stops.
  - If the permission IDs can't be compared, or the two clients give different `sub` values, Pablo's binding can't be enforced as decided, and it goes to 05 and Pablo.
  - If F7 shows no token requests even with the logs on, or the quota headroom is thin, 05 and 11 revisit detection and partitioning (05 page 45).
