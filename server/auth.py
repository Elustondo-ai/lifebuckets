"""Firebase verification, isolated to the explicitly declared environment."""
import asyncio
import os
import uuid

import firebase_admin
from firebase_admin import auth


class AuthenticationError(Exception):
    pass


class FirebaseVerifier:
    def __init__(self, project: str):
        emulator = os.environ.get("FIREBASE_AUTH_EMULATOR_HOST")
        if not project:
            raise ValueError("Declare CHATKIT_FIREBASE_PROJECT")
        if project.startswith("demo-"):
            if project != "demo-lifebuckets" or emulator != "127.0.0.1:9099":
                raise ValueError("Use the exact local LifeBuckets Auth emulator")
        elif emulator:
            raise ValueError("Emulator tokens must never be accepted for a live project")
        self.app = firebase_admin.initialize_app(options={"projectId": project}, name="chat-" + uuid.uuid4().hex)

    async def verify(self, token: str) -> str:
        return (await self.claims(token))["uid"]

    async def claims(self, token: str) -> dict:
        """The uid plus the email claims the tracker's ownership check needs, and `auth_time`, when the user last signed
        in, which Close account's start compares with the last 5 minutes (05's page 25). Never returns the token."""
        try:
            claims = await asyncio.to_thread(auth.verify_id_token, token, app=self.app)
            auth_time = claims.get("auth_time")
            return {"uid": claims["uid"], "email": claims.get("email"),
                    "email_verified": claims.get("email_verified") is True,
                    "provider": (claims.get("firebase") or {}).get("sign_in_provider"),
                    "auth_time": auth_time if isinstance(auth_time, (int, float)) and not isinstance(auth_time, bool) else None}
        except Exception:
            raise AuthenticationError("Sign in again.") from None

    async def google_subject(self, uid: str):
        """The Google subject ID Firebase records for this user: the `uid` of the `google.com` entry in the user's
        `providerData`, read through the Admin SDK (05's page 43). It is the same namespace as an OAuth ID token's `sub`,
        so the two can be compared; a Firebase uid never is. None when the user has no Google sign-in or the lookup
        fails, so the caller refuses."""
        try:
            user = await asyncio.to_thread(auth.get_user, uid, app=self.app)
        except Exception:
            return None
        found = [p.uid for p in (user.provider_data or []) if getattr(p, "provider_id", None) == "google.com"]
        return found[0] if len(found) == 1 and isinstance(found[0], str) and found[0] else None
