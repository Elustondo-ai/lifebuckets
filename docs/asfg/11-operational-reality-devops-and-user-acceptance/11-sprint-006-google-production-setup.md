# Sprint 006 production Google setup (B5)

B5 is the Google setup that the hosted check (S006-AC10) needs and that the release script deliberately leaves to a person ([08's page 19](../08-low-level-design/19-sprint-006-taxonomy-and-release.md)). Pablo makes each change himself in the console of `lifebuckets-bd43d`, once he has approved it ([approvals](15-sprint-006-approvals-and-read-only-look.md)). Nothing here has been opened or changed.

The steps follow the spike's console order ([06's run guide](../06-viable-proof-of-concept/10-sprint-006-spike-run-guide.md)). The spike has not run yet, so "covered" means covered once it runs as planned; the step then only confirms that the setting is still in place. If the spike's P1 or P2 fails, the design returns to Pablo and this page changes.

```mermaid
flowchart TB
    s0["B5-0 Look: audience,<br/>status, project number"]
    s1["B5-1 Drive API and<br/>Picker API on"]
    s2["B5-2 drive.file in<br/>data access"]
    s3["B5-3 In production,<br/>or Personal audience"]
    s4["B5-4 Production client,<br/>web.app callback only"]
    s5["B5-5 Production Picker key,<br/>web.app and docs.google.com"]
    s6["B5-6 Secrets and IAM,<br/>by the provision step"]
    s7["B5-7 Two dummy<br/>Drive files"]
    s0 --> s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7
    classDef look fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    classDef spike fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef new fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef script fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class s0 look
    class s1,s2,s7 spike
    class s3,s4,s5 new
    class s6 script
```

*Figure: B5 in console order. Grey only looks. Green is covered by the spike and only confirmed. Amber is new for production. Blue is done by the release script, not in the console.*

| Step | Where | What to do | Spike |
| --- | --- | --- | --- |
| B5-0 | Google Auth Platform: Overview, Audience | Look only: user type, publishing status, test users, and the project number. Part of the [read-only look](15-sprint-006-approvals-and-read-only-look.md#the-read-only-look-proposed-first) | G0 |
| B5-1 | APIs and Services: Library | The Google Drive API and the Google Picker API are on. The server's `files.get` needs the Drive API, which 05's list omitted | G3: confirm |
| B5-2 | Google Auth Platform: Data access | `https://www.googleapis.com/auth/drive.file` is listed, and no other Drive scope | G1: confirm |
| B5-3 | Google Auth Platform: Audience | Publishing status "In production", as 05 recommends, or the Personal audience. In Testing the connection would end every 7 days | New: G1 leaves the status alone |
| B5-4 | Google Auth Platform: Clients | A new Web application client whose only redirect URI is `https://lifebuckets-bd43d.web.app/api/drive/callback`, with no JavaScript origin. The ID and secret go to the password manager, then into the ignored `.env.local` as `DRIVE_CLIENT_ID` and `DRIVE_CLIENT_SECRET` | New: the spike's G2 client also allows `localhost`, and its secret was typed in a terminal |
| B5-5 | APIs and Services: Credentials | A new API key restricted to the Google Picker API and to `https://lifebuckets-bd43d.web.app/*` and `https://docs.google.com/*`, with no `localhost`. Into `.env.local` as `DRIVE_PICKER_API_KEY` | New: G4's key is for `localhost` |
| B5-6 | Secret Manager and IAM, by script | `provision` creates the client-secret secret and the grant secret (08 suggests `lifebuckets-drive-grant`), adds the client secret's first version, and grants the runtime identity Secret Accessor on both and Secret Version Manager on the grant secret only. No project-wide role ([release steps](12-sprint-006-release-steps.md)) | Not needed for the spike |
| B5-7 | Drive, Pablo's account | For AC10: one dummy file to approve and one never approved, whose link is pasted. No personal files | G6: reuse |

After AC10, delete the spike's client and key, or remove `localhost` from them, once nothing needs them.

## Google behavior not verified here

- **From Google's pages, as read by 05 on 30 November 2026, not checked on this project:** `drive.file` is non-sensitive, so no verification is required; Testing ends grants after 7 days; the Personal audience avoids that, but only the project creator can then authorize; six months unused ends a grant; a website-restricted Picker key must allow `https://docs.google.com/*`. [05's facts](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md).
- **Unverified anywhere:** what the consent screen shows without brand verification; whether the project creator is the owner's account; whether Hosting passes the callback's query string to Cloud Run (the first AC10 connect shows it); and current console labels (older consoles say "OAuth consent screen").
- **Inferred, unverified:** the consent configuration is shared with Firebase's Google sign-in. If it is in Testing today, moving to In production may let any Google account through Google's screen at sign-in. The owner-only rules and the owner check still refuse them. B5-0 shows the current status.
