"""Google Workspace Integration (05's ADR-05): the one component that calls Google for a member.

It holds the OAuth manager, the credential manager, the Drive, Sheets and Docs adapters and the audit manager. Routes
and agents call the adapters and never receive a refresh token; only the credential manager decrypts one. Every call
names a file ID, passes the closed list of operations, and stays inside the member's root folder (05's pages 24, 29
and 30). The package is named so it never shadows the `google` libraries.
"""
import asyncio
import contextvars

# The two Google scopes LifeBuckets asks for at Connect Google Drive, with the sign-in scopes that name the account
# (05's page 24): the full drive scope, held to the root folder by our own code (ADR-04).
DRIVE_SCOPE = "https://www.googleapis.com/auth/drive"
SIGN_IN_SCOPES = ("openid", "email")
CONNECT_SCOPES = (DRIVE_SCOPE, *SIGN_IN_SCOPES)
# SPRINT-013's constrained grant (05's page 43): only drive.file and openid, with no email scope, and a full drive grant
# is refused. The proof client of phase 1 asks for exactly these.
DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file"
PROOF_SCOPES = ("openid", DRIVE_FILE_SCOPE)

FOLDER_MIME = "application/vnd.google-apps.folder"
SHEET_MIME = "application/vnd.google-apps.spreadsheet"
DOC_MIME = "application/vnd.google-apps.document"
SHORTCUT_MIME = "application/vnd.google-apps.shortcut"

# The HTTP status of the latest Google call in this request, for the log line. Kept per request, never shared.
GOOGLE_STATUS = contextvars.ContextVar("lifebuckets_google_status", default=None)

# Drive answers 403 with one of these reasons when it is throttling, not refusing; Sheets uses 429.
RATE_LIMIT_REASONS = {"userRateLimitExceeded", "rateLimitExceeded", "dailyLimitExceeded", "quotaExceeded",
                      "RATE_LIMIT_EXCEEDED", "RESOURCE_EXHAUSTED"}


class GoogleError(Exception):
    """A Google answer that was not a success: its HTTP status (None if there was none) and, at most, the error's
    machine-readable reason. timed_out means the call may still be running and may still change the file."""
    def __init__(self, status=None, reason=None, timed_out=False):
        super().__init__(f"google status {status}")
        self.status, self.reason, self.timed_out = status, reason, timed_out

    @property
    def rate_limited(self):
        return self.status == 429 or (self.status == 403 and self.reason in RATE_LIMIT_REASONS)


class GwiError(Exception):
    """A refusal of LifeBuckets' own, with the code a route answers: outside_root, operation_not_allowed,
    account_mismatch, scope_missing, consent_needed, state_invalid, grant_ended (with a reason) or revoke_failed."""
    def __init__(self, code, reason=None):
        super().__init__(code)
        self.code, self.reason = code, reason


def error_reason(response):
    """Only the reason code of a Google error answer. Nothing else from the body is kept, logged or returned."""
    try:
        error = response.json().get("error")
    except Exception:
        return None
    if isinstance(error, str):
        return error[:64]
    if not isinstance(error, dict):
        return None
    for item in [*(error.get("errors") or []), *(error.get("details") or [])]:
        if isinstance(item, dict) and isinstance(item.get("reason"), str):
            return item["reason"][:64]
    return error["status"][:64] if isinstance(error.get("status"), str) else None


class HttpClient:
    """One Google HTTPS call in a thread, with a 10-second limit and no retries. A member's call carries that member's
    access token; the runtime identity's calls (KMS) use its own authorized session. Failures keep only the status and
    the reason, so no token, URL or Google answer reaches a log."""

    def __init__(self, timeout=10):
        self.timeout, self._plain, self._runtime = timeout, None, None

    def _session(self, runtime):
        import requests
        if runtime:
            if self._runtime is None:
                import google.auth
                from google.auth.transport.requests import AuthorizedSession
                credentials, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])
                self._runtime = AuthorizedSession(credentials)
            return self._runtime
        if self._plain is None:
            self._plain = requests.Session()
        return self._plain

    def _send(self, method, url, token, runtime, kwargs):
        raw = kwargs.pop("raw", False)   # an export's bytes, held in memory only, never parsed or logged
        headers = dict(kwargs.pop("headers", None) or {})
        if token:
            headers["Authorization"] = "Bearer " + token
        response = self._session(runtime).request(method, url, headers=headers, timeout=self.timeout, **kwargs)
        if response.status_code >= 300:
            raise GoogleError(response.status_code, error_reason(response))
        if raw:
            return response.status_code, response.content
        try:
            return response.status_code, (response.json() if response.content else {})
        except ValueError:
            raise GoogleError(response.status_code) from None

    async def request(self, method, url, *, token=None, runtime=False, **kwargs):
        try:
            status, body = await asyncio.wait_for(
                asyncio.to_thread(self._send, method, url, token, runtime, kwargs), self.timeout + 1)
        except GoogleError as error:
            GOOGLE_STATUS.set(error.status)
            raise
        except TimeoutError:
            GOOGLE_STATUS.set(None)
            raise GoogleError(None, timed_out=True) from None
        except Exception:
            GOOGLE_STATUS.set(None)
            raise GoogleError(None) from None
        GOOGLE_STATUS.set(status)
        return body
