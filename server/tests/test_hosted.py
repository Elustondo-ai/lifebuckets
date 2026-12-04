"""Hosted contract checks without cloud mutation or paid model requests."""
import importlib.util
import json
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


def test_hosting_sends_tracker_requests_to_the_service_and_keeps_links_apart():
    config = json.loads((Path(__file__).resolve().parents[2] / 'firebase.json').read_text())
    sources = [r['source'] for r in config['hosting']['rewrites']]
    assert sources.index('/api/tracker') < sources.index('**') and sources.index('/api/tracker/**') < sources.index('**')
    for rewrite in config['hosting']['rewrites'][:4]:
        assert rewrite['run'] == {'serviceId': 'lifebuckets-chat', 'region': 'northamerica-northeast1'}
    assert {'database': 'lifebuckets-links', 'rules': 'firestore.links.rules'} in config['firestore']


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
