"""The credential manager (05's pages 24 and 29): the only code that decrypts a member's refresh token.

One grant record per uid, `credentials/{opaque id}` in the links database, holds the refresh token as Cloud KMS
ciphertext bound to the project, the uid and the kind `google`, with the granted scopes. Access tokens are refreshed
from it and kept in memory per uid until shortly before they expire. Routes and adapters ask for an access token and
never see the refresh token; nothing here logs or returns one.

The collection, the kind bound into the ciphertext and the default scope are parameters, so SPRINT-013's proof keeps
its drive.file grant in `proof_credentials`, apart from the full-drive grant, under the same KMS key. `evidence` keeps,
per uid, whether the last access token was minted from the stored grant, whether an earlier one had expired, and the
scopes Google returned: facts for the proof's experiment E, never a token.
"""
import base64
import hashlib
import time

from server.gwi import DRIVE_SCOPE, GoogleError, GwiError

CREDENTIALS = "credentials"
KIND = "google"
TOKEN_URL = "https://oauth2.googleapis.com/token"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"


def record_id(uid, kind=KIND):
    """An opaque document ID, so the collection's IDs name no uid."""
    return hashlib.sha256(f"{kind}:{uid}".encode()).hexdigest()


class KmsCipher:
    """Cloud KMS encrypt and decrypt through its REST API, as the runtime identity, with the project, the uid and the
    kind as additional authenticated data, so a ciphertext copied to another uid or kind cannot be decrypted."""

    def __init__(self, http, key_name):
        if not key_name or not key_name.startswith("projects/"):
            raise ValueError("Declare the KMS key's full resource name")
        self.http, self.key_name = http, key_name

    async def encrypt(self, plaintext: bytes, aad: bytes) -> str:
        body = await self.http.request("POST", f"https://cloudkms.googleapis.com/v1/{self.key_name}:encrypt",
            runtime=True, json={"plaintext": base64.b64encode(plaintext).decode(),
                                "additionalAuthenticatedData": base64.b64encode(aad).decode()})
        return body["ciphertext"]

    async def decrypt(self, ciphertext: str, aad: bytes) -> bytes:
        body = await self.http.request("POST", f"https://cloudkms.googleapis.com/v1/{self.key_name}:decrypt",
            runtime=True, json={"ciphertext": ciphertext, "additionalAuthenticatedData": base64.b64encode(aad).decode()})
        return base64.b64decode(body["plaintext"])


class GoogleTokens:
    """Google's token and revoke endpoints with the OAuth client of this environment."""

    def __init__(self, http, client_id, client_secret):
        if not client_id or not client_secret:
            raise ValueError("Declare the OAuth client and its secret")
        self.http, self.client_id, self.client_secret = http, client_id, client_secret

    async def exchange(self, code, redirect_uri):
        return await self.http.request("POST", TOKEN_URL, data={"code": code, "client_id": self.client_id,
            "client_secret": self.client_secret, "redirect_uri": redirect_uri, "grant_type": "authorization_code"})

    async def refresh(self, refresh_token):
        return await self.http.request("POST", TOKEN_URL, data={"refresh_token": refresh_token,
            "client_id": self.client_id, "client_secret": self.client_secret, "grant_type": "refresh_token"})

    async def revoke(self, token):
        await self.http.request("POST", REVOKE_URL, data={"token": token})

    async def verify_id_token(self, id_token):
        """The ID token's verified claims, checked against Google's keys and this client as the audience."""
        import asyncio
        from google.auth.transport import requests as transport
        from google.oauth2 import id_token as verifier
        try:
            return await asyncio.to_thread(verifier.verify_oauth2_token, id_token, transport.Request(), self.client_id)
        except Exception:
            raise GwiError("account_mismatch") from None


class CredentialManager:
    def __init__(self, docs, cipher, tokens, project, clock=time.time, collection=CREDENTIALS, kind=KIND,
                 default_scope=DRIVE_SCOPE):
        if not project:
            raise ValueError("Declare the project the grants are bound to")
        self.docs, self.cipher, self.tokens, self.project, self.clock = docs, cipher, tokens, project, clock
        self.collection, self.kind, self.default_scope = collection, kind, default_scope
        self._cache: dict[str, tuple[str, float, frozenset]] = {}
        self.evidence: dict[str, dict] = {}

    def _aad(self, uid):
        return f"{self.project}|{uid}|{self.kind}".encode()

    def _id(self, uid):
        return record_id(uid, self.kind)

    async def save(self, uid, reg_id, refresh_token, scopes):
        ciphertext = await self.cipher.encrypt(refresh_token.encode(), self._aad(uid))
        await self.docs.put(self.collection, self._id(uid), {"uid": uid, "regId": reg_id, "kind": self.kind,
            "ciphertext": ciphertext, "scopes": sorted(scopes), "savedAt": self.clock()})
        self._cache.pop(uid, None)

    async def update_scopes(self, uid, scopes):
        """A later consent without a new refresh token keeps the stored one; the scopes follow Google's answer."""
        record = await self.docs.get(self.collection, self._id(uid))
        if record is not None:
            await self.docs.put(self.collection, self._id(uid), {**record, "scopes": sorted(scopes)})
            self._cache.pop(uid, None)

    async def has(self, uid):
        return await self.docs.get(self.collection, self._id(uid)) is not None

    async def scopes(self, uid):
        record = await self.docs.get(self.collection, self._id(uid))
        return set(record["scopes"]) if record else set()

    async def _refresh_token(self, uid, record):
        return (await self.cipher.decrypt(record["ciphertext"], self._aad(uid))).decode()

    async def access_token(self, uid, scope=None):
        """A live access token carrying `scope` (the manager's default if none). With no record, or once Google answers
        invalid_grant, the member's routes answer grant_ended; the caller adds the reason from the membership."""
        scope = scope or self.default_scope
        cached = self._cache.get(uid)
        if cached and cached[1] > self.clock() and scope in cached[2]:
            self.evidence[uid] = {**self.evidence.get(uid, {}), "minted": False}
            return cached[0]
        had_expired = cached is not None and cached[1] <= self.clock()
        record = await self.docs.get(self.collection, self._id(uid))
        if record is None or scope not in record["scopes"]:
            raise GwiError("grant_ended")
        refresh = await self._refresh_token(uid, record)   # a KMS failure is not Google ending the grant
        try:
            answer = await self.tokens.refresh(refresh)
        except GoogleError as error:
            if error.reason in ("invalid_grant", "unauthorized_client") or error.status in (400, 401):
                self._cache.pop(uid, None)
                if error.reason == "invalid_grant":   # Google ended this grant: a dead token is never kept (page 43)
                    await self._drop(uid, record)
                raise GwiError("grant_ended", "ended") from None
            raise
        granted = frozenset((answer.get("scope") or " ".join(record["scopes"])).split())
        self._cache[uid] = (answer["access_token"], self.clock() + max(0, int(answer.get("expires_in", 0)) - 60), granted)
        self.evidence[uid] = {"minted": True, "previousExpired": had_expired, "scopes": sorted(granted),
                              "mintedAt": self.clock()}
        return answer["access_token"]

    async def _drop(self, uid, record):
        """Deletes the record Google called invalid_grant, in a transaction and only if it is still that record, so a
        grant saved by a Connect in the meantime stays. Its absence makes the next Connect ask for consent (finding 9)."""
        key = self._id(uid)

        def work(tx):
            now = tx.get(self.collection, key)
            if now is not None and now.get("ciphertext") == record.get("ciphertext"):
                tx.delete(self.collection, key)
        try:
            await self.docs.transact(work)
        except Exception:
            pass   # the store is down: the member still gets grant_ended, and the next refresh tries the delete again

    async def revoke(self, uid):
        """Revokes the grant at Google, which ends every scope it holds. No record counts as revoked, and so does a
        token Google already calls invalid. Any other refusal answers revoke_failed and nothing changes."""
        record = await self.docs.get(self.collection, self._id(uid))
        if record is None:
            return "none"
        refresh = await self._refresh_token(uid, record)
        try:
            await self.tokens.revoke(refresh)
        except GoogleError as error:
            if error.status == 400 and error.reason in ("invalid_token", "invalid_grant", None):
                return "already"
            raise GwiError("revoke_failed") from None
        self._cache.pop(uid, None)
        return "revoked"

    async def forget(self, uid):
        """Deletes the grant record and the cached access token, after a revoke."""
        await self.docs.delete(self.collection, self._id(uid))
        self._cache.pop(uid, None)

    def forget_cached(self, uid):
        self._cache.pop(uid, None)
