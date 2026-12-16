"""Membership, Register, the Drive allowlist and Close account (05's page 25; UI model pages 14, 19 and 25).

A LifeBuckets account is a membership, `members/{uid}` in the lifebuckets-links database, separate from the Google
sign-in: a sign-in alone writes nothing. Register makes one, idempotent by the page's request key, with a random regId
that keys everything the membership owns. Every route then checks the regId the page sends: none answers
not_registered, another one membership_changed. Anyone may register and work locally; only Connect Google Drive asks
the allowlist, `allowlist/{email}`, which 11 maintains and no route writes. Close account takes a recent sign-in and a
one-use challenge, revokes the Google grant first, then deletes the membership and every record it keys in one
transaction. The module also holds the links database's document store, in Firestore or in memory.
"""
import asyncio
import contextvars
import hashlib
import secrets
import time

from server.gwi import GwiError

LINKS_DATABASE = "lifebuckets-links"
MEMBERS, FORMER, ALLOWLIST, CHALLENGES = "members", "former_links", "allowlist", "close_challenges"
CLOSE_RECORDS, AUDIT, CREDENTIALS = "close_records", "audit", "credentials"
STATES = ("local", "linked", "linked_no_folder")
REG_HEADER = "x-lifebuckets-registration"
RECENT_SIGN_IN = 300
CHALLENGE_SECONDS = 300
CLOSE_TEXT = "CLOSE"
# The member the current request is for, set by the routes' guard, so the tracker code can reach a linked member's
# tracker under the member's own grant. Kept per request, never shared.
CURRENT_MEMBER = contextvars.ContextVar("lifebuckets_member", default=None)

ERRORS = {
    "not_registered": (403, "Register or log in to use LifeBuckets."),
    "membership_changed": (409, "This account changed on another device. Sign in again."),
    "already_registered": (409, "You already have an account."),
    "not_invited": (403, "Google Drive isn't open to this account yet. You can keep working in this browser."),
    "local_mode": (403, "The assistant works once your tracker is in Google Drive."),
    "recent_sign_in_needed": (403, "For your safety, sign in to Google again to close your account."),
    "challenge_invalid": (400, "This confirmation isn't valid. Start again."),
    "challenge_expired": (410, "This confirmation has expired. Start again."),
    "confirmation_invalid": (400, "Type CLOSE to close your account."),
    "revoke_failed": (502, "LifeBuckets couldn't remove its Google access, so your account is still open. Try again."),
    "invalid_request": (400, "Something went wrong. Reload and try again."),
    "store_unavailable": (503, "LifeBuckets is unavailable right now. Try again later."),
}


class MemberError(Exception):
    def __init__(self, code, **extra):
        super().__init__(code)
        self.code, self.extra = code, extra

    def body(self):
        status, message = ERRORS[self.code]
        return status, {"error": message, "code": self.code, **self.extra}


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


# ---- The links database's documents -------------------------------------------------------------------------------

class _FirestoreTx:
    def __init__(self, client, transaction):
        self.client, self.transaction = client, transaction

    def _ref(self, col, key):
        return self.client.collection(col).document(key)

    def get(self, col, key):
        snapshot = self._ref(col, key).get(transaction=self.transaction)
        return snapshot.to_dict() if snapshot.exists else None

    def put(self, col, key, value):
        self.transaction.set(self._ref(col, key), value)

    def create(self, col, key, value):
        self.transaction.create(self._ref(col, key), value)

    def delete(self, col, key):
        self.transaction.delete(self._ref(col, key))

    def where(self, col, field, value):
        from google.cloud.firestore_v1.base_query import FieldFilter
        query = self.client.collection(col).where(filter=FieldFilter(field, "==", value)).limit(400)
        return [(s.id, s.to_dict()) for s in query.get(transaction=self.transaction)]


class FirestoreDocs:
    """The lifebuckets-links database through google-cloud-firestore, which uses the emulator when its host is set.
    A transaction reads first, then writes, and Firestore retries it on contention, so a restart or a second instance
    during a deploy never accepts a used challenge or makes a second membership."""
    mode = "firestore"

    def __init__(self, project, database=LINKS_DATABASE):
        if database != LINKS_DATABASE:
            raise ValueError("Membership lives only in the lifebuckets-links database")
        self.project, self.database, self._client = project, database, None

    def client(self):
        if self._client is None:
            from google.cloud import firestore
            self._client = firestore.Client(project=self.project, database=self.database)
        return self._client

    async def _run(self, work):
        try:
            return await asyncio.to_thread(work)
        except (MemberError, GwiError):
            raise
        except Exception:
            raise MemberError("store_unavailable") from None

    async def get(self, col, key):
        def work():
            snapshot = self.client().collection(col).document(key).get()
            return snapshot.to_dict() if snapshot.exists else None
        return await self._run(work)

    async def put(self, col, key, value):
        await self._run(lambda: self.client().collection(col).document(key).set(value))

    async def add(self, col, value):
        return await self._run(lambda: self.client().collection(col).add(value)[1].id)

    async def delete(self, col, key):
        await self._run(lambda: self.client().collection(col).document(key).delete())

    async def where(self, col, field, value):
        def work():
            from google.cloud.firestore_v1.base_query import FieldFilter
            query = self.client().collection(col).where(filter=FieldFilter(field, "==", value))
            return [(s.id, s.to_dict()) for s in query.stream()]
        return await self._run(work)

    async def transact(self, work):
        def run():
            from google.cloud import firestore
            client = self.client()

            @firestore.transactional
            def inside(transaction):
                return work(_FirestoreTx(client, transaction))
            return inside(client.transaction())
        return await self._run(run)


# ---- Membership ---------------------------------------------------------------------------------------------------

def local_markers(member):
    """The content-free local-mode markers a browser posts (POST /api/registration/local), read back so a browser that
    lost its local copy can tell: the day local work started, the latest snapshot's day and the snapshot count."""
    return {"started": member.get("localStarted"), "snapshotDay": member.get("lastSnapshotDay"),
            "snapshots": member.get("snapshots")}


class Membership:
    def __init__(self, docs, clock=time.time, token=secrets.token_urlsafe):
        self.docs, self.clock, self.token = docs, clock, token

    async def allowed(self, email):
        """Whether this Google account may connect Drive: an `allowlist/{email}` document, compared without case."""
        return isinstance(email, str) and bool(email) and await self.docs.get(ALLOWLIST, email.casefold()) is not None

    async def registration(self, uid, email):
        """GET /api/registration's answer. Reads never create a member."""
        member = await self.docs.get(MEMBERS, uid)
        allowed = await self.allowed(email)
        if member is not None:
            return {"state": member["state"], "regId": member["regId"], "driveAllowed": allowed, "formerLink": False,
                    "local": local_markers(member)}
        former = await self.docs.get(FORMER, uid)
        return {"state": "none", "regId": None, "driveAllowed": allowed, "formerLink": former is not None,
                "local": None}

    async def register(self, uid, email, request_key):
        """One membership per uid, in state local. The same request key again returns the same regId; a member
        registering with another key gets already_registered with the state, and nothing changes."""
        if not isinstance(request_key, str) or not 16 <= len(request_key) <= 128:
            raise MemberError("invalid_request")
        key, now, new_reg = digest(request_key), self.clock(), self.token(18)

        def work(tx):
            member = tx.get(MEMBERS, uid)
            if member is not None:
                if member.get("requestKey") == key:
                    return member
                raise MemberError("already_registered", state=member["state"], regId=member["regId"])
            member = {"regId": new_reg, "requestKey": key, "state": "local", "createdAt": now}
            tx.put(MEMBERS, uid, member)
            tx.delete(FORMER, uid)   # registering for local mode removes the marker of a link that was not migrated
            return member
        member = await self.docs.transact(work)
        return {"state": member["state"], "regId": member["regId"], "driveAllowed": await self.allowed(email),
                "formerLink": False, "local": local_markers(member)}

    async def member(self, uid, reg_id):
        """The guard on every route: the membership, if the page's regId is its own."""
        member = await self.docs.get(MEMBERS, uid)
        if member is None:
            raise MemberError("not_registered")
        if not isinstance(reg_id, str) or reg_id != member["regId"]:
            raise MemberError("membership_changed")
        return {**member, "uid": uid}

    async def update(self, uid, reg_id, **fields):
        """Changes a member's own fields in one transaction, if the regId is still theirs."""
        def work(tx):
            member = tx.get(MEMBERS, uid)
            if member is None:
                raise MemberError("not_registered")
            if member["regId"] != reg_id:
                raise MemberError("membership_changed")
            member.update(fields)
            tx.put(MEMBERS, uid, member)
            return member
        return await self.docs.transact(work)

    async def record_local(self, uid, reg_id, started=None, snapshot_day=None, snapshots=None):
        """Content-free facts about the browser's local store (05's page 25): when the first local write happened,
        and the latest snapshot's day and the count, so a browser that lost its copy is noticed."""
        fields = {}
        if isinstance(started, str) and len(started) == 10:
            fields["localStarted"] = started
        if isinstance(snapshot_day, str) and len(snapshot_day) == 10:
            fields["lastSnapshotDay"] = snapshot_day
        if isinstance(snapshots, int) and not isinstance(snapshots, bool) and 0 <= snapshots <= 100_000:
            fields["snapshots"] = snapshots
        member = await self.member(uid, reg_id)
        if member["state"] != "local" or not fields:
            return local_markers(member)
        if "localStarted" in fields and member.get("localStarted"):
            del fields["localStarted"]   # the first date stays
        updated = await self.update(uid, reg_id, **fields)
        return local_markers(updated)

    # ---- Close account ----------------------------------------------------------------------------------------------

    async def close_start(self, uid, reg_id, auth_time):
        """A one-use challenge, valid 5 minutes and stored only as its hash, after a sign-in from the last 5 minutes."""
        await self.member(uid, reg_id)
        now = self.clock()
        if not isinstance(auth_time, (int, float)) or isinstance(auth_time, bool) or now - auth_time > RECENT_SIGN_IN:
            raise MemberError("recent_sign_in_needed")
        challenge = self.token(32)
        await self.docs.put(CHALLENGES, digest(challenge), {"uid": uid, "regId": reg_id, "expires": now + CHALLENGE_SECONDS,
                                                            "used": False})
        return {"challenge": challenge, "expiresIn": CHALLENGE_SECONDS}

    async def _challenge(self, uid, reg_id, challenge):
        if not isinstance(challenge, str) or not 16 <= len(challenge) <= 128:
            raise MemberError("challenge_invalid")
        record = await self.docs.get(CHALLENGES, digest(challenge))
        if record is None or record["uid"] != uid or record["regId"] != reg_id:
            raise MemberError("challenge_invalid")
        if record["used"] or record["expires"] < self.clock():
            raise MemberError("challenge_expired")
        return record

    async def sweep_states(self, uid):
        """Deletes the member's expired consent states, both formats, at their next request (05's page 43)."""
        from server.gwi.oauth import sweep_states
        await sweep_states(self.docs, uid, self.clock())

    async def close_confirm(self, uid, reg_id, challenge, text, credentials, link_store=None):
        """Checks the challenge and the text without using the challenge up, revokes the grant while its record still
        holds the token, then one transaction uses the challenge and deletes the membership, its close records, audit
        records, grant record and any pending consent state. A refused revoke deletes nothing; the same challenge works
        again while valid."""
        member = await self.member(uid, reg_id)
        await self._challenge(uid, reg_id, challenge)
        if text != CLOSE_TEXT:
            raise MemberError("confirmation_invalid")
        try:
            revoked = await credentials.revoke(uid) if credentials is not None else "none"
        except GwiError as error:
            raise MemberError("revoke_failed") from error
        closes = await self.docs.where(CLOSE_RECORDS, "regId", reg_id)
        audits = await self.docs.where(AUDIT, "regId", reg_id)
        link = await link_store.get(uid) if link_store is not None else None
        key, now = digest(challenge), self.clock()
        from server.gwi.credentials import record_id
        from server.gwi.folders import FOLDERS
        from server.gwi.oauth import STATES as OAUTH_STATES

        def work(tx):
            record = tx.get(CHALLENGES, key)
            current = tx.get(MEMBERS, uid)
            pending = tx.where(OAUTH_STATES, "uid", uid)   # a consent state holds a Google subject or an email (page 31)
            folders = tx.where(FOLDERS, "uid", uid)        # the shared folder is free to be registered again
            if record is None or record["used"] or record["expires"] < now:
                raise MemberError("challenge_expired")
            if current is None or current["regId"] != reg_id:
                raise MemberError("membership_changed")
            tx.put(CHALLENGES, key, {**record, "used": True})
            for doc_id, _ in pending:
                tx.delete(OAUTH_STATES, doc_id)
            for doc_id, _ in folders:
                tx.delete(FOLDERS, doc_id)
            tx.delete(MEMBERS, uid)
            tx.delete(CREDENTIALS, record_id(uid))
            for col, found in ((CLOSE_RECORDS, closes), (AUDIT, audits)):
                for doc_id, _ in found:
                    tx.delete(col, doc_id)
        await self.docs.transact(work)
        if credentials is not None:
            credentials.forget_cached(uid)
        if link is not None:
            # The link record goes too; the tracker and its Editor share with the service account stay (S012-AC13).
            await link_store.unlink(uid, link["sheetId"])
        return {"closed": True, "revoked": revoked in ("revoked", "already"), "hadGrant": revoked != "none",
                "sharedTracker": link is not None, "state": member["state"]}


# ---- 11's one-time migration --------------------------------------------------------------------------------------

async def migrate(docs, links, approved, now, retire_others=False, token=secrets.token_urlsafe):
    """For each linked user Pablo approves (uid to email), writes the allowlist entry and a linked_no_folder
    membership, keeping their link; skips anyone who is already a member. Every other link is skipped, unless
    `retire_others`, which replaces it by a content-free marker so the page can explain (05's page 25).
    `links` maps uid to its link record. Returns what was done, by uid, with no email or sheet ID."""
    done = {}
    for uid, link in sorted(links.items()):
        if uid in approved:
            email = approved[uid]

            def work(tx, uid=uid, email=email):
                if tx.get(MEMBERS, uid) is not None:
                    return "already_member"
                tx.put(ALLOWLIST, email.casefold(), {"addedAt": now, "by": "migration"})
                tx.put(MEMBERS, uid, {"regId": token(18), "requestKey": None, "state": "linked_no_folder",
                                      "createdAt": now, "migratedAt": now})
                return "migrated"
            done[uid] = await docs.transact(work)
        elif retire_others:
            def retire(tx, uid=uid, link=link):
                if tx.get(MEMBERS, uid) is not None:
                    return "already_member"
                tx.put(FORMER, uid, {"at": now})
                tx.delete("links", uid)
                if isinstance(link.get("sheetId"), str):
                    tx.delete("sheets", link["sheetId"])
                return "retired"
            done[uid] = await docs.transact(retire)
        else:
            done[uid] = "skipped"
    return done
