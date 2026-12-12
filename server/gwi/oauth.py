"""The OAuth manager (05's page 29, refinement 4): Google's web-server authorization-code flow, built on the server.

Start builds the authorization URL with access_type=offline and include_granted_scopes=true, and adds prompt=consent
only when no refresh token is stored. Its state is a random value kept in the links database, hashed, single use and
valid for 10 minutes, so it survives a restart. The callback at /api/drive/callback takes the code, exchanges it with
the client secret, checks that the consenting account is the signed-in one and that drive was granted, and only then
stores the grant through the credential manager. A refusal stores nothing.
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


class OAuthManager:
    def __init__(self, docs, tokens, credentials, client_id, redirect_uri, clock=time.time, token=secrets.token_urlsafe,
                 authorize_url=AUTHORIZE_URL):
        if not client_id or not redirect_uri or not redirect_uri.startswith(("https://", "http://127.0.0.1")):
            raise ValueError("Declare the OAuth client and its redirect URI")
        self.docs, self.tokens, self.credentials = docs, tokens, credentials
        self.client_id, self.redirect_uri, self.clock, self.token = client_id, redirect_uri, clock, token
        self.authorize_url = authorize_url   # Google's, except the simulated consent of local runs

    async def start(self, uid, reg_id, email, scopes=CONNECT_SCOPES, purpose="connect"):
        """The URL the page opens, in a pop-up or a full-page redirect. Asks for consent again only when no refresh
        token is stored, since Google returns one only at the first authorization (refinement 2)."""
        state = self.token(32)
        await self.docs.put(STATES, state_key(state), {"uid": uid, "regId": reg_id, "email": email,
            "scopes": list(scopes), "purpose": purpose, "expires": self.clock() + STATE_SECONDS})
        params = {"client_id": self.client_id, "redirect_uri": self.redirect_uri, "response_type": "code",
                  "scope": " ".join(scopes), "access_type": "offline", "include_granted_scopes": "true",
                  "state": state, "login_hint": email}
        if not await self.credentials.has(uid):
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
        claims = await self.tokens.verify_id_token(answer.get("id_token") or "")
        email = claims.get("email")
        if claims.get("email_verified") is not True or not isinstance(email, str) or \
                email.casefold() != record["email"].casefold():
            raise GwiError("account_mismatch")
        if allow is not None and not await allow(email):
            raise GwiError("not_invited")
        granted = set((answer.get("scope") or "").split())
        if DRIVE_SCOPE not in granted:
            raise GwiError("scope_missing")
        refresh = answer.get("refresh_token")
        if refresh:
            await self.credentials.save(record["uid"], record["regId"], refresh, granted)
        elif await self.credentials.has(record["uid"]):
            await self.credentials.update_scopes(record["uid"], granted)
        else:
            # No token stored and none returned: the page runs Connect again, which then asks prompt=consent.
            raise GwiError("consent_needed")
        return record
