# Sprint 006 approvals and the read-only look

Each numbered line below is one approval the deployment will ask Pablo for, in the order it will ask. An approval covers only the step it names, once. None is implied by starting the sprint, by approving the spike, or by an earlier release (07's B9). No agent approves on Pablo's behalf.

```mermaid
flowchart LR
    before["Before any change<br/>1 read-only look<br/>2 release branch"]
    google["Google setup, B5<br/>3 to 6"]
    release["Release, B9<br/>7 to 10"]
    after["During and after AC10<br/>11 logs, 12 rollback,<br/>13 cleanup"]
    before --> google --> release --> after
```

*Figure: The thirteen approvals in four groups, in the order the release asks for them.*

## Approvals, one line each

1. **Read-only look:** run the read-only commands below against `lifebuckets-bd43d`, and record the results here, before anything changes.
2. **Release branch:** name the Sprint 006 branch for `RELEASE_BRANCH` (08 proposes `codex/sprint-006-google-drive-access`) and where Sprint 006 merges (B7).
3. **Publishing status:** "In production" (05's recommendation) or the Personal audience ([B5-3](11-sprint-006-google-production-setup.md)).
4. **Production OAuth client:** a new Web client whose only redirect is `https://lifebuckets-bd43d.web.app/api/drive/callback` (B5-4).
5. **Production Picker key:** restricted to the Picker API, `https://lifebuckets-bd43d.web.app/*` and `https://docs.google.com/*` (B5-5).
6. **APIs:** keep the Drive API and the Picker API on after the spike (B5-1).
7. **Release commit:** the exact full SHA that 10 reviewed, pushed so it stays in the repository.
8. **`provision`:** create the client-secret and grant secrets, add the client secret's version, and grant the runtime identity Secret Accessor on both and Secret Version Manager on the grant secret only. With a fresh release state, this also adds a new OpenAI key version.
9. **`backend`:** build and deploy one new Cloud Run revision, with the Drive settings and both secret bindings.
10. **`hosting`:** publish the build with the `/api/drive` rewrites.
11. **Logs for D30:** read the service's Cloud Logging entries for `drive token refreshed` during AC10.
12. **Rollback:** roll back at once if a [stop condition](14-sprint-006-rollback-and-cleanup.md) occurs during the session, or ask first.
13. **Cleanup:** delete the spike's client and key once neither the spike nor AC10 needs them.

**Cost note.** Two more secrets, a Cloud Build run, Cloud Run requests, and Drive and Picker calls. For one owner this is expected to be small (**inferred**). Current prices were not checked, and billing stays with Pablo.

## The read-only look, proposed first

What runs today is unverified ([README](README.md#two-deployment-limits)). The release saves the "previous" identities it replaces, but nobody knows yet what they will be. Pablo runs these in his own terminal, or authorizes 11 to run them once. None changes anything, and no secret value is read:

- `gcloud projects describe lifebuckets-bd43d` and `gcloud billing projects describe lifebuckets-bd43d`.
- `gcloud run services describe lifebuckets-chat --region=northamerica-northeast1 --project=lifebuckets-bd43d`: serving revision, traffic, image and secret binding names. Then `gcloud run revisions list` for the service, to see whether R4's `lifebuckets-chat-00002-t8b` remains.
- `gcloud secrets list`, `gcloud secrets versions list lifebuckets-chat-openai` and `gcloud secrets get-iam-policy lifebuckets-chat-openai`, each with `--project=lifebuckets-bd43d`.
- `gcloud services list --enabled --project=lifebuckets-bd43d`, to see whether the Drive and Picker APIs are on.
- In the Firebase console: Hosting's release history (the current release, and whether R4's version `d369e00b6623fead` remains) and the Firestore rules, compared with `firestore.rules`.
- In Google Auth Platform: Audience, Data access, Clients and Credentials ([B5-0](11-sprint-006-google-production-setup.md), the same look as the spike's G0).
- On Pablo's machine: whether R4's `.env.chatkit-release.json` exists, and which commit it names.

The record keeps identities, names and states only. Environment values such as the owner UID, email addresses and key values stay out of it.
