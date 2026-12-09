# Push-to-deploy, phases A–B: check the start and deploy the backend on push

Part of [push-to-deploy](README.md), which draws the flow and defines the placeholders.

## Tools and access the agent needs

- `gcloud`, signed in to an account with Owner on `<PROJECT_ID>`. Check with `gcloud config list` and `gcloud projects describe <PROJECT_ID>`.
- `gh`, signed in with `repo` and `workflow` scopes. Check with `gh auth status`.
- Read access to the repository, to check the Dockerfile and the build script.
- No step needs secret **values**. Read only secret metadata (names and version numbers), never `versions access`.

## Phase A: check the starting point (read-only)

1. Confirm the service exists, and save its settings as a baseline to compare against later:
   ```sh
   gcloud run services describe <SERVICE> --project <PROJECT_ID> --region <REGION> --format=json > baseline.json
   ```
   Note the service account, CPU and memory limits, max instances, timeout, concurrency, environment variable **names** and secret references. Don't print secret values or personal IDs.
2. Read the Dockerfile and note **which folder it expects as the build context**. A Dockerfile at `server/Dockerfile` that copies `server/...` must be built from the **repository root**. In the worked example, this one fact caused the only failure in the dev setup.
3. Find the health URL and the requests that must be refused. For example: a health route → 200, and anonymous calls to protected routes → 401.

## Phase B: backend deploys on push (Cloud Build trigger)

**The human does this part in the console, because it needs their GitHub sign-in.** Guide them screen by screen and ask for screenshots.

1. Open `https://console.cloud.google.com/run/detail/<REGION>/<SERVICE>/revisions?project=<PROJECT_ID>`.
2. Open the **Source** tab and click **Connect to repo**. Older consoles call it "Set up continuous deployment".
3. Choose **Cloud Build**, then **GitHub**. If it says "The GitHub App is not installed", click **Install Google Cloud Build**. On GitHub choose the owner account, select **Only select repositories**, pick the repository, then click Install.
4. Back in the console, pick the repository and tick the consent box. Skip the optional "Container Analysis". Click **Next**.
5. Set **Branch** to `^<BRANCH>$` (the console fills in `^main$` by default, so check it) and **Build type** to **Dockerfile**. Set **Source location** to the Dockerfile path, for example `/server/Dockerfile`.
   - Don't choose buildpacks for a repository whose root is a Node project: it would build the wrong app, and it would ignore the pinned base image, non-root user and start command.
6. Click **Save**. The console creates the trigger and **runs a first build immediately**.

**Then the agent fixes the build context**, with the human's go-ahead. The console always uses the Dockerfile's folder as the context. If the Dockerfile needs the repository root, the first build fails, and the live service isn't affected.

```sh
ID=$(gcloud builds triggers list --project <PROJECT_ID> --format="value(id)" --filter="github.push.branch='^<BRANCH>$'")
gcloud builds triggers describe $ID --project <PROJECT_ID> --format=json > trig.json
python3 - <<'EOF'
import json
d = json.load(open("trig.json"))
for k in ("createTime", "resourceName"): d.pop(k, None)
args = d["build"]["steps"][0]["args"]      # docker build ... <context> -f server/Dockerfile
args[args.index("server")] = "."           # repository root as the build context
json.dump(d, open("trig2.json", "w"))
EOF
gcloud builds triggers import --project <PROJECT_ID> --source trig2.json
gcloud builds triggers run $ID --project <PROJECT_ID> --branch <BRANCH>
```

`gcloud builds triggers export` doesn't exist; use `describe` and then `import`. Python's `yaml` may be missing, so use JSON.

**Verify.** The build shows `SUCCESS`, and a new revision serves 100% of traffic. Compared with `baseline.json`, the service account, limits, max instances, timeout, concurrency, environment variable names, secret references and owner setting are all unchanged: the trigger's deploy step, `gcloud run services update --image=...`, changes only the image. The health URL returns 200, and anonymous calls return 401.

**What to know about it.** The trigger runs as the project's **default compute service account** (`<PROJECT_NUMBER>-compute@developer.gserviceaccount.com`), which often has broad rights: record those rights as a known risk on the project's operations page. The service URL may also appear as `https://<SERVICE>-<PROJECT_NUMBER>.<REGION>.run.app`; both forms work.
