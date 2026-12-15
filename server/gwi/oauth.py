"""The OAuth manager (05's page 29, refinement 4): Google's web-server authorization-code flow, built on the server.

Start builds the authorization URL with access_type=offline and include_granted_scopes=true, and adds prompt=consent
only when no refresh token is stored. Its state is a random value kept in the links database, hashed, single use and
valid for 10 minutes, so it survives a restart. The callback at /api/drive/callback takes the code, exchanges it with
the client secret, checks that the consenting account is the signed-in one and that drive was granted, and only then
stores the grant through the credential manager. A refusal stores nothing.

SPRINT-013's constrained grant uses the same manager with other parameters (05's page 43): it requires drive.file,
refuses any answer that still holds full drive, asks without `include_granted_scopes`, and decides the account by
Google's subject ID, never by email. The subject comes from the `google.com` identity claim of the verified Firebase ID
token that starts the consent: start refuses at once, before writing a state or sending anyone to Google, unless there
is exactly one, and the state keeps it. The callback's ID token (signature, `aud`, `iss` and `exp` checked by Google's
verifier) must carry that `sub`. While the claim is unverified on dev, the subject Firebase records (`recorded`) is
looked up only to report, as booleans, whether the two agree; it never decides.

By subject (05's page 43, after 06's findings 8 and 9 and G3's evidence that one revoke ends every grant the account
holds for the project): the start, which runs only when the member taps Connect, always asks `prompt=consent` with
`access_type=offline`, so Google returns a refresh token that replaces the stored one; the old one is never revoked, since
that would end the new one. An answer without one stores and revokes nothing and answers consent_needed, keeping the
stored record. The callback checks the account before the scopes. It revokes a refused grant only when its `sub`
matched, it holds drive.file that LifeBuckets won't keep, and the member holds no stored grant: never on
account_mismatch (that account may be another member's; its tokens are dropped unstored and unlogged), scope_missing,
scope_refused (page 48's confirm-first rule) or consent_needed.

SPRINT-012's legacy Connect keeps its start and its refusals: every refusal after the exchange revokes the grant Google
just made, unless the consenting account is the member's own and a grant of theirs is already stored. A state holds a
Google subject (or, in the SPRINT-012 format, an email), so it is deleted when taken, when the member starts again (at
most one per member), at the member's next request once expired (`sweep_states`), and at Close account.
"""
import hashlib
import secrets
import time
from urllib.parse import urlencode

from server.gwi import CONNECT_SCOPES, DRIVE_SCOPE, GwiError

AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
STATES = "oauth_states"
STATE_SECONDS = 600


def state_key(state):
    return hashlib.sha256(state.encode()).hexdigest()


async def sweep_states(docs, uid, now):
    """Deletes the member's expired states, both formats. Called at the member's next request (05's page 43)."""
    for doc_id, record in await docs.where(STATES, "uid", uid):
        if not isinstance((record or {}).get("expires"), (int, float)) or record["expires"] < now:
            await docs.delete(STATES, doc_id)


class OAuthManager:
    def __init__(self, docs, tokens, credentials, client_id, redirect_uri, clock=time.time, token=secrets.token_urlsafe,
                 authorize_url=AUTHORIZE_URL, required_scope=DRIVE_SCOPE, refused_scopes=(), include_granted_scopes=True,
                 by_subject=False, recorded=None, observe=None):
        if not client_id or not redirect_uri or not redirect_uri.startswith(("https://", "http://127.0.0.1")):
            raise ValueError("Declare the OAuth client and its redirect URI")
        self.docs, self.tokens, self.credentials = docs, tokens, credentials
        self.client_id, self.redirect_uri, self.clock, self.token = client_id, redirect_uri, clock, token
        self.authorize_url = authorize_url   # Google's, except the simulated consent of local runs
        self.required_scope, self.refused_scopes = required_scope, frozenset(refused_scopes)
        self.include_granted_scopes = include_granted_scopes
        self.by_subject = by_subject   # decide the account by the start's Google identity claim, never by email
        self.recorded = recorded   # async uid -> the subject Firebase records, only to report agreement (booleans)
        self.observe = observe     # (uid, purpose, {"claimSub": bool, "claimRecorded": bool | None}), never values

    async def start(self, uid, reg_id, email, scopes=CONNECT_SCOPES, purpose="connect", google=None):
        """The URL the page opens, in a pop-up or a full-page redirect. Asks for consent again only when no refresh
        token is stored, since Google returns one only at the first authorization (refinement 2). By subject, `google`
        is the start token's single `google.com` identity; without one it refuses before anything is written. The new
        state replaces the member's others in one transaction."""
        if self.by_subject and not (isinstance(google, str) and google):
            raise GwiError("account_mismatch")
        state = self.token(32)
        record = {"uid": uid, "regId": reg_id, "scopes": list(scopes), "purpose": purpose,
                  "expires": self.clock() + STATE_SECONDS, **({"google": google} if self.by_subject else {"email": email})}
        key = state_key(state)

        def work(tx):
            for doc_id, _ in tx.where(STATES, "uid", uid):   # reads first: a transaction writes only after reading
                tx.delete(STATES, doc_id)
            tx.put(STATES, key, record)
        await self.docs.transact(work)
        params = {"client_id": self.client_id, "redirect_uri": self.redirect_uri, "response_type": "code",
                  "scope": " ".join(scopes), "access_type": "offline", "state": state}
        if self.include_granted_scopes:
            params["include_granted_scopes"] = "true"
        if email:
            params["login_hint"] = email
        if self.by_subject or not await self.credentials.has(uid):   # by subject: always, so a token comes back
            params["prompt"] = "consent"
        return f"{self.authorize_url}?{urlencode(params)}"

    async def take_state(self, state):
        """The state's record, used up in one transaction: unknown, used or expired answers state_invalid."""
        if not isinstance(state, str) or not 16 <= len(state) <= 128:
            raise GwiError("state_invalid")
        key, now = state_key(state), self.clock()

        def work(tx):
            record = tx.get(STATES, key)
            if record is None:
                return None
            tx.delete(STATES, key)
            return record
        record = await self.docs.transact(work)
        if record is None or record["expires"] < now:
            raise GwiError("state_invalid")
        return record

    async def callback(self, code, state, allow=None):
        """Exchanges the code and stores the grant. Returns the state's record (uid, regId, purpose). `allow`, when
        given, is asked about the consenting account before anything is stored: a refusal answers not_invited."""
        record = await self.take_state(state)
        if not isinstance(code, str) or not 1 <= len(code) <= 2048:
            raise GwiError("state_invalid")
        answer = await self.tokens.exchange(code, self.redirect_uri)
        if self.by_subject:
            return await self._by_subject(record, answer, allow)
        own_grant = False   # true once the account is the member's and a grant of theirs is stored
        try:
            granted = set((answer.get("scope") or "").split())
            if granted & self.refused_scopes:
                raise GwiError("scope_refused")   # nothing broader than asked may stay granted
            claims = await self.tokens.verify_id_token(answer.get("id_token") or "")
            email = await self._same_account(record, claims)
            own_grant = await self.credentials.has(record["uid"])
            if allow is not None and not await allow(email):
                raise GwiError("not_invited")
            if self.required_scope not in granted:
                raise GwiError("scope_missing")
            refresh = answer.get("refresh_token")
            if refresh:
                await self.credentials.save(record["uid"], record["regId"], refresh, granted)
            elif own_grant:
                await self.credentials.update_scopes(record["uid"], granted)
            else:
                # No token stored and none returned: the page runs Connect again, which then asks prompt=consent.
                raise GwiError("consent_needed")
        except Exception:
            if not own_grant:
                await self._revoke_answer(answer)   # a refused grant never stays at Google (06's page 24, finding 8)
            raise
        return record

    async def _by_subject(self, record, answer, allow):
        """The constrained callback (05's page 43): the account first, then the scopes; a revoke only for a drive.file
        grant of the member's own account that LifeBuckets won't keep while none of theirs is stored."""
        claims = await self.tokens.verify_id_token(answer.get("id_token") or "")
        await self._same_account(record, claims)   # account_mismatch: nothing stored, revoked or logged
        granted = set((answer.get("scope") or "").split())
        if granted & self.refused_scopes:
            raise GwiError("scope_refused")   # never revoked: page 48 asks the member first
        if self.required_scope not in granted:
            raise GwiError("scope_missing")   # sign-in scopes only: nothing to revoke
        refresh = answer.get("refresh_token")
        if not refresh:
            raise GwiError("consent_needed")   # stores and revokes nothing; a stored grant stays
        stored = await self.credentials.has(record["uid"])
        try:
            if allow is not None and not await allow(None):
                raise GwiError("not_invited")
            await self.credentials.save(record["uid"], record["regId"], refresh, granted)   # replaces, never revokes
        except Exception:
            if not stored:
                await self._revoke_answer(answer)
            raise
        return record

    async def _same_account(self, record, claims):
        """The consenting account must be the signed-in member: by Google subject, or by verified email in the
        SPRINT-012 flow. Returns the email the allowlist asks about (None by subject)."""
        if not self.by_subject:
            email = claims.get("email")
            if claims.get("email_verified") is not True or not isinstance(email, str) or \
                    email.casefold() != (record.get("email") or "").casefold():
                raise GwiError("account_mismatch")
            return email
        claim, sub = record.get("google"), claims.get("sub")
        matches = isinstance(claim, str) and bool(claim) and isinstance(sub, str) and sub == claim
        if self.observe is not None:
            try:
                recorded = await self.recorded(record["uid"]) if self.recorded is not None else None
            except Exception:
                recorded = None
            self.observe(record["uid"], record.get("purpose"), {
                "claimSub": matches,
                "claimRecorded": None if not isinstance(recorded, str) or not recorded else claim == recorded})
        if not matches:
            raise GwiError("account_mismatch")
        return None

    async def _revoke_answer(self, answer):
        """Revokes a grant LifeBuckets refuses to keep. Google's answer is not awaited for success: nothing is stored either
        way, and the revoke ends every scope the grant holds."""
        token = answer.get("refresh_token") or answer.get("access_token")
        if token:
            try:
                await self.tokens.revoke(token)
            except Exception:
                pass
