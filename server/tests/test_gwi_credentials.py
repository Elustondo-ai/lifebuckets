"""The credential manager: KMS ciphertext per uid, access tokens in memory, revoke, and no token ever shown."""
import pytest
from server.gwi import GoogleError, GwiError
from server.gwi.credentials import CREDENTIALS, CredentialManager, KmsCipher, record_id
from server.gwi.simulated import SimulatedComponent

EMAIL = "member@example.test"


class Clock:
    def __init__(self):
        self.now = 1_000_000.0

    def __call__(self):
        return self.now


@pytest.fixture
async def world():
    clock = Clock()
    component = SimulatedComponent(clock=clock)
    component.clock_ = clock
    await component.connect("u1", "reg-1", EMAIL)
    return component


def refreshes(world):
    return [c for c in world.google.calls if c["op"] == "oauth.refresh"]


async def test_the_ciphertext_is_bound_to_project_uid_and_kind(world):
    record = world.docs.data[CREDENTIALS][record_id("u1")]
    assert (await world.google.decrypt(record["ciphertext"], b"demo-lifebuckets|u1|google")).startswith(b"sim-refresh-")
    for aad in (b"demo-lifebuckets|u2|google", b"other-project|u1|google", b"demo-lifebuckets|u1|calendar"):
        with pytest.raises(GoogleError):
            await world.google.decrypt(record["ciphertext"], aad)
    moved = CredentialManager(world.docs, world.google, world.google, "demo-lifebuckets", clock=world.clock_)
    world.docs.data[CREDENTIALS][record_id("u2")] = {**record, "uid": "u2"}
    with pytest.raises(GoogleError):
        await moved.access_token("u2")


async def test_access_tokens_are_cached_until_shortly_before_they_expire(world):
    first = await world.credentials.access_token("u1")
    assert await world.credentials.access_token("u1") == first and len(refreshes(world)) == 1
    world.clock_.now += 3600
    assert await world.credentials.access_token("u1") != first and len(refreshes(world)) == 2


async def test_no_grant_or_an_ended_grant_answers_grant_ended(world):
    with pytest.raises(GwiError) as none:
        await world.credentials.access_token("nobody")
    assert none.value.code == "grant_ended" and none.value.reason is None
    world.google.fail.add("invalid_grant")
    world.credentials.forget_cached("u1")
    with pytest.raises(GwiError) as ended:
        await world.credentials.access_token("u1")
    assert (ended.value.code, ended.value.reason) == ("grant_ended", "ended")


async def test_invalid_grant_deletes_the_record_so_the_next_connect_asks_consent(world):
    # 06's finding 9; 05's page 43, Ending: a dead token is never kept or reported as a grant.
    world.google.fail.add("invalid_grant")
    world.credentials.forget_cached("u1")
    with pytest.raises(GwiError):
        await world.credentials.access_token("u1")
    assert record_id("u1") not in world.docs.data[CREDENTIALS] and not await world.credentials.has("u1")


@pytest.mark.parametrize("status,reason", [(401, None), (401, "invalid_client"), (400, "unauthorized_client")])
async def test_a_client_side_refusal_keeps_the_record(world, monkeypatch, status, reason):
    async def refused(token):   # ours, not the member's grant: the record stays
        raise GoogleError(status, reason)
    monkeypatch.setattr(world.credentials.tokens, "refresh", refused)
    world.credentials.forget_cached("u1")
    with pytest.raises(GwiError) as ended:
        await world.credentials.access_token("u1")
    assert ended.value.code == "grant_ended" and record_id("u1") in world.docs.data[CREDENTIALS]


async def test_a_grant_saved_while_the_old_one_ended_is_kept(world, monkeypatch):
    async def ended_after_a_reconnect(token):   # a Connect saves a new grant while Google answers for the old one
        await world.credentials.save("u1", "reg-1", "sim-refresh-new", {"openid", "https://www.googleapis.com/auth/drive"})
        raise GoogleError(400, "invalid_grant")
    monkeypatch.setattr(world.credentials.tokens, "refresh", ended_after_a_reconnect)
    world.credentials.forget_cached("u1")
    with pytest.raises(GwiError):
        await world.credentials.access_token("u1")
    assert record_id("u1") in world.docs.data[CREDENTIALS]


async def test_a_token_without_drive_is_not_used_for_drive(world):
    await world.credentials.update_scopes("u1", {"openid", "email"})
    with pytest.raises(GwiError) as refused:
        await world.credentials.access_token("u1")
    assert refused.value.code == "grant_ended"


async def test_revoke_ends_the_grant_at_google_and_forget_removes_the_record(world):
    await world.credentials.access_token("u1")
    assert await world.credentials.revoke("u1") == "revoked"
    assert all(grant["revoked"] for grant in world.google.refresh_tokens.values())
    assert await world.credentials.revoke("u1") == "already"
    await world.credentials.forget("u1")
    assert record_id("u1") not in world.docs.data[CREDENTIALS] and await world.credentials.revoke("u1") == "none"


async def test_a_refused_revoke_changes_nothing(world):
    world.google.fail.add("revoke_refused")
    with pytest.raises(GwiError) as refused:
        await world.credentials.revoke("u1")
    assert refused.value.code == "revoke_failed"
    assert record_id("u1") in world.docs.data[CREDENTIALS]
    assert not any(grant["revoked"] for grant in world.google.refresh_tokens.values())


async def test_no_refresh_token_is_returned_or_stored_in_plaintext(world):
    token = await world.credentials.access_token("u1")
    refresh = next(iter(world.google.refresh_tokens))
    assert refresh not in str(world.docs.data) and refresh not in token
    assert not hasattr(world.credentials, "refresh_token")


class FakeHttp:
    def __init__(self):
        self.calls = []

    async def request(self, method, url, **kwargs):
        self.calls.append((method, url, kwargs))
        import base64
        if url.endswith(":encrypt"):
            return {"ciphertext": "CT"}
        return {"plaintext": base64.b64encode(b"secret").decode()}


async def test_kms_is_called_as_the_runtime_identity_with_the_binding_as_aad():
    http = FakeHttp()
    cipher = KmsCipher(http, "projects/p/locations/global/keyRings/r/cryptoKeys/k")
    assert await cipher.encrypt(b"secret", b"p|u1|google") == "CT"
    assert await cipher.decrypt("CT", b"p|u1|google") == b"secret"
    (method, url, kwargs), _ = http.calls
    assert method == "POST" and url.endswith("cryptoKeys/k:encrypt") and kwargs["runtime"] is True
    assert kwargs["json"]["additionalAuthenticatedData"] == "cHx1MXxnb29nbGU="
    with pytest.raises(ValueError):
        KmsCipher(http, "my-key")


# ---- SPRINT-013: a second store for the drive.file grant, and the facts experiment E records -------------------------

async def test_a_proof_grant_lives_in_its_own_collection_bound_to_its_own_kind():
    from server.gwi import DRIVE_FILE_SCOPE
    from server.gwi.credentials import CredentialManager, record_id
    from server.gwi.simulated import MemoryDocs, SimulatedGoogle
    google, docs = SimulatedGoogle(), MemoryDocs()
    proof = CredentialManager(docs, google, google, "demo-lifebuckets", collection="proof_credentials",
                              kind="google-proof", default_scope=DRIVE_FILE_SCOPE)
    full = CredentialManager(docs, google, google, "demo-lifebuckets")
    await proof.save("u1", "reg-1", "refresh-proof", {"openid", DRIVE_FILE_SCOPE})
    assert list(docs.data) == ["proof_credentials"] and record_id("u1", "google-proof") != record_id("u1")
    assert await proof.has("u1") and not await full.has("u1")
    stored = docs.data["proof_credentials"][record_id("u1", "google-proof")]
    assert stored["kind"] == "google-proof" and "refresh-proof" not in str(stored)


async def test_the_manager_records_whether_each_token_was_minted_after_the_last_one_expired():
    from server.gwi import DRIVE_FILE_SCOPE
    from server.gwi.credentials import CredentialManager
    from server.gwi.simulated import MemoryDocs, SimulatedGoogle

    class Clock:
        now = 1_000_000.0

        def __call__(self):
            return self.now
    clock, google, docs = Clock(), SimulatedGoogle(), MemoryDocs()
    code = google.issue_code("t1@example.test", ("openid", DRIVE_FILE_SCOPE))
    answer = await google.exchange(code, "x")
    proof = CredentialManager(docs, google, google, "demo-lifebuckets", clock=clock, collection="proof_credentials",
                              kind="google-proof", default_scope=DRIVE_FILE_SCOPE)
    await proof.save("u1", "reg-1", answer["refresh_token"], {"openid", DRIVE_FILE_SCOPE})
    first = await proof.access_token("u1")
    assert proof.evidence["u1"]["minted"] is True and proof.evidence["u1"]["previousExpired"] is False
    assert proof.evidence["u1"]["scopes"] == sorted(["openid", DRIVE_FILE_SCOPE])
    assert await proof.access_token("u1") == first and proof.evidence["u1"]["minted"] is False
    clock.now += 3600
    assert await proof.access_token("u1") != first
    assert proof.evidence["u1"] == {**proof.evidence["u1"], "minted": True, "previousExpired": True}
    assert first not in str(proof.evidence)
