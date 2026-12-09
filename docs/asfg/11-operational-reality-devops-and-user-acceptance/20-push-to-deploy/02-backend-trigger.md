# 2. Backend trigger: Cloud Run continuous deployment

[Push-to-deploy guide](../20-push-to-deploy-runbook.md), page 2 of 8. The human does the console part, because it needs their GitHub sign-in. Guide them screen by screen, and ask for screenshots.

## Console steps (human)

1. Open `https://console.cloud.google.com/run/detail/<REGION>/<SERVICE>/revisions?project=<PROJECT_ID>`.
2. Open the **Source** tab and click **Connect to repo**.
3. Choose **Cloud Build**, then **GitHub**. If it says the GitHub App is not installed, click **Install Google Cloud Build**, choose **Only select repositories**, pick the repository, then click Install.
4. Pick the repository, tick the consent box, skip "Container Analysis", then click **Next**.
5. Set **Branch** to `^<BRANCH>$` (the box defaults to `^main$`). Set **Build type** to **Dockerfile**, and **Source location** to the Dockerfile path, for example `/server/Dockerfile`. Don't pick buildpacks: in a repository whose root is a Node app, they build the wrong thing.
6. Click **Save**. The console creates the trigger and runs a first build straight away.

## Build-context fix (agent, with the human's go-ahead)

The console always uses the Dockerfile's folder as the build context. If the Dockerfile needs the repository root, the first build fails. The live service isn't touched. Fix the trigger, then rerun it:

```sh
ID=$(gcloud builds triggers list --project <PROJECT_ID> --format="value(id)" --filter="github.push.branch='^<BRANCH>$'")
gcloud builds triggers describe $ID --project <PROJECT_ID> --format=json > trig.json
python3 - <<'EOF'
import json
d = json.load(open("trig.json"))
for k in ("createTime", "resourceName"): d.pop(k, None)
args = d["build"]["steps"][0]["args"]   # docker build ... <context> -f server/Dockerfile
args[args.index("server")] = "."        # repository root as the build context
json.dump(d, open("trig2.json", "w"))
EOF
gcloud builds triggers import --project <PROJECT_ID> --source trig2.json
gcloud builds triggers run $ID --project <PROJECT_ID> --branch <BRANCH>
```

There is no `gcloud builds triggers export`: use `describe`, then `import`. Python's `yaml` module may be missing, so the script uses JSON.

## Checks

- The build shows `SUCCESS`, and a new revision serves 100% of traffic.
- Compared with `baseline.json`, these are all unchanged:
  - the service account, limits, timeout, concurrency and max instances;
  - the env var names, the secret references and the owner setting.
- Why the settings stay: the trigger's deploy step is `gcloud run services update --image=…`, which changes only the image.
- Health returns 200, and anonymous calls return 401.

## Known risk

The trigger runs as the project's **default compute service account** (`<PROJECT_NUMBER>-compute@developer.gserviceaccount.com`), which often has broad rights. A dedicated build account is a possible hardening step. **UNVERIFIED**: it hasn't been tried.

Next: [3. Keyless sign-in](03-keyless-sign-in.md).
