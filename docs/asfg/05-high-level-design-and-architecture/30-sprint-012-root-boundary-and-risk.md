# SPRINT-012: the root boundary, authorized users and the risk that remains

On 12 December 2026 Pablo confirmed the full `drive` scope for SPRINT-012 with a detailed directive, which 00 relayed. LifeBuckets "is a participant in an existing personal information ecosystem, not the exclusive owner of that ecosystem". This page sets the boundary that keeps it so, the users it is open to, and the risk Google does not cover. It continues [page 24](24-sprint-012-user-owned-files.md).

**Status.** ASFG-05's design for SPRINT-012, 12 December 2026. Not reviewed; nothing is built. What Pablo's live test on dev should show is listed on [page 27](27-sprint-012-close-into-a-copy.md).

```mermaid
flowchart LR
    r["A route asks for<br/>an operation on a file"] --> op{"Operation<br/>permitted?"}
    op -- no --> x["403 operation_not_allowed"]
    op -- yes --> in{"Inside the root,<br/>or the recorded tracker?"}
    in -- no --> y["403 outside_root"]
    in -- yes --> g["Google call, audited"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class op,in,g ours
```

*Figure: Every Drive, Sheets and Docs call passes both checks inside the integration component.*

## The boundary, enforced in code

- **Ancestry.** A file is inside when its parent chain reaches the member's root. The walk goes up to 20 levels, caches folders already known to be inside, and fails closed on any error. The tracker recorded for D3 is the one file allowed outside, by ID; SPRINT-013 removes that exception (Pablo's Q9b, page 41).
- **Shortcuts.** A shortcut is followed only if both the shortcut and its target are inside the root.
- **Destinations.** Create, copy and move all need a destination folder inside the root. Nothing is ever moved out.
- **Permitted operations, a closed list:**
  - read metadata, list children by parent, and read content;
  - create a file or folder (from SPRINT-013, only under the member's own grant; page 41);
  - copy into History;
  - write Sheets values and tabs under the tracker rules;
  - read a Doc and append text to it;
  - set LifeBuckets' own `appProperties` and developer metadata.

  Anything else answers 403 `operation_not_allowed`. The component has no code path for deletion, trash, emptying the trash, permission or sharing changes, ownership transfer, revisions or Drive-wide search.
- **Consequential operations** need explicit authorization from the user, named item by item and recorded in the audit, and SPRINT-012 performs none. A Close copy that fails its check is kept and marked, never trashed (page 27).
- **Choosing the root** uses a server-side folder browser rather than the Picker, so no token carrying `drive` ever reaches the browser. It lists My Drive folders by parent, names only, and is the one listing allowed before a root exists.

## Drive for authorized users only, for the first deployment

Pablo chose "Anyone locally" on 12 December: anyone may register and use local mode, and only allowlisted Google accounts may connect Drive. The allowlist lives as `allowlist/{email}` documents in `lifebuckets-links`. 11 maintains it, and no route writes it. It is checked when Connect starts, against the verified Firebase email, and again at the consent callback and at setup, against the consenting account. A missing entry answers 403 `not_invited`, and no grant or file is created; the member keeps local mode. A member removed later loses the Drive routes with the same answer, and their files are untouched. `GET /api/registration` reports `driveAllowed`, so the page offers Connect only when it is true. The migration makes `linked_no_folder` members only of allowlisted linked users, so no unlisted member normally reaches D3's step. 11's migration script may write the entries in the same run, but only for the linked users Pablo approves, never for every link, because release 1 let any signed-in account link. One removed later meets 403 `not_invited` at that step, and at Reconnect. The day stays open and the shared tracker keeps working until 11 adds them, and the screen says whom to ask. Google's 100-user cap for an unverified app is a second limit, not the mechanism.

## The risk that remains

Google does not enforce our root. A compromised backend, or a stolen refresh token together with the client secret, could reach a member's whole Drive. The mitigations:
- refresh tokens encrypted with KMS, bound to the uid and kind, and in plaintext only in memory during a call;
- a least-privilege runtime: one KMS key, the links database only, and two secrets;
- the closed operation list above;
- audit records of every Google call (kind, file ID and outcome, never content), with `outside_root` flagged;
- revoke on Disconnect Google and Close account;
- the allowlist, and dev holding test accounts only.

What remains, until a member revokes, is Drive-wide access for every member after a full compromise of the backend. Pablo's choice of full `drive` accepts that risk for the personal version.

## Later, for a public product

Restricted-scope verification, with a yearly security assessment, and another look at narrower scopes. The integration component stays inside today's Cloud Run backend, with no new microservice (ADR-07).
