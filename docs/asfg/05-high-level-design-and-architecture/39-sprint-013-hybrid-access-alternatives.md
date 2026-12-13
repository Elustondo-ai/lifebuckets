# SPRINT-013: hybrid Google access, the alternatives and trade-offs

On 13 December 2026 Pablo asked for a sprint "primarily about improving the security & privacy experience", using "both service account sharing and OAuth 2", as 07's [brief](../07-planning/44-sprint-013-planning-brief.md) records. His reference is the PDF "Your life. Your information. Your control." This page is deliverable 2: the alternatives, with a recommendation. Pages 40 to 46 hold the ADRs, diagrams, threat model and lifecycle. The google-verification sub-session writes §10 on page 47.

**Status.** ASFG-05, planning only, 13 December 2026. Nothing is built, and the hybrid model stays unproven until 06's experiments A to G pass. The baseline is pages 24 to 38 (SPRINT-012, closed unfinished), whose full-`drive` flow works on dev and stays until the experiments pass. Code read at `ab386a8` on `dev` (`server/gwi/`).

```mermaid
flowchart LR
    a0["A0 full drive<br/>(today's baseline)"] -->|"restricted scope,<br/>consent says all files"| x["Trust barrier"]
    a1["A1 drive.file only"] -->|"files added later<br/>stay invisible"| y["Loses discovery"]
    a2["A2 service account only"] -->|"its files would not<br/>be the user's"| z["Cannot create for the user"]
    a3["A3 hybrid: sharing<br/>plus drive.file"] --> ok["Recommended"]
    classDef rec fill:#dcfce7,stroke:#15803d,color:#1f2937
    class a3,ok rec
```

*Figure: Only the hybrid covers both reading what exists and creating what the user owns, without a restricted scope.*

## The alternatives

| Option | How it works | Gains | Costs |
| --- | --- | --- | --- |
| A0 Full `drive` | SPRINT-012: user OAuth to the whole Drive, held to a root folder in our code | Works on dev today; one consent step | Google lists `drive` as restricted, so the app needs restricted-scope verification and a yearly security assessment. Consent reads as access to every file, and only our code holds the boundary |
| A1 `drive.file` only | The app sees only files it created or the user picked | Non-sensitive scope; Google holds the boundary | Files that the user, ChatGPT or another app add to the folder stay invisible unless picked one by one, so discovery fails |
| A2 Service account only | The user shares a folder with our service account as Editor | Google sharing holds the boundary; nothing to consent to | Files a service account creates belong to it, in its own storage, not to the user (Google's create-file guide; experiment D records what happens). So it cannot create the user's tracker, copies or snapshots |
| **A3 Hybrid** | The service account reads and updates what is shared; user OAuth with `drive.file` creates user-owned files | Both jobs done; two controls the user can inspect in Google; no restricted scope left | Two setup steps; one service account on many users' folders, so tenant isolation is ours; creating in nested folders and copying an adopted tracker are unproven (experiments C and D) |
| A4 One service account per user | A3, with a service account created per user | Stronger isolation | Project limits on service accounts, and a new provisioning path, with no demonstrated need yet |
| A5 Domain-wide delegation | An admin grants the app access to a whole Workspace domain | — | Not available for ordinary personal accounts, which Pablo requires |

## Recommendation: A3, with one dedicated service account

The hybrid is the only option that meets both §4.2 (read and update what exists) and §4.3 (create user-owned files) without a restricted scope. [Page 47](47-sprint-013-verification-readiness.md) confirms the effect: if production's consent screen lists only `drive.file` and the sign-in scopes, none of these apply any more: the restricted-scope review, the security assessment, the unverified-app screen and the 100-user cap. Brand verification remains, so the app can show its name and logo. A4 stays a future option if a demonstrated need appears.

**The gaps the experiments must close before 05's design is final:**
- creating a file in the root, and in an existing subfolder, with `drive.file` alone (C, D);
- whether the service account can then read what the user created (C);
- a native copy at Close of a tracker LifeBuckets did not create (C);
- moving files inside a personal My Drive (D);
- work done after the browser has closed (E).

If one fails, 05 presents alternatives and never falls back to full access silently.
