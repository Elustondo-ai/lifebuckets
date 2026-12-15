"""Hosted contract checks without cloud mutation or paid model requests."""
import importlib.util
import json
import os
import shutil
import subprocess
from pathlib import Path
from unittest.mock import Mock

import httpx
import pytest
import server.app as module
from test_chat import Provider, Verifier, message, events


async def test_owner_gate_precedes_body_dispatch_and_provider():
    provider = Provider()
    app = module.create_app(Verifier(), provider, allowed_owner='alice')
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        for token, status in [('', 401), ('invalid', 401), ('bob', 403)]:
            response = await client.post('/api/chatkit', content='not json', headers={'Authorization': 'Bearer '+token})
            assert response.status_code == status
            assert response.headers['cache-control'] == 'no-store'
        assert not provider.calls
        response = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
        assert response.status_code == 200
        assert events(response)[-1]['item']['content'][0]['text'] == 'Hello from test GPT.'
        assert len(provider.calls) == 1


async def test_restart_loses_thread_and_new_chat_recovers():
    provider = Provider()
    original = module.create_app(Verifier(), provider, allowed_owner='alice')
    headers = {'Authorization': 'Bearer alice'}
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=original), base_url='http://test') as client:
        reply = await client.post('/api/chatkit', json=message(), headers=headers)
        thread = events(reply)[0]['thread']['id']
    restarted = module.create_app(Verifier(), provider, allowed_owner='alice')
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=restarted), base_url='http://test') as client:
        lost = await client.post('/api/chatkit', json=message('Continue', thread), headers=headers)
        assert lost.status_code == 404
        assert 'new chat' in lost.json()['error'].lower()
        fresh = await client.post('/api/chatkit', json=message(), headers=headers)
        assert fresh.status_code == 200


@pytest.fixture
def production(monkeypatch):
    for key in list(module.os.environ):
        if key.startswith(('CHATKIT_', 'LIFEBUCKETS_')) or 'EMULATOR' in key or key in {'OPENAI_API_KEY', 'K_SERVICE'}:
            monkeypatch.delenv(key, raising=False)
    for key, value in {'CHATKIT_ENV': 'production', 'CHATKIT_FIREBASE_PROJECT': 'lifebuckets-bd43d',
                       'CHATKIT_PROVIDER': 'openai', 'CHATKIT_MODEL': 'gpt-4.1-mini',
                       'CHATKIT_OWNER_UID': 'alice', 'OPENAI_API_KEY': 'unit-test-only',
                       'LIFEBUCKETS_TRACKER': 'google',
                       'LIFEBUCKETS_TRACKER_SHARE_WITH': 'lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com'}.items():
        monkeypatch.setenv(key, value)
    verifier, provider = Mock(return_value=Verifier()), Mock(return_value=Provider())
    google, links = Mock(return_value=Mock(mode='google')), Mock(return_value=Mock(mode='firestore'))
    monkeypatch.setattr(module, 'FirebaseVerifier', verifier)
    monkeypatch.setattr(module, 'OpenAIProvider', provider)
    monkeypatch.setattr(module, 'GoogleSheets', google)
    monkeypatch.setattr(module, 'FirestoreLinkStore', links)
    return verifier, provider, google, links


@pytest.mark.parametrize('key,value', [
    ('CHATKIT_FIREBASE_PROJECT', ''), ('CHATKIT_FIREBASE_PROJECT', 'other-project'),
    ('CHATKIT_FIREBASE_PROJECT', 'demo-lifebuckets'), ('CHATKIT_PROVIDER', ''),
    ('CHATKIT_PROVIDER', 'simulated'), ('CHATKIT_MODEL', ''), ('CHATKIT_MODEL', 'unapproved'),
    ('CHATKIT_OWNER_UID', ''), ('CHATKIT_OWNER_UID', ' '), ('CHATKIT_OWNER_UID', 'x'*129),
    ('OPENAI_API_KEY', ''), ('FIREBASE_AUTH_EMULATOR_HOST', '127.0.0.1:9099'),
    ('FIRESTORE_EMULATOR_HOST', '127.0.0.1:8080'), ('LIFEBUCKETS_TRACKER', ''),
    ('LIFEBUCKETS_TRACKER', 'simulated'), ('LIFEBUCKETS_TRACKER', 'memory'), ('LIFEBUCKETS_TRACKER_SHARE_WITH', ''),
    ('LIFEBUCKETS_TRACKER_SHARE_WITH', 'someone@example.test'),
])
def test_invalid_production_refused_before_clients(production, monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    with pytest.raises(ValueError):
        module.configured_app()
    assert not any(client.called for client in production)


@pytest.mark.parametrize('cloud_marker', [False, True])
def test_cannot_bypass_hosted_checks_by_omitting_env(production, monkeypatch, cloud_marker):
    monkeypatch.delenv('CHATKIT_ENV')
    monkeypatch.delenv('CHATKIT_OWNER_UID')
    if cloud_marker:
        monkeypatch.setenv('K_SERVICE', 'lifebuckets-chat')
        monkeypatch.delenv('CHATKIT_FIREBASE_PROJECT')
    with pytest.raises(ValueError):
        module.configured_app()


async def test_valid_hosted_configuration_enforces_owner(production):
    app = module.configured_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        denied = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer bob'})
        allowed = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer alice'})
        anonymous = await client.get('/api/tracker')
        simulated = await client.get('/api/tracker/simulated')
    assert denied.status_code == 403 and allowed.status_code == 200
    assert anonymous.status_code == 401 and simulated.status_code in (404, 405)
    google, links = production[2], production[3]
    assert google.call_count == 1 and links.call_args.args == ('lifebuckets-bd43d',)
    assert app.state.tracker.share_with == 'lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com'


@pytest.fixture
def local(monkeypatch):
    for key in list(module.os.environ):
        if key.startswith(('CHATKIT_', 'LIFEBUCKETS_')) or 'EMULATOR' in key or key in {'OPENAI_API_KEY', 'K_SERVICE'}:
            monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv('CHATKIT_FIREBASE_PROJECT', 'demo-lifebuckets')
    monkeypatch.setenv('FIREBASE_AUTH_EMULATOR_HOST', '127.0.0.1:9099')
    monkeypatch.setattr(module, 'FirebaseVerifier', Mock(return_value=Verifier()))
    google = Mock()
    monkeypatch.setattr(module, 'GoogleSheets', google)
    return google


def test_local_runs_refuse_real_google(local, monkeypatch):
    monkeypatch.setenv('LIFEBUCKETS_TRACKER', 'google')
    with pytest.raises(ValueError, match='Only production'):
        module.configured_app()
    assert not local.called


def test_local_runs_use_the_simulated_tracker_and_the_emulator_link_database(local, monkeypatch):
    app = module.configured_app()
    assert isinstance(app.state.tracker.google, module.SimulatedTracker)
    assert isinstance(app.state.tracker.store, module.MemoryLinkStore) and not local.called
    monkeypatch.setenv('FIRESTORE_EMULATOR_HOST', '127.0.0.1:8080')
    store = module.configured_app().state.tracker.store
    assert isinstance(store, module.FirestoreLinkStore) and store.database == 'lifebuckets-links'


def test_the_link_store_refuses_the_default_database():
    with pytest.raises(ValueError):
        module.FirestoreLinkStore('lifebuckets-bd43d', '(default)')


def test_hosting_sends_every_api_request_to_the_service_and_keeps_links_apart():
    """SPRINT-012 (08's T7): one `/api/**` rewrite covers the chat, the tracker, registration, Drive and the account
    routes, ahead of the page fallback."""
    config = json.loads((Path(__file__).resolve().parents[2] / 'firebase.json').read_text())
    rewrites = config['hosting']['rewrites']
    assert [r['source'] for r in rewrites] == ['/api/**', '**']
    assert rewrites[0]['run'] == {'serviceId': 'lifebuckets-chat', 'region': 'northamerica-northeast1'}
    assert {'database': 'lifebuckets-links', 'rules': 'firestore.links.rules'} in config['firestore']


def test_the_server_image_carries_the_integration_package_and_the_starter():
    lines = (Path(__file__).resolve().parents[2] / 'server/Dockerfile').read_text().splitlines()
    assert 'COPY server/gwi/*.py /app/server/gwi/' in lines
    assert ('COPY lifebuckets-master/lifebuckets-tracker-template-v1.xlsx '
            '/app/lifebuckets-master/lifebuckets-tracker-template-v1.xlsx') in lines


def deployment_module():
    path = Path(__file__).resolve().parents[2] / 'scripts/chatkit/deploy.py'
    spec = importlib.util.spec_from_file_location('deployment', path)
    deployment = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(deployment)
    return deployment


def test_deployment_refuses_dirty_or_wrong_candidate(monkeypatch):
    deployment = deployment_module()
    monkeypatch.setattr(deployment, 'run', lambda args: 'abc' if args[1] == 'rev-parse' else ' M server/app.py')
    with pytest.raises(RuntimeError, match='exact reviewed'):
        deployment.committed_candidate('other')
    with pytest.raises(RuntimeError, match='Commit the reviewed'):
        deployment.committed_candidate('abc')


def fake_git(commands, branch, status=''):
    def run(args, **kwargs):
        commands.append(args)
        if args[0] != 'git':
            raise AssertionError('No cloud or other command may run: ' + args[0])
        return {'rev-parse': 'a' * 40, 'status': status, 'branch': branch}[args[1]]
    return run


@pytest.mark.parametrize('branch,status,commit,accepted', [
    ('main', '', 'a' * 40, True),
    ('dev', '', 'a' * 40, False), ('codex/sprint-006-screen-fixes', '', 'a' * 40, False),
    ('codex/sprint-006-tracker-sheet', '', 'a' * 40, False), ('codex/sprint-004-chatkit-poc', '', 'a' * 40, False),
    ('main', ' M server/tracker.py', 'a' * 40, False),
    ('main', '', 'b' * 40, False), ('main', '', None, False),
])
def test_release_accepts_only_the_reviewed_commit_on_main(monkeypatch, branch, status, commit, accepted):
    deployment, commands = deployment_module(), []
    monkeypatch.setattr(deployment, 'run', fake_git(commands, branch, status))
    if accepted:
        assert deployment.committed_candidate(commit) == 'a' * 40
    else:
        with pytest.raises(RuntimeError):
            deployment.committed_candidate(commit)
    assert all(args[0] == 'git' for args in commands)


def test_provision_limits_the_identity_to_the_links_database(monkeypatch):
    deployment, calls = deployment_module(), []
    answers = {'databases': [{'name': 'projects/lifebuckets-bd43d/databases/(default)'}]}
    monkeypatch.setattr(deployment, 'cloud', lambda *args, **kw: calls.append(args) or answers.get(args[1], ''))
    monkeypatch.setattr(deployment, 'run', lambda args, **kw: calls.append(tuple(args)) or '')
    monkeypatch.setattr(deployment, 'save', lambda state: None)
    deployment.links({})
    create = next(c for c in calls if c[:3] == ('firestore', 'databases', 'create'))
    assert '--database=lifebuckets-links' in create
    grant = next(c for c in calls if c[:2] == ('projects', 'add-iam-policy-binding'))
    assert '--role=roles/datastore.user' in grant
    assert ('--condition=expression=resource.name=="projects/lifebuckets-bd43d/databases/lifebuckets-links",'
            'title=lifebuckets-links-only,description=Tracker links database only') in grant
    deploy = next(c for c in calls if c[0] == 'node')
    assert deploy[deploy.index('--only') + 1] == 'firestore:lifebuckets-links'


def test_backend_sets_both_tracker_settings(monkeypatch):
    deployment, calls = deployment_module(), []

    def cloud(*args, **kw):
        calls.append(args)
        if args[:2] == ('builds', 'submit'):
            return {'status': 'SUCCESS', 'id': 'b', 'results': {'images': [{'digest': 'sha256:d'}]}}
        if args[:3] == ('run', 'services', 'list'):
            return []
        if args[:3] == ('run', 'services', 'describe'):
            return {'status': {'latestReadyRevisionName': 'r', 'url': 'https://service.test'}}
        return ''
    monkeypatch.setattr(deployment, 'cloud', cloud)
    monkeypatch.setattr(deployment, 'save', lambda state: None)
    monkeypatch.setattr(deployment, 'verify_endpoint', lambda url: None)
    deployment.backend({'provisioned': True, 'secretVersion': '1', 'commit': 'c', 'ownerUid': 'u'})
    deploy = next(c for c in calls if c[:2] == ('run', 'deploy'))
    settings = next(a for a in deploy if a.startswith('--set-env-vars='))
    assert 'LIFEBUCKETS_TRACKER=google' in settings
    assert 'LIFEBUCKETS_TRACKER_SHARE_WITH=lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com' in settings


def test_verify_endpoint_expects_401_from_the_tracker(monkeypatch):
    import urllib.error
    deployment, seen = deployment_module(), []

    class Health:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return b'{"provider": "openai", "history": "temporary"}'

    def urlopen(request, timeout):
        target = request if isinstance(request, str) else request.full_url
        seen.append(target)
        if target.endswith('/health'):
            return Health()
        raise urllib.error.HTTPError(target, 401 if target.endswith('/api/chatkit') else 200, '', {}, None)
    monkeypatch.setattr(deployment.urllib.request, 'urlopen', urlopen)
    with pytest.raises(RuntimeError, match='Unexpected anonymous'):
        deployment.verify_endpoint('https://service.test')
    assert seen[-1] == 'https://service.test/api/tracker'


def test_key_transfer_failure_does_not_log_subprocess_output(monkeypatch, capsys):
    deployment = deployment_module()
    monkeypatch.setattr(deployment.subprocess, 'run', lambda *a, **kw: Mock(returncode=1, stderr='SECRET echo', stdout='SECRET echo'))
    with pytest.raises(RuntimeError):
        deployment.run(['gcloud', 'secrets'], secret_input='SECRET')
    assert 'SECRET' not in str(capsys.readouterr())


async def test_the_dev_project_meets_the_same_production_contract(production, monkeypatch):
    monkeypatch.setenv('CHATKIT_FIREBASE_PROJECT', 'lifebuckets-dev')
    monkeypatch.setenv('LIFEBUCKETS_TRACKER_SHARE_WITH', 'lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com')
    app = module.configured_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        denied = await client.post('/api/chatkit', json=message(), headers={'Authorization': 'Bearer bob'})
        anonymous = await client.get('/api/tracker')
    assert denied.status_code == 403 and anonymous.status_code == 401
    assert production[3].call_args.args == ('lifebuckets-dev',)


@pytest.mark.parametrize('target,branch,accepted', [
    ('prod', 'main', True), ('prod', 'dev', False), ('prod', 'codex/sprint-007-dev-environment', False),
    ('dev', 'dev', True), ('dev', 'main', False), ('dev', 'codex/sprint-007-dev-environment', False),
])
def test_each_target_releases_only_from_its_own_branch(monkeypatch, target, branch, accepted):
    deployment, commands = deployment_module(), []
    deployment.use_target(target)
    monkeypatch.setattr(deployment, 'run', fake_git(commands, branch))
    if accepted:
        assert deployment.committed_candidate('a' * 40) == 'a' * 40
    else:
        with pytest.raises(RuntimeError, match=f'{target} target releases only from'):
            deployment.committed_candidate('a' * 40)
    assert all(args[0] == 'git' for args in commands)


def test_targets_keep_projects_identities_states_and_builds_apart():
    deployment = deployment_module()
    assert deployment.PROJECT == 'lifebuckets-bd43d' and deployment.RELEASE_BRANCH == 'main'  # the import default
    seen = {}
    for name in ('prod', 'dev'):
        deployment.use_target(name)
        seen[name] = (deployment.PROJECT, deployment.NUMBER, deployment.IDENTITY, deployment.STATE.name,
                      deployment.HOST, deployment.BUILD, deployment.LINKS_CONDITION)
    assert seen['prod'][:6] == ('lifebuckets-bd43d', '118747582700',
                                'lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com',
                                '.env.chatkit-release.json', 'https://lifebuckets-bd43d.web.app', 'build:production')
    assert seen['dev'][:6] == ('lifebuckets-dev', '406602758759',
                               'lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com',
                               '.env.chatkit-release.dev.json', 'https://lifebuckets-dev.web.app', 'build:dev')
    assert 'projects/lifebuckets-dev/databases/lifebuckets-links' in seen['dev'][6]


def provision_calls(monkeypatch, deployment, versions):
    calls = []

    def cloud(*args, **kw):
        calls.append((args, kw))
        if args[:3] == ('secrets', 'versions', 'list'):
            return versions
        return [] if kw.get('structured') else ''
    monkeypatch.setattr(deployment, 'cloud', cloud)
    monkeypatch.setattr(deployment, 'links', lambda state: None)
    monkeypatch.setattr(deployment, 'save', lambda state: None)
    return calls


def test_dev_provision_uses_the_stored_key_and_never_reads_or_sends_one(monkeypatch, tmp_path):
    deployment = deployment_module()
    deployment.use_target('dev')
    (tmp_path / '.env.local').write_text('OPENAI_API_KEY=local-key-must-not-travel\n')
    monkeypatch.setattr(deployment, 'ROOT', tmp_path)
    calls = provision_calls(monkeypatch, deployment, [])
    with pytest.raises(RuntimeError, match='Add the OpenAI key to the secret lifebuckets-chat-openai in lifebuckets-dev'):
        deployment.provision({})
    calls = provision_calls(monkeypatch, deployment, [
        {'name': 'projects/406602758759/secrets/lifebuckets-chat-openai/versions/2', 'state': 'ENABLED'},
        {'name': 'projects/406602758759/secrets/lifebuckets-chat-openai/versions/10', 'state': 'ENABLED'}])
    state = {}
    deployment.provision(state)
    assert state['secretVersion'] == '10' and state['provisioned'] is True
    assert not any(args[:3] == ('secrets', 'versions', 'add') for args, kw in calls)
    assert not any('secret_input' in kw for args, kw in calls)
    assert 'local-key-must-not-travel' not in repr(calls)


def test_dev_first_release_keeps_the_assistant_closed_until_the_owner_signs_in(monkeypatch):
    deployment, calls = deployment_module(), []
    deployment.use_target('dev')
    monkeypatch.setattr(deployment, 'cloud', lambda *args, **kw: {'projectNumber': '406602758759', 'lifecycleState': 'ACTIVE',
                                                                   'billingEnabled': True} if kw.get('structured') else '')
    monkeypatch.setattr(deployment, 'request_json', lambda url, body=None: {})
    assert deployment.preflight('owner@example.test') is None
    deployment.use_target('prod')
    monkeypatch.setattr(deployment, 'cloud', lambda *args, **kw: {'projectNumber': '118747582700', 'lifecycleState': 'ACTIVE',
                                                                   'billingEnabled': True} if kw.get('structured') else '')
    with pytest.raises(RuntimeError, match='Expected exactly one existing enabled owner'):
        deployment.preflight('owner@example.test')

    deployment.use_target('dev')

    def cloud(*args, **kw):
        calls.append(args)
        if args[:2] == ('builds', 'submit'):
            return {'status': 'SUCCESS', 'id': 'b', 'results': {'images': [{'digest': 'sha256:d'}]}}
        if args[:3] == ('run', 'services', 'list'):
            return []
        if args[:3] == ('run', 'services', 'describe'):
            return {'status': {'latestReadyRevisionName': 'r', 'url': 'https://service.test'}}
        return ''
    monkeypatch.setattr(deployment, 'cloud', cloud)
    monkeypatch.setattr(deployment, 'save', lambda state: None)
    monkeypatch.setattr(deployment, 'verify_endpoint', lambda url: None)
    deployment.backend({'provisioned': True, 'secretVersion': '1', 'commit': 'c', 'ownerUid': None})
    settings = next(a for a in next(c for c in calls if c[:2] == ('run', 'deploy')) if a.startswith('--set-env-vars='))
    assert 'CHATKIT_OWNER_UID=owner-not-signed-in-yet' in settings
    assert 'CHATKIT_FIREBASE_PROJECT=lifebuckets-dev' in settings
    assert 'LIFEBUCKETS_TRACKER_SHARE_WITH=lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com' in settings


# ---- SPRINT-012: the OAuth client, its secret and the KMS key (08's T7; 05's pages 24 and 30) ----------------------

def test_provision_grants_the_key_and_the_oauth_secret_by_name_and_never_sends_a_value(monkeypatch):
    deployment = deployment_module()
    deployment.use_target('dev')
    calls = provision_calls(monkeypatch, deployment, [
        {'name': 'projects/406602758759/secrets/x/versions/3', 'state': 'ENABLED'}])
    state = {}
    deployment.provision(state)
    commands = [args for args, kw in calls]
    assert ('services', 'enable') == commands[0][:2] and 'cloudkms.googleapis.com' in commands[0]
    key = ('kms', 'keys', 'create', 'refresh-tokens', '--keyring=lifebuckets', '--location=northamerica-northeast1',
           '--purpose=encryption', '--protection-level=software', '--rotation-period=90d', '--next-rotation-time=+P90D')
    assert key in commands and ('kms', 'keyrings', 'create', 'lifebuckets', '--location=northamerica-northeast1') in commands
    grant = next(c for c in commands if c[:3] == ('kms', 'keys', 'add-iam-policy-binding'))
    assert grant[3] == 'refresh-tokens' and '--role=roles/cloudkms.cryptoKeyEncrypterDecrypter' in grant
    assert '--member=serviceAccount:lifebuckets-chat@lifebuckets-dev.iam.gserviceaccount.com' in grant
    secret = [c for c in commands if c[:2] == ('secrets', 'add-iam-policy-binding')]
    assert [c[2] for c in secret] == ['lifebuckets-chat-openai', 'lifebuckets-oauth-client-secret']
    assert all('--role=roles/secretmanager.secretAccessor' in c for c in secret)
    assert not any(c[:2] == ('projects', 'add-iam-policy-binding') and 'cloudkms' in repr(c) for c in commands)
    assert not any(c[:3] == ('secrets', 'versions', 'add') for c in commands)
    assert not any('secret_input' in kw for args, kw in calls)
    assert state['kmsKey'] == ('projects/lifebuckets-dev/locations/northamerica-northeast1/keyRings/lifebuckets/'
                               'cryptoKeys/refresh-tokens') and state['oauthSecretVersion'] == '3'


def backend_settings(monkeypatch, deployment, state):
    calls = []

    def cloud(*args, **kw):
        calls.append(args)
        if args[:2] == ('builds', 'submit'):
            return {'status': 'SUCCESS', 'id': 'b', 'results': {'images': [{'digest': 'sha256:d'}]}}
        if args[:3] == ('run', 'services', 'list'):
            return []
        if args[:3] == ('run', 'services', 'describe'):
            return {'status': {'latestReadyRevisionName': 'r', 'url': 'https://service.test'}}
        return ''
    monkeypatch.setattr(deployment, 'cloud', cloud)
    monkeypatch.setattr(deployment, 'save', lambda state: None)
    monkeypatch.setattr(deployment, 'verify_endpoint', lambda url: None)
    deployment.backend({'provisioned': True, 'secretVersion': '1', 'commit': 'c', 'ownerUid': 'u', **state})
    deploy = next(c for c in calls if c[:2] == ('run', 'deploy'))
    return (next(a for a in deploy if a.startswith('--set-env-vars=')),
            next(a for a in deploy if a.startswith('--set-secrets=')))


def test_backend_sets_all_four_drive_settings_or_none(monkeypatch):
    deployment = deployment_module()
    deployment.use_target('dev')
    client = '123-abc.apps.googleusercontent.com'
    kms = 'projects/lifebuckets-dev/locations/northamerica-northeast1/keyRings/lifebuckets/cryptoKeys/refresh-tokens'
    settings, secrets = backend_settings(monkeypatch, deployment, {'oauthClientId': client, 'oauthSecretVersion': '3',
                                                                   'kmsKey': kms})
    assert f'LIFEBUCKETS_OAUTH_CLIENT_ID={client}' in settings and f'LIFEBUCKETS_KMS_KEY={kms}' in settings
    assert 'LIFEBUCKETS_OAUTH_REDIRECT_URI=https://lifebuckets-dev.web.app/api/drive/callback' in settings
    assert secrets == ('--set-secrets=OPENAI_API_KEY=lifebuckets-chat-openai:1,'
                       'LIFEBUCKETS_OAUTH_CLIENT_SECRET=lifebuckets-oauth-client-secret:3')
    for partial in ({'oauthClientId': client, 'kmsKey': kms}, {'oauthSecretVersion': '3', 'kmsKey': kms}, {}):
        settings, secrets = backend_settings(monkeypatch, deployment, partial)
        assert 'LIFEBUCKETS_OAUTH' not in settings and 'LIFEBUCKETS_KMS' not in settings
        assert secrets == '--set-secrets=OPENAI_API_KEY=lifebuckets-chat-openai:1'


def test_only_a_web_client_id_is_saved():
    deployment = deployment_module()
    assert deployment.CLIENT_ID_PATTERN.fullmatch('406602758759-abc123def.apps.googleusercontent.com')
    for value in ('GOCSPX-secret-looking', 'abc.apps.googleusercontent.com', '1-a.apps.googleusercontent.com.evil'):
        assert not deployment.CLIENT_ID_PATTERN.fullmatch(value)


async def test_registration_and_drive_routes_refuse_anonymous_requests(production, monkeypatch):
    app = module.configured_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        for method, path in (('GET', '/api/registration'), ('POST', '/api/register'), ('POST', '/api/account/close/start')):
            assert (await client.request(method, path, json={})).status_code == 401, path
        # Without the four Drive settings Drive is off, checked first as the tracker's setup is (page 23's order).
        off = await client.post('/api/drive/connect', json={})
        assert off.status_code == 503 and off.json()['code'] == 'drive_not_configured'
        assert (await client.get('/api/drive/simulated/consent')).status_code == 404
    for key, value in {'LIFEBUCKETS_OAUTH_CLIENT_ID': '123-abc.apps.googleusercontent.com',
                       'LIFEBUCKETS_OAUTH_CLIENT_SECRET': 'not-a-real-secret',
                       'LIFEBUCKETS_OAUTH_REDIRECT_URI': 'https://lifebuckets-bd43d.web.app/api/drive/callback',
                       'LIFEBUCKETS_KMS_KEY': 'projects/lifebuckets-bd43d/locations/northamerica-northeast1/keyRings/'
                                              'lifebuckets/cryptoKeys/refresh-tokens'}.items():
        monkeypatch.setenv(key, value)
    app = module.configured_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        for method, path in (('POST', '/api/drive/connect'), ('GET', '/api/drive/folders'), ('POST', '/api/drive/setup'),
                             ('POST', '/api/drive/disconnect')):
            assert (await client.request(method, path, json={})).status_code == 401, path
        assert (await client.get('/api/drive/simulated/consent')).status_code == 404


NODE = shutil.which('node') or '/opt/homebrew/opt/node@24/bin/node'


@pytest.mark.skipif(not Path(NODE).exists(), reason='Node is needed to run the hosted build check')
@pytest.mark.parametrize('key,refused', [
    ('VITE_GOOGLE_OAUTH_CLIENT_ID', True), ('VITE_OAUTH_CLIENT_SECRET', True), ('VITE_KMS_KEY', True),
    ('VITE_GOOGLE_PICKER_KEY', True), ('VITE_GOOGLE_API_KEY', True), ('VITE_DRIVE_ROOT', True),
    ('VITE_REFRESH_TOKEN', True), ('VITE_SOMETHING_ELSE', False),
])
def test_the_hosted_build_check_keeps_drive_settings_off_the_browser(key, refused):
    root = Path(__file__).resolve().parents[2]
    settings = {'VITE_APP_ENV': 'production', 'VITE_FIREBASE_PROJECT_ID': 'lifebuckets-dev',
                'VITE_FIREBASE_API_KEY': 'public-test-key', 'VITE_FIREBASE_APP_ID': 'test-app',
                'VITE_FIREBASE_AUTH_DOMAIN': 'lifebuckets-dev.web.app', 'VITE_SIGN_IN_METHOD': 'google',
                'VITE_CHATKIT_DOMAIN_KEY': 'domain_pk_test', key: 'x'}
    env = {k: v for k, v in os.environ.items() if not k.startswith('VITE_')} | settings
    result = subprocess.run([NODE, 'scripts/check-production.mjs', '--target', 'dev'], cwd=root, env=env,
                            capture_output=True, text=True, timeout=60)
    assert (result.returncode != 0) is refused, result.stderr[-300:]
    if refused:
        assert 'Google Drive settings stay on the server; remove ' + key in result.stderr


# ---- SPRINT-013 phase 1: the experiment endpoint is dev-only, and production refuses its flag -----------------------

def test_production_refuses_the_proof_flag(production, monkeypatch):
    monkeypatch.setenv('LIFEBUCKETS_PROOF', 'on')
    with pytest.raises(ValueError):
        module.configured_app()


async def test_the_proof_routes_are_absent_while_the_flag_is_off(production):
    app = module.configured_app()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        for method, path in (('GET', '/api/proof/status'), ('POST', '/api/proof/start'), ('POST', '/api/proof/callback'),
                             ('POST', '/api/proof/run'), ('POST', '/api/proof/disconnect')):
            assert (await client.request(method, path, json={})).status_code in (404, 405), path


@pytest.mark.parametrize('flag', [None, 'off', ''])
async def test_a_start_without_the_flag_never_imports_or_wires_the_experiment_code(production, monkeypatch, flag):
    """05's guard on page 41 (15 Dec): the proof's Drive client can create, so nothing that ships may reach it. With the
    module blocked, a production start still succeeds and serves no proof route."""
    import sys
    if flag is not None:
        monkeypatch.setenv('LIFEBUCKETS_PROOF', flag)
    monkeypatch.setitem(sys.modules, 'server.proof', None)   # any import of it now fails
    app = module.configured_app()
    assert not [r.path for r in app.routes if getattr(r, 'path', '').startswith('/api/proof')]
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        assert (await client.get('/api/proof/status')).status_code == 404


def test_backend_sets_the_proof_settings_on_dev_only(monkeypatch):
    deployment = deployment_module()
    deployment.use_target('dev')
    proof = {'uids': ['T1uid', 'T2uid'], 'integrationAccount': 'lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com',
             'clientId': '123-abc.apps.googleusercontent.com', 'secretVersion': '2'}
    settings, secrets = backend_settings(monkeypatch, deployment, {'proof': proof})
    assert 'LIFEBUCKETS_PROOF=on' in settings and 'LIFEBUCKETS_PROOF_UIDS=T1uid;T2uid' in settings
    assert 'LIFEBUCKETS_PROOF_REDIRECT_URI=https://lifebuckets-dev.web.app/proof-callback.html' in settings
    assert 'LIFEBUCKETS_INTEGRATION_ACCOUNT=lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com' in settings
    assert secrets.endswith('LIFEBUCKETS_PROOF_CLIENT_SECRET=lifebuckets-hybrid-proof-client-secret:2')
    for broken in ({**proof, 'uids': []}, {**proof, 'integrationAccount': 'someone@example.test'},
                   {**proof, 'clientId': 'GOCSPX-x'}, {**proof, 'secretVersion': 'latest'}):
        with pytest.raises(RuntimeError):
            deployment.proof_settings({'proof': broken})
    deployment.use_target('prod')
    with pytest.raises(RuntimeError, match='only on dev'):
        deployment.proof_settings({'proof': proof})
    assert deployment.proof_settings({}) == ({}, [])


# ---- SPRINT-013's constrained flow (05's pages 41 and 43; 08's T2): settings and the component they build ------------

CONSTRAINED = {'LIFEBUCKETS_OAUTH_CLIENT_ID': '123-abc.apps.googleusercontent.com',
               'LIFEBUCKETS_OAUTH_CLIENT_SECRET': 'not-a-real-secret',
               'LIFEBUCKETS_OAUTH_REDIRECT_URI': 'https://lifebuckets-dev.web.app/drive-callback.html',
               'LIFEBUCKETS_KMS_KEY': 'projects/p/locations/l/keyRings/r/cryptoKeys/k',
               'LIFEBUCKETS_DRIVE_FLOW': 'constrained',
               'LIFEBUCKETS_INTEGRATION_ACCOUNT': 'lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com'}


def test_the_constrained_flow_builds_a_drive_file_grant_by_subject_and_the_integration_account():
    from server.app import google_component
    from server.gwi import DRIVE_FILE_SCOPE, DRIVE_SCOPE
    from server.gwi.simulated import MemoryDocs
    gwi = google_component(MemoryDocs(), 'lifebuckets-dev', CONSTRAINED, reported=lambda: 'lifebuckets-dev')
    assert gwi.flow == 'constrained' and callable(gwi.account)
    assert gwi.oauth.by_subject is True and gwi.oauth.include_granted_scopes is False
    assert gwi.oauth.required_scope == DRIVE_FILE_SCOPE and gwi.oauth.refused_scopes == {DRIVE_SCOPE}
    assert gwi.credentials.default_scope == DRIVE_FILE_SCOPE


def test_the_legacy_flow_is_unchanged_and_has_no_account():
    from server.app import google_component
    from server.gwi import DRIVE_SCOPE
    from server.gwi.simulated import MemoryDocs
    legacy = {**{k: v for k, v in CONSTRAINED.items() if k not in ('LIFEBUCKETS_DRIVE_FLOW', 'LIFEBUCKETS_INTEGRATION_ACCOUNT')},
              'LIFEBUCKETS_OAUTH_REDIRECT_URI': 'https://lifebuckets-dev.web.app/api/drive/callback'}
    gwi = google_component(MemoryDocs(), 'lifebuckets-dev', legacy, reported=lambda: 'lifebuckets-dev')
    assert gwi.flow == 'legacy' and gwi.account is None and gwi.oauth.by_subject is False
    assert gwi.credentials.default_scope == DRIVE_SCOPE


@pytest.mark.parametrize('change,message', [
    ({'LIFEBUCKETS_DRIVE_FLOW': 'full'}, 'constrained or unset'),
    ({'LIFEBUCKETS_INTEGRATION_ACCOUNT': ''}, 'needs LIFEBUCKETS_INTEGRATION_ACCOUNT'),
    ({'LIFEBUCKETS_INTEGRATION_ACCOUNT': 'someone@example.test'}, 'belong to this project'),
    ({'LIFEBUCKETS_INTEGRATION_ACCOUNT': 'lifebuckets-drive@lifebuckets-bd43d.iam.gserviceaccount.com'}, 'belong to this project'),
    ({'LIFEBUCKETS_OAUTH_REDIRECT_URI': 'https://lifebuckets-dev.web.app/api/drive/callback'}, 'drive-callback.html'),
])
def test_the_constrained_flow_refuses_an_incomplete_or_wrong_setting(change, message):
    from server.app import google_component
    from server.gwi.simulated import MemoryDocs
    with pytest.raises(ValueError, match=message):
        google_component(MemoryDocs(), 'lifebuckets-dev', {**CONSTRAINED, **change}, reported=lambda: 'lifebuckets-dev')


def test_the_routed_drive_and_sheets_get_the_account_only_in_the_constrained_flow():
    from types import SimpleNamespace
    from server.drive_setup import DriveSetup
    async def account():
        return 'token'
    for given, expected in ((account, account), (None, None)):
        setup = DriveSetup.__new__(DriveSetup)
        setup.gwi = SimpleNamespace(drive_api=None, credentials=None, audit=None, account=given)
        assert setup.drive(setup.principal({'uid': 'u1', 'regId': 'r1'})).account is expected


# ---- Production refuses the constrained flow until Pablo's release (05's page 41, 32bc918c8178; 11's page 04) --------

PROD_CONSTRAINED = {**CONSTRAINED, 'LIFEBUCKETS_OAUTH_REDIRECT_URI': 'https://lifebuckets-bd43d.web.app/drive-callback.html',
                    'LIFEBUCKETS_INTEGRATION_ACCOUNT': 'lifebuckets-drive@lifebuckets-bd43d.iam.gserviceaccount.com'}


def test_production_refuses_the_constrained_flow_and_keeps_the_legacy_one():
    from server.app import google_component
    from server.gwi.simulated import MemoryDocs
    with pytest.raises(ValueError, match="isn't released"):
        google_component(MemoryDocs(), 'lifebuckets-bd43d', PROD_CONSTRAINED, reported=lambda: 'lifebuckets-bd43d')
    legacy = {k: v for k, v in PROD_CONSTRAINED.items() if k not in ('LIFEBUCKETS_DRIVE_FLOW', 'LIFEBUCKETS_INTEGRATION_ACCOUNT')}
    legacy['LIFEBUCKETS_OAUTH_REDIRECT_URI'] = 'https://lifebuckets-bd43d.web.app/api/drive/callback'
    assert google_component(MemoryDocs(), 'lifebuckets-bd43d', legacy, reported=lambda: 'lifebuckets-bd43d').flow == 'legacy'


def test_a_runtime_reporting_another_project_refuses_the_constrained_flow():
    from server.app import google_component
    from server.gwi.simulated import MemoryDocs
    with pytest.raises(ValueError, match="isn't released"):   # a setting that names dev can't lift it in production
        google_component(MemoryDocs(), 'lifebuckets-dev', CONSTRAINED, reported=lambda: 'lifebuckets-bd43d')
    assert google_component(MemoryDocs(), 'lifebuckets-dev', CONSTRAINED, reported=lambda: None).flow == 'constrained'


def test_the_released_list_is_dev_only_and_the_same_in_both_checks():
    from server.app import CONSTRAINED_RELEASED_PROJECTS
    deployment = deployment_module()
    assert CONSTRAINED_RELEASED_PROJECTS == ('lifebuckets-dev',)   # Pablo's release changes this line, in review
    assert deployment.CONSTRAINED_RELEASED_PROJECTS == CONSTRAINED_RELEASED_PROJECTS


def test_deploy_sets_the_constrained_flow_on_dev_and_refuses_it_for_prod(monkeypatch):
    deployment = deployment_module()
    deployment.use_target('dev')
    base = {'oauthClientId': '123-abc.apps.googleusercontent.com', 'oauthSecretVersion': '3',
            'kmsKey': 'projects/lifebuckets-dev/locations/l/keyRings/r/cryptoKeys/k', 'driveFlow': 'constrained',
            'integrationAccount': 'lifebuckets-drive@lifebuckets-dev.iam.gserviceaccount.com'}
    env, _ = deployment.drive_settings(base)
    assert env['LIFEBUCKETS_DRIVE_FLOW'] == 'constrained'
    assert env['LIFEBUCKETS_OAUTH_REDIRECT_URI'] == 'https://lifebuckets-dev.web.app/drive-callback.html'
    for broken in ({**base, 'integrationAccount': 'lifebuckets-drive@lifebuckets-bd43d.iam.gserviceaccount.com'},
                   {**base, 'driveFlow': 'full'}):
        with pytest.raises(RuntimeError):
            deployment.drive_settings(broken)
    assert 'LIFEBUCKETS_DRIVE_FLOW' not in deployment.drive_settings({k: v for k, v in base.items() if k != 'driveFlow'})[0]
    deployment.use_target('prod')
    with pytest.raises(RuntimeError, match="isn't released for prod"):
        deployment.drive_settings({**base, 'integrationAccount': 'lifebuckets-drive@lifebuckets-bd43d.iam.gserviceaccount.com'})

