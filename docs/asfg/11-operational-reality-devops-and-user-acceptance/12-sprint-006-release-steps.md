# Sprint 006 release steps

These steps release Sprint 006 once 10 has reviewed a commit and Pablo has approved each step ([approvals](15-sprint-006-approvals-and-read-only-look.md)). **Code shows** today's [`deploy.py`](../../../scripts/chatkit/deploy.py). Its Sprint 006 changes are 08's specification ([page 19](../08-low-level-design/19-sprint-006-taxonomy-and-release.md), task T14) and are not built yet.

```mermaid
flowchart TB
    pre["preflight, read-only:<br/>project, billing, one owner"]
    gate{"HEAD equals --commit,<br/>clean tree, RELEASE_BRANCH?"}
    prov["provision: two Drive secrets,<br/>client secret version, IAM"]
    back["backend: new revision,<br/>Drive settings, two secret bindings"]
    pause["Old web app still serving:<br/>check the Assistant"]
    host["hosting: publish with<br/>/api/drive rewrites"]
    ac10(["Pablo's hosted check"])
    stop["Stop: no cloud command"]
    pre --> gate
    gate -- yes --> prov --> back --> pause --> host --> ac10
    gate -- no --> stop
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class stop bad
```

*Figure: The release in order. **Code shows** the gate, then the preflight again, before every changing step. A failure in any step stops the release ([rollback](14-sprint-006-rollback-and-cleanup.md)).*

## Before the first command

- **Release branch (AC11, T14).** A constant `RELEASE_BRANCH` replaces the Sprint 004 literal at line 71. It accepts only the branch Pablo names and still refuses any other branch, a dirty tree or another commit before any cloud command. 08 proposes `codex/sprint-006-google-drive-access` until Pablo names one. Where Sprint 006 merges is also open (07's H2 and B7).
- **Release commit.** The full SHA that 10 reviewed and that passed AC09 (T16), pushed so it stays in the repository. The R1 to R4 commits are missing from it ([risks](07-operational-risks.md)).
- **Local ignored files on Pablo's machine.** `.env.local` holds `OPENAI_API_KEY` and the B5-4 and B5-5 values, and `.env.hosted` holds the ChatKit domain key; Node 24 is installed. Neither file exists in this checkout. No value goes into a document.
- **Release state.** **Code shows** the script refuses a `.env.chatkit-release.json` written for another commit. Where R4's file is, is unknown. Keep it outside the repository as rollback evidence, then start with a fresh one. With a fresh state, **code shows** `provision` adds a new version of the OpenAI key secret from `.env.local`.

## Steps, in order

1. **`preflight`.** Read-only and allowed on any branch. It checks the project number and state, that billing is on, and that exactly one enabled owner account exists. Run it alone first.
2. **`provision --execute --commit <SHA>`.** Today's steps plus, per 08: create the client-secret and grant secrets if absent, add the client secret's version, and grant the runtime identity Secret Accessor on both and Secret Version Manager on the grant secret only. Afterwards, read each policy with `gcloud secrets get-iam-policy` (read-only).
3. **`backend`.** Build, then deploy one revision with 08's [Drive settings](../08-low-level-design/17-drive-simulated-google-and-settings.md#settings) in `--set-env-vars` and `--set-secrets=OPENAI_API_KEY=lifebuckets-chat-openai:<v>,DRIVE_CLIENT_SECRET=<client-secret secret>:<v>`. gcloud documents that `--set-secrets` replaces every binding, so both go in one flag (08's D32). The grant secret is never bound; the service reads and writes it. `--max-instances=1` stays, because the callback's state lives in one instance's memory. *Proposal:* pin the client secret's version, as the OpenAI key is pinned. The script then expects health, and 401 from anonymous chat, `GET /api/drive` and `POST /api/drive/connect`.
4. **Pause.** The previous web app still serves and calls only chat, so check that the Assistant works. Backend comes first because the old web app never calls `/api/drive` (**inferred**, as in R3).
5. **`hosting`.** Build, save the previous Hosting release, publish with the `/api/drive` rewrites (T15), and repeat the checks through `lifebuckets-bd43d.web.app`.
6. **Record** the identities in the [hosted check record](13-sprint-006-hosted-check-record.md); then Pablo's check begins.

If a Drive setting is missing, 08's start-up rule refuses to start the revision. Cloud Run should then keep serving the previous revision, and the step fails (**inferred**). Use only `lifebuckets-bd43d.web.app` for AC10: it is the address registered for ChatKit and for the callback.
