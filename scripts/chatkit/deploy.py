"""Explicit, commit-gated LifeBuckets release steps. Never invoke cloud mutations on import."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
REGION = "northamerica-northeast1"
SERVICE = "lifebuckets-chat"
REPOSITORY = "lifebuckets-chat"
SECRET = "lifebuckets-chat-openai"
LINKS_DATABASE = "lifebuckets-links"
# SPRINT-012 (05's pages 24 and 30): one OAuth client per environment, its secret, and one KMS key for the members'
# refresh tokens. The runtime identity gets the key and each secret by name, nothing project-wide.
OAUTH_SECRET = "lifebuckets-oauth-client-secret"
KEY_RING, KEY = "lifebuckets", "refresh-tokens"
CLIENT_ID_PATTERN = re.compile(r"[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com")
# SPRINT-013 phase 1's experiment endpoint (server/proof.py), on dev only: its separate OAuth client's secret, the
# integration account it impersonates, and the Firebase uids of the test accounts that may use it.
PROOF_SECRET = "lifebuckets-hybrid-proof-client-secret"
ACCOUNT_PATTERN = re.compile(r"[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com")
# The projects where SPRINT-013's constrained Drive flow is released: the same list as server/app.py (a test keeps them
# equal). Pablo's release adds lifebuckets-bd43d in one reviewed commit (05's page 41).
CONSTRAINED_RELEASED_PROJECTS = ("lifebuckets-dev",)
UID_PATTERN = re.compile(r"[A-Za-z0-9]{1,128}")
# The two approved targets. Each is released only from its own branch into its own project, with its own
# release state and build (S007-AC02). Only prod reads the local key file; dev's key is stored by Pablo (S007-AC05).
TARGETS = {
    "prod": {"project": "lifebuckets-bd43d", "number": "118747582700", "branch": "main",
             "state": ".env.chatkit-release.json", "build": "build:production", "local_key": True},
    "dev": {"project": "lifebuckets-dev", "number": "406602758759", "branch": "dev",
            "state": ".env.chatkit-release.dev.json", "build": "build:dev", "local_key": False},
}
# Set as the owner UID until the dev owner has signed in once; no Firebase UID contains hyphens, so it matches nobody.
PENDING_OWNER = "owner-not-signed-in-yet"


def use_target(name):
    """Point every release step at one approved target. prod is the default when the module is imported."""
    global TARGET, PROJECT, NUMBER, RELEASE_BRANCH, IDENTITY, LINKS_CONDITION, HOST, STATE, BUILD, LOCAL_KEY, KMS_KEY
    target = TARGETS[name]
    TARGET, PROJECT, NUMBER, RELEASE_BRANCH = name, target["project"], target["number"], target["branch"]
    IDENTITY = f"{SERVICE}@{PROJECT}.iam.gserviceaccount.com"
    LINKS_CONDITION = (f'expression=resource.name=="projects/{PROJECT}/databases/{LINKS_DATABASE}",'
                       f'title=lifebuckets-links-only,description=Tracker links database only')
    HOST = f"https://{PROJECT}.web.app"
    KMS_KEY = f"projects/{PROJECT}/locations/{REGION}/keyRings/{KEY_RING}/cryptoKeys/{KEY}"
    STATE = ROOT / target["state"]
    BUILD, LOCAL_KEY = target["build"], target["local_key"]


use_target("prod")


def run(args, *, secret_input=None, structured=False):
    result = subprocess.run(args, cwd=ROOT, input=secret_input, text=True, capture_output=True)
    if result.returncode:
        # Secret-bearing operations must never echo provider values or command output.
        if secret_input is None:
            print(result.stderr, file=sys.stderr)
        raise RuntimeError(f"{args[0]} operation failed (exit {result.returncode})")
    return json.loads(result.stdout) if structured else result.stdout.strip()


def cloud(*args, structured=False, secret_input=None):
    command = ["gcloud", *args, f"--project={PROJECT}", "--quiet"]
    if structured:
        command.append("--format=json")
    return run(command, structured=structured, secret_input=secret_input)


def request_json(url, body=None):
    token = run(["gcloud", "auth", "print-access-token"])
    request = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "x-goog-user-project": PROJECT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def preflight(owner_email):
    project = cloud("projects", "describe", PROJECT, structured=True)
    if str(project.get("projectNumber")) != NUMBER or project.get("lifecycleState") != "ACTIVE":
        raise RuntimeError("Unexpected project identity or state")
    billing = cloud("billing", "projects", "describe", PROJECT, structured=True)
    result = request_json(f"https://identitytoolkit.googleapis.com/v1/projects/{PROJECT}/accounts:lookup",
                          {"email": [owner_email]})
    users = result.get("users", [])
    if not users and TARGET == "dev":
        # Dev's first release comes before anyone can sign in there; the Assistant stays closed until then.
        print(f"Verified the {TARGET} project (read-only); the owner has not signed in there yet.")
        uid = None
    else:
        if len(users) != 1 or users[0].get("disabled") or users[0].get("email", "").lower() != owner_email.lower():
            raise RuntimeError("Expected exactly one existing enabled owner; no accounts were changed")
        print(f"Verified the {TARGET} project and existing enabled owner (read-only).")
        uid = users[0]["localId"]
    if not billing.get("billingEnabled"):
        raise RuntimeError("Billing must be enabled by the project owner")
    print("Billing is enabled.")
    return uid


def committed_candidate(expected):
    head = run(["git", "rev-parse", "HEAD"])
    if not expected or head != expected:
        raise RuntimeError("Supply --commit with the exact reviewed full commit SHA")
    if run(["git", "status", "--porcelain"]):
        raise RuntimeError("Commit the reviewed release changes before cloud mutation")
    if run(["git", "branch", "--show-current"]) != RELEASE_BRANCH:
        raise RuntimeError(f"The {TARGET} target releases only from {RELEASE_BRANCH}")
    return head


def save(state):
    # Contains release IDs and owner UID, never the API key; ignored by Git.
    if STATE.is_symlink():
        raise RuntimeError("Refusing a symlink for release state")
    with os.fdopen(os.open(STATE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as handle:
        json.dump(state, handle, indent=2)


def provision(state):
    cloud("services", "enable", "run.googleapis.com", "cloudbuild.googleapis.com",
          "artifactregistry.googleapis.com", "secretmanager.googleapis.com",
          "sheets.googleapis.com", "drive.googleapis.com", "firestore.googleapis.com", "cloudkms.googleapis.com",
          "iamcredentials.googleapis.com",
          "docs.googleapis.com")
    repositories = cloud("artifacts", "repositories", "list", f"--location={REGION}", structured=True)
    if not any(r["name"].endswith("/" + REPOSITORY) for r in repositories):
        cloud("artifacts", "repositories", "create", REPOSITORY, "--repository-format=docker", f"--location={REGION}")
    accounts = cloud("iam", "service-accounts", "list", structured=True)
    if not any(a["email"] == IDENTITY for a in accounts):
        cloud("iam", "service-accounts", "create", SERVICE, "--display-name=LifeBuckets chat runtime")
    secrets = cloud("secrets", "list", structured=True)
    if not any(s["name"].endswith("/" + SECRET) for s in secrets):
        cloud("secrets", "create", SECRET, "--replication-policy=user-managed", f"--locations={REGION}")
    if not state.get("secretVersion") and LOCAL_KEY:
        from dotenv import dotenv_values
        key = dotenv_values(ROOT / ".env.local").get("OPENAI_API_KEY")
        if not key:
            raise RuntimeError("The authorized local server key is absent")
        version = cloud("secrets", "versions", "add", SECRET, "--data-file=-", structured=True, secret_input=key)
        state["secretVersion"] = version["name"].rsplit("/", 1)[-1]
        save(state)
    elif not state.get("secretVersion"):
        # Pablo stores this target's key himself; only version names are read, never the value.
        versions = cloud("secrets", "versions", "list", SECRET, "--filter=state=ENABLED", structured=True)
        if not versions:
            raise RuntimeError(f"Add the OpenAI key to the secret {SECRET} in {PROJECT}, then run provision again")
        state["secretVersion"] = max((v["name"].rsplit("/", 1)[-1] for v in versions), key=int)
        save(state)
    cloud("secrets", "add-iam-policy-binding", SECRET,
          f"--member=serviceAccount:{IDENTITY}", "--role=roles/secretmanager.secretAccessor")
    links(state)
    drive(state)
    state["provisioned"] = True
    save(state)
    print("Declared cloud resources and secret binding prepared.")


def links(state):
    """The tracker links' own database: created once, reached only through a grant limited to it, browsers denied."""
    databases = cloud("firestore", "databases", "list", structured=True)
    if not any(d.get("name", "").endswith("/databases/" + LINKS_DATABASE) for d in databases):
        cloud("firestore", "databases", "create", f"--database={LINKS_DATABASE}", f"--location={REGION}",
              "--type=firestore-native")
    cloud("projects", "add-iam-policy-binding", PROJECT, f"--member=serviceAccount:{IDENTITY}",
          "--role=roles/datastore.user", f"--condition={LINKS_CONDITION}")
    run(["node", "node_modules/firebase-tools/lib/bin/firebase.js", "deploy", "--only", f"firestore:{LINKS_DATABASE}",
         "--project", PROJECT, "--non-interactive"])
    state["linksDatabase"] = LINKS_DATABASE
    save(state)


def drive(state):
    """SPRINT-012's Drive settings: the KMS key and the OAuth client secret's container, each granted to the runtime
    identity alone. Pablo creates the OAuth client in the console and stores the secret's value himself; this reads
    only version names. Without the client ID and a secret version, Drive stays off (503 drive_not_configured)."""
    rings = cloud("kms", "keyrings", "list", f"--location={REGION}", structured=True)
    if not any(r.get("name", "").endswith("/keyRings/" + KEY_RING) for r in rings):
        cloud("kms", "keyrings", "create", KEY_RING, f"--location={REGION}")
    keys = cloud("kms", "keys", "list", f"--keyring={KEY_RING}", f"--location={REGION}", structured=True)
    if not any(k.get("name", "").endswith("/cryptoKeys/" + KEY) for k in keys):
        cloud("kms", "keys", "create", KEY, f"--keyring={KEY_RING}", f"--location={REGION}", "--purpose=encryption",
              "--protection-level=software", "--rotation-period=90d", "--next-rotation-time=+P90D")
    cloud("kms", "keys", "add-iam-policy-binding", KEY, f"--keyring={KEY_RING}", f"--location={REGION}",
          f"--member=serviceAccount:{IDENTITY}", "--role=roles/cloudkms.cryptoKeyEncrypterDecrypter")
    secrets = cloud("secrets", "list", structured=True)
    if not any(s["name"].endswith("/" + OAUTH_SECRET) for s in secrets):
        cloud("secrets", "create", OAUTH_SECRET, "--replication-policy=user-managed", f"--locations={REGION}")
    cloud("secrets", "add-iam-policy-binding", OAUTH_SECRET,
          f"--member=serviceAccount:{IDENTITY}", "--role=roles/secretmanager.secretAccessor")
    versions = cloud("secrets", "versions", "list", OAUTH_SECRET, "--filter=state=ENABLED", structured=True)
    if versions:
        state["oauthSecretVersion"] = max((v["name"].rsplit("/", 1)[-1] for v in versions), key=int)
    else:
        print(f"Drive stays off until the OAuth client secret is stored in {OAUTH_SECRET} in {PROJECT}.")
    state["kmsKey"] = KMS_KEY
    save(state)


def drive_settings(state):
    """The four Drive settings for Cloud Run, all or none: the server refuses to start with only some of them. With
    `driveFlow: constrained` (SPRINT-013), also the flow and this project's own integration account, with the redirect
    at the static page; refused for a project where the flow isn't released, as the server refuses it."""
    flow = state.get("driveFlow")
    if flow not in (None, "constrained"):
        raise RuntimeError("driveFlow must be constrained or absent")
    if flow == "constrained" and PROJECT not in CONSTRAINED_RELEASED_PROJECTS:
        raise RuntimeError(f"The constrained Drive flow isn't released for {TARGET}")
    if not (state.get("oauthClientId") and state.get("oauthSecretVersion") and state.get("kmsKey")):
        print("Drive stays off: provision with --oauth-client-id once the client and its secret exist.")
        return {}, []
    env = {"LIFEBUCKETS_OAUTH_CLIENT_ID": state["oauthClientId"],
           "LIFEBUCKETS_OAUTH_REDIRECT_URI": f"{HOST}/api/drive/callback", "LIFEBUCKETS_KMS_KEY": state["kmsKey"]}
    if flow == "constrained":
        account = state.get("integrationAccount", "")
        if not ACCOUNT_PATTERN.fullmatch(account) or not account.endswith(f"@{PROJECT}.iam.gserviceaccount.com"):
            raise RuntimeError("The constrained flow needs this project's own integration account (ADR-11)")
        env.update({"LIFEBUCKETS_DRIVE_FLOW": "constrained", "LIFEBUCKETS_INTEGRATION_ACCOUNT": account,
                    "LIFEBUCKETS_OAUTH_REDIRECT_URI": f"{HOST}/drive-callback.html"})
    return env, [f"LIFEBUCKETS_OAUTH_CLIENT_SECRET={OAUTH_SECRET}:{state['oauthSecretVersion']}"]


def proof_settings(state):
    """The proof's settings for Cloud Run, all or none, on dev only. Production refuses them, as the server does.
    The test uids are joined with semicolons, since gcloud splits settings on commas."""
    proof = state.get("proof")
    if not proof:
        return {}, []
    if TARGET != "dev":
        raise RuntimeError("The SPRINT-013 proof runs only on dev")
    uids, account = proof.get("uids") or [], proof.get("integrationAccount", "")
    if not uids or not all(UID_PATTERN.fullmatch(u) for u in uids) or not ACCOUNT_PATTERN.fullmatch(account) \
            or not CLIENT_ID_PATTERN.fullmatch(proof.get("clientId", "")) or not str(proof.get("secretVersion", "")).isdigit():
        raise RuntimeError("The proof needs its test uids, integration account, client ID and secret version")
    env = {"LIFEBUCKETS_PROOF": "on", "LIFEBUCKETS_PROOF_UIDS": ";".join(uids),
           "LIFEBUCKETS_INTEGRATION_ACCOUNT": account, "LIFEBUCKETS_PROOF_CLIENT_ID": proof["clientId"],
           "LIFEBUCKETS_PROOF_REDIRECT_URI": f"{HOST}/proof-callback.html", "LIFEBUCKETS_KMS_KEY": KMS_KEY}
    return env, [f"LIFEBUCKETS_PROOF_CLIENT_SECRET={PROOF_SECRET}:{proof['secretVersion']}"]


def backend(state):
    if not state.get("provisioned") or not state.get("secretVersion"):
        raise RuntimeError("Run provision first")
    tag = f"{REGION}-docker.pkg.dev/{PROJECT}/{REPOSITORY}/server:{state['commit']}"
    config = {"steps": [{"name": "gcr.io/cloud-builders/docker", "args": ["build", "-f", "server/Dockerfile", "-t", tag, "."]}], "images": [tag]}
    with tempfile.TemporaryDirectory(prefix="lifebuckets-build-") as folder:
        path = Path(folder) / "cloudbuild.json"
        path.write_text(json.dumps(config))
        build = cloud("builds", "submit", ".", f"--config={path}", f"--region={REGION}", "--suppress-logs", structured=True)
    if build.get("status") != "SUCCESS":
        raise RuntimeError("Container build did not succeed")
    digest = build["results"]["images"][0]["digest"]
    image = tag.rsplit(":", 1)[0] + "@" + digest
    state["buildId"], state["image"] = build["id"], image
    services = cloud("run", "services", "list", f"--region={REGION}", structured=True)
    previous = next((s for s in services if s.get("metadata", {}).get("name") == SERVICE), None)
    if "previousTraffic" not in state:
        state["previousTraffic"] = previous.get("status", {}).get("traffic", []) if previous else []
    save(state)
    env = {"CHATKIT_ENV": "production", "CHATKIT_FIREBASE_PROJECT": PROJECT, "CHATKIT_PROVIDER": "openai",
           "CHATKIT_MODEL": "gpt-4.1-mini", "CHATKIT_OWNER_UID": state["ownerUid"] or PENDING_OWNER,
           "LIFEBUCKETS_TRACKER": "google", "LIFEBUCKETS_TRACKER_SHARE_WITH": IDENTITY}
    drive_env, drive_secrets = drive_settings(state)
    env.update(drive_env)
    proof_env, proof_secrets = proof_settings(state)
    if proof_env.get("LIFEBUCKETS_INTEGRATION_ACCOUNT", env.get("LIFEBUCKETS_INTEGRATION_ACCOUNT")) != \
            env.get("LIFEBUCKETS_INTEGRATION_ACCOUNT", proof_env.get("LIFEBUCKETS_INTEGRATION_ACCOUNT")):
        raise RuntimeError("The proof and the constrained flow must name the same integration account")
    env.update(proof_env)
    secrets = [f"OPENAI_API_KEY={SECRET}:{state['secretVersion']}", *drive_secrets, *proof_secrets]
    cloud("run", "deploy", SERVICE, f"--image={image}", f"--region={REGION}",
          f"--service-account={IDENTITY}", "--allow-unauthenticated", "--ingress=all",
          "--min=0", "--max=1", "--min-instances=0", "--max-instances=1", "--concurrency=8",
          "--cpu=1", "--memory=512Mi", "--timeout=60", "--port=8080",
          "--set-env-vars=" + ",".join(f"{k}={v}" for k, v in env.items()),
          "--set-secrets=" + ",".join(secrets))
    service = cloud("run", "services", "describe", SERVICE, f"--region={REGION}", structured=True)
    state["revision"] = service["status"]["latestReadyRevisionName"]
    state["url"] = service["status"]["url"]
    save(state)
    verify_endpoint(state["url"])
    print("Backend ready; anonymous chat and tracker requests rejected. Hosting has not been published.")


def verify_endpoint(base):
    import urllib.error
    with urllib.request.urlopen(base + "/api/chatkit/health", timeout=60) as response:
        if json.load(response) != {"provider": "openai", "history": "temporary"}:
            raise RuntimeError("Unexpected backend health")
    for request in (urllib.request.Request(base + "/api/chatkit", data=b"{}", headers={"Content-Type": "application/json"}),
                    urllib.request.Request(base + "/api/tracker"), urllib.request.Request(base + "/api/registration")):
        try:
            urllib.request.urlopen(request, timeout=60)
        except urllib.error.HTTPError as error:
            if error.code == 401:
                continue
            raise RuntimeError("Unexpected anonymous response") from None
        raise RuntimeError("An anonymous request was not rejected")


def hosting(state):
    if not state.get("url") or not state.get("revision"):
        raise RuntimeError("Deploy and verify backend first")
    verify_endpoint(state["url"])
    if not run(["node", "--version"]).startswith("v24."):
        raise RuntimeError("Use supported Node 24 for the hosted build")
    # Build rejects missing production domain registration. No placeholder is written.
    run(["npm", "run", BUILD])
    releases_url = f"https://firebasehosting.googleapis.com/v1beta1/sites/{PROJECT}/releases?pageSize=1"
    before = request_json(releases_url).get("releases", [])
    state["previousHostingRelease"] = before[0] if before else None
    save(state)
    run(["node", "node_modules/firebase-tools/lib/bin/firebase.js", "deploy", "--only", "hosting", "--project", PROJECT, "--non-interactive"])
    state["hostingRelease"] = request_json(releases_url).get("releases", [])
    save(state)
    verify_endpoint(HOST)
    print("Hosting published; authenticated desktop/phone acceptance is still required.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["preflight", "provision", "backend", "hosting"])
    parser.add_argument("--target", choices=sorted(TARGETS), required=True,
                        help="dev releases the dev branch to lifebuckets-dev; prod releases main to lifebuckets-bd43d")
    parser.add_argument("--owner-email", required=True, help="Existing approved personal account")
    parser.add_argument("--commit", help="Full reviewed release commit SHA")
    parser.add_argument("--execute", action="store_true", help="Permit this explicit cloud mutation step")
    parser.add_argument("--oauth-client-id", help="This target's OAuth web client ID, saved for backend (not a secret)")
    parser.add_argument("--proof", help="dev only: 'uid1;uid2|integration-account|proof-client-id|secret-version' for "
                        "SPRINT-013's experiment endpoint, or 'off' to remove it (no secret value is passed)")
    args = parser.parse_args()
    os.chdir(ROOT)
    use_target(args.target)
    if args.step == "preflight":
        preflight(args.owner_email)
        return
    if not args.execute:
        parser.error("Cloud mutation requires --execute and the reviewed --commit")
    commit = committed_candidate(args.commit)
    owner = preflight(args.owner_email)
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    # A dev state saved before the owner's first sign-in may gain the owner; it never changes owner otherwise.
    if state and (state.get("project") != PROJECT or state.get("commit") != commit
                  or state.get("ownerUid") not in (None, owner)):
        raise RuntimeError("Existing release state belongs to a different candidate or owner; review it before proceeding")
    state.update(project=PROJECT, commit=commit, ownerUid=owner)
    if args.oauth_client_id:
        if not CLIENT_ID_PATTERN.fullmatch(args.oauth_client_id):
            raise RuntimeError("That is not an OAuth web client ID")
        state["oauthClientId"] = args.oauth_client_id
    if args.proof == "off":
        state.pop("proof", None)
    elif args.proof:
        parts = args.proof.split("|")
        if len(parts) != 4:
            raise RuntimeError("--proof takes four parts: uids, integration account, client ID, secret version")
        state["proof"] = {"uids": [u for u in parts[0].split(";") if u], "integrationAccount": parts[1],
                          "clientId": parts[2], "secretVersion": parts[3]}
        proof_settings(state)   # refuses a wrong target or a malformed value before anything is saved
    save(state)
    {"provision": provision, "backend": backend, "hosting": hosting}[args.step](state)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Never expose HTTP response bodies or credential values.
        reason = str(error) if type(error) is RuntimeError else type(error).__name__
        print(f"Deployment stopped: {reason}. Review the failed step before retrying.", file=sys.stderr)
        sys.exit(1)
