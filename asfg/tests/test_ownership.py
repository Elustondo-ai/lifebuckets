"""Ownership and hook regressions in disposable initialized client repositories."""
import json
import os
import shutil
import subprocess
import unittest
from unittest.mock import patch
import test_portable as portable
from cli_ownership import owned_directory, ownership_decision
from cli_hook import decision
os.environ.setdefault('ASFG_OPENSPEC', '0')  # Hermetic: setup's OpenSpec step would run a separately installed command.


class OwnershipTests(unittest.TestCase):
    setUp = portable.PortableTests.setUp
    seal_package = portable.PortableTests.seal_package
    run_cli = portable.PortableTests.run_cli
    init = portable.PortableTests.init
    active = portable.PortableTests.active
    hook = portable.PortableTests.hook
    payload = portable.PortableTests.payload

    def check(self, role, paths, **extra):
        return ownership_decision(self.root, paths, dict(role_id=role, **extra))

    def test_all_catalogue_destinations_and_no_sprint(self):
        self.init('--client', 'both')
        rows = json.loads((self.root / 'asfg/00-governance/types/agent-catalog.json').read_text())['agents']
        for row in rows:
            own = owned_directory(row['role_id'])
            target = str(own / '03-proposal.md')
            self.assertTrue(self.check(row['role_id'], [target])[0])
            self.assertEqual(self.hook(self.payload([target]), role=row['role_id']), {})
        self.run_cli('verify')
        before = portable.snapshot(self.root)
        self.init('--client', 'both')
        self.assertEqual(portable.snapshot(self.root), before)

    def test_architecture_reads_purpose_but_cannot_update_delete_or_move_it(self):
        self.init()
        source = 'docs/asfg/02-purpose/README.md'
        payload = {'tool_name': 'Bash', 'tool_input': {'command': 'cat ' + source}}
        self.assertEqual(self.hook(payload, role='ASFG-05'), {})
        own = 'docs/asfg/05-high-level-design-and-architecture/03-proposal.md'
        self.assertEqual(self.hook(self.payload([own]), role='ASFG-05'), {})
        for header in ('Update File', 'Delete File'):
            bad = self.payload([])
            bad['tool_input']['command'] = '*** Begin Patch\n*** ' + header + ': ' + source + '\n*** End Patch'
            result = self.hook(bad, role='ASFG-05')
            self.assertIn('proposal', result['hookSpecificOutput']['permissionDecisionReason'])
        bad['tool_input']['command'] = '*** Begin Patch\n*** Update File: ' + source + '\n*** Move to: ' + own + '\n*** End Patch'
        self.assertIn('deny', str(self.hook(bad, role='ASFG-05')))
        self.assertFalse(self.check('ASFG-09', [source])[0])

    def test_openspec_custom_resolved_store_exact_artifacts(self):
        self.init()
        targets = ['planning/spec-store/changes/example/proposal.md', 'planning/spec-store/specs/example/spec.md']
        context = {'role_id': 'ASFG-08', 'workflow': 'openspec', 'openspec_store': 'planning/spec-store', 'targets': targets}
        self.assertEqual(self.hook(self.payload(targets), context=context), {})
        self.assertFalse(self.check('ASFG-05', targets, **{k:v for k,v in context.items() if k != 'role_id'})[0])
        self.assertFalse(self.check('ASFG-08', targets)[0])
        self.assertFalse(self.check('ASFG-08', ['planning/spec-store/other.md'], **{k:v for k,v in context.items() if k != 'role_id'})[0])
        context.update(openspec_store='docs/asfg/02-purpose', targets=['docs/asfg/02-purpose/spec.md'])
        self.assertIn('deny', str(self.hook(self.payload(context['targets']), context=context)))
        # Actual native OpenSpec validation is intentionally not simulated here.

    def test_coding_role_and_sprint_are_independent(self):
        self.init()
        self.assertIn('deny', str(self.hook(self.payload(['app.js']))))
        self.active()
        self.assertEqual(self.hook(self.payload(['app.js'])), {})
        self.assertIn('deny', str(self.hook(self.payload(['app.js']), role='ASFG-05')))
        self.assertIn('deny', str(self.hook(self.payload(['index.html']))))
        self.assertIn('deny', str(self.hook(self.payload(['docs/asfg/02-purpose/README.md']))))

    def test_governance_admin_and_shared_workflows(self):
        self.init()
        shared = 'docs/shared/coordination.md'
        self.assertFalse(self.check('ASFG-COORDINATOR', [shared])[0])
        self.assertTrue(self.check('ASFG-COORDINATOR', [shared], workflow='shared-record', targets=[shared])[0])
        self.assertFalse(self.check('ASFG-05', [shared], workflow='shared-record', targets=[shared])[0])
        target = 'asfg/skills/asfg-documentation/SKILL.md'
        self.assertTrue(self.check('ASFG-ADMIN', [target], workflow='admin', targets=[target])[0])
        self.assertFalse(self.check('ASFG-ADMIN', [target])[0])
        self.assertFalse(self.check('ASFG-ADMIN', ['app.js'], workflow='admin', targets=['app.js'])[0])
        for role in ('ASFG-COORDINATOR', 'ASFG-05', 'ASFG-ADMIN'):
            self.assertTrue(self.check(role, ['.asfg/document-reviews.json'], workflow='review-receipt')[0])
            self.assertTrue(self.check(role, ['.asfg/lifecycle.json'], workflow='approve', targets=['.asfg/lifecycle.json'])[0])
            self.assertFalse(self.check(role, ['.asfg/lifecycle.json'])[0])
        close = '.asfg/sprint-closeouts/12345678-1234-5678-1234-567812345678.json'
        self.assertTrue(self.check('ASFG-05', [close, '.asfg/sprint.json'], workflow='sprint-close', targets=[close, '.asfg/sprint.json'])[0])

    stage_targets = ('00-governance/docs/stage-layout.md', '02-purpose/docs/new-guide.md')
    # Methodology files the old exception list reserved for the owner; Admin now maintains them.
    protected_methodology = ('00-governance/AGENTS.md', '02-purpose/skills/elicit-purpose/SKILL.md',
                             'scripts/lib/cli_ownership.py', 'tests/test_ownership.py',
                             'metadata/package-files.json', '00-governance/types/document-reviews.json',
                             '00-governance/types/agent-catalog.json', 'templates/.agents/skills/asfg-admin/SKILL.md',
                             'docs/asfg/07-planning/02.99-review-example.md', 'components/example/run.py')

    def admin_preflight(self, source, paths, expected, *, cwd=None, **context):
        declared = dict(role_id='ASFG-ADMIN', workflow='admin', targets=paths)
        declared.update(context)
        args = [arg for path in paths for arg in ('--path', path)]
        return self.run_cli('check-write', '--context', json.dumps(declared), *args,
                            entry=source / 'scripts/cli.py', cwd=cwd or source, expect=expected)

    def provider_copy(self):
        if not (portable.CORE / '.git').is_dir():
            self.skipTest('provider identity tests require a standalone source clone')
        source = self.root.parent / 'provider'
        subprocess.run(['git', 'clone', '--quiet', '--no-local', portable.CORE, source], check=True)
        checker = 'scripts/lib/cli_ownership.py'
        shutil.copyfile(portable.CORE / checker, source / checker)
        self.admin_preflight(source, self.stage_targets, 1)  # A local clone URL is not the canonical origin.
        subprocess.run(['git', '-C', source, 'remote', 'set-url', 'origin',
                        'https://github.com/Elustondo-ai/asdg.git'], check=True)
        return source

    def test_authorized_admin_maintains_protected_methodology_directly(self):
        source = self.provider_copy()
        self.admin_preflight(source, self.protected_methodology, 0)
        for path in self.protected_methodology:
            with self.subTest(path=path):
                self.admin_preflight(source, [path], 1, role_id='ASFG-02')
                self.admin_preflight(source, [path], 1, role_id='ASFG-09')
                self.admin_preflight(source, [path], 1, role_id='ASFG-COORDINATOR')

    def test_authorized_admin_deletes_and_moves_within_bounds(self):
        source = self.provider_copy()
        self.admin_preflight(source, ['docs/usage.md', 'docs/guides/usage.md'], 0)
        (source / 'docs/usage.md').unlink()
        self.admin_preflight(source, ['docs/usage.md'], 0)
        self.admin_preflight(source, ['docs/usage.md', 'docs/guides/usage.md'], 1,
                             targets=['docs/guides/usage.md'])

    def test_unauthorized_admin_claims_grant_nothing(self):
        source = self.provider_copy()
        path = self.protected_methodology[0]
        self.admin_preflight(source, [path], 1, workflow='')
        self.admin_preflight(source, [path], 1, targets=[])
        self.admin_preflight(source, self.protected_methodology[:2], 1, targets=self.protected_methodology[:1])
        self.admin_preflight(source, [path], 1, role_id='ASFG-08', workflow='openspec',
                             openspec_store=path.rsplit('/', 1)[0])
        self.admin_preflight(source, [path], 1, role_id='ASFG-05', workflow='admin')

    def test_admin_traversal_links_git_and_nested_repositories_stay_blocked(self):
        source = self.provider_copy()
        forbidden = ('.git/config', '.git/hooks/pre-commit', 'asfg/' + self.stage_targets[0],
                     '02-purpose/../README.md', 'scripts/lib', str(self.root / 'outside.md'))
        for path in forbidden:
            with self.subTest(path=path):
                self.admin_preflight(source, [self.stage_targets[0], path], 1)
        (source / '02-purpose/link').symlink_to(self.root, target_is_directory=True)
        self.admin_preflight(source, ['02-purpose/link/example.md'], 1)
        os.link(source / 'scripts/lib/cli_ownership.py', source / 'scripts/alias.py')
        self.admin_preflight(source, ['scripts/alias.py'], 1)
        subprocess.run(['git', 'init', '--quiet', source / '02-purpose/docs/nested'], check=True)
        self.admin_preflight(source, ['02-purpose/docs/nested/guide.md'], 1)

    def test_standalone_identity_and_client_boundaries(self):
        source = self.provider_copy()
        self.init()
        client = self.root / 'asfg'
        for path in ('asfg/scripts/lib/cli_ownership.py', 'asfg/skills/asfg-documentation/SKILL.md',
                     'asfg/tests/test_ownership.py', 'AGENTS.md', 'docs/asfg/07-planning/02.9-review-x.md'):
            with self.subTest(client_allowed=path):
                self.admin_preflight(client, [path], 0, cwd=self.root)
        for path in ('README.md', 'src/app.py', '.asfg/sprint.json', '.codex/hooks.json',
                     'docs/asfg/02-purpose/01-purpose.md', '.git/config', self.stage_targets[0]):
            with self.subTest(client_blocked=path):
                self.admin_preflight(client, [path], 1, cwd=self.root)
        self.admin_preflight(source, self.stage_targets, 1, cwd=self.root)
        (source / '.asfg').mkdir()
        self.admin_preflight(source, self.stage_targets, 1)
        (source / '.asfg').rmdir()
        self.admin_preflight(source, self.stage_targets, 0)
        metadata = source / 'metadata/distribution.json'
        descriptor = json.loads(metadata.read_bytes())
        descriptor['canonical_repository'] = 'https://github.com/example/client'
        metadata.write_text(json.dumps(descriptor))
        self.admin_preflight(source, self.stage_targets, 1)

    def test_admin_grants_no_git_operations_or_application_implementation(self):
        self.init()
        admin = {'role_id': 'ASFG-ADMIN', 'workflow': 'admin', 'targets': ['asfg/docs/usage.md', 'app.js']}
        self.assertEqual(self.hook(self.payload(['asfg/docs/usage.md']), context=admin), {})
        for payload in (self.payload(['app.js']),
                        *({'tool_name': 'Bash', 'cwd': str(self.root), 'tool_input': {'command': command}}
                          for command in ('git commit -am maintenance', 'git push', 'git add -A'))):
            with self.subTest(payload=payload['tool_input']):
                decision_out = self.hook(payload, context=admin)
                self.assertEqual(decision_out['hookSpecificOutput']['permissionDecision'], 'deny')
        allowed, _, application = self.check('ASFG-09', ['app.js'])
        self.assertEqual((allowed, application), (True, ['app.js']))
        self.run_cli('check-write', '--context', json.dumps({'role_id': 'ASFG-09'}), '--path', 'app.js', expect=1)

    def test_unknown_stale_or_tool_supplied_identity_never_grants_writes(self):
        self.init()
        payload = dict(self.payload(['docs/asfg/05-high-level-design-and-architecture/03-proposal.md']), session_id='actual')
        payload['tool_input']['role_id'] = 'ASFG-05'
        for context in ({}, {'role_id': 'ASFG-05', 'session_id': 'other'}, {'role_id': 'unknown', 'session_id': 'actual'}):
            with patch.dict(os.environ, ASFG_WRITE_CONTEXT=json.dumps(context)):
                self.assertFalse(decision(self.root, payload)[0])
        self.assertFalse(self.check(None, ['docs/shared/a.md'])[0])
        self.assertFalse(self.check('ASFG-05', ['docs/asfg/02-purpose/a.md'], workflow='admin', targets=['docs/asfg/02-purpose/a.md'])[0])

    def test_cli_preflight_reports_handoff_and_preserves_state(self):
        self.init()
        before = portable.snapshot(self.root)
        ctx = json.dumps({'role_id': 'ASFG-05'})
        self.run_cli('check-write', '--context', ctx, '--path', 'docs/asfg/05-high-level-design-and-architecture/03-proposal.md')
        result = self.run_cli('check-write', '--context', ctx, '--path', 'docs/asfg/02-purpose/README.md', expect=1)
        self.assertIn('handoff', result.stdout)
        self.assertEqual(portable.snapshot(self.root), before)

    @unittest.skipUnless(__import__('shutil').which('openspec'), 'OpenSpec CLI not installed')
    def test_native_openspec_artifacts_validate_after_ownership_preflight(self):
        # This fixture initializes its own store; never changes the real project or global config.
        self.root = self.root.resolve()
        home = self.root.parent / 'openspec-home'
        home.mkdir()
        env = dict(os.environ, HOME=str(home), XDG_CONFIG_HOME=str(home / 'config'),
                   OPENSPEC_TELEMETRY='0', DO_NOT_TRACK='1')
        def native(*args):
            result = subprocess.run(['openspec', *args], cwd=self.root, env=env,
                                    text=True, capture_output=True, timeout=20)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            return json.loads(result.stdout) if '--json' in args else result.stdout
        native('init', '--tools', 'none', '--no-animation')
        change = native('new', 'change', 'ownership-fixture', '--json')
        change_dir = __import__('pathlib').Path(change['change']['path'])
        artifacts = {
            'proposal': ('proposal.md', '# Proposal\n\n## Why\nPrevent accidental cross-owner edits.\n\n## What Changes\nAdd role write checks.\n\n## Capabilities\n### New Capabilities\n- `write-ownership`: Check acting-role destinations.\n\n### Modified Capabilities\nNone.\n\n## Impact\nAgent documentation workflows.\n'),
            'specs': ('specs/write-ownership/spec.md', '## ADDED Requirements\n\n### Requirement: Own documentation writes\nThe system SHALL deny cross-owner documentation writes.\n\n#### Scenario: Architecture proposes a Purpose edit\n- **WHEN** Architecture targets Purpose documentation\n- **THEN** the check denies the write and requests a handoff\n'),
            'design': ('design.md', '## Context\nAgents share project knowledge.\n\n## Goals / Non-Goals\nPrevent accidental writes; no security boundary.\n\n## Decisions\nUse catalogue ownership.\n\n## Risks / Trade-offs\nIdentity is declared, not authenticated.\n'),
            'tasks': ('tasks.md', '## 1. Ownership checks\n\n- [ ] 1.1 Check ownership before documentation writes.\n'),
        }
        for artifact, (relative, content) in artifacts.items():
            instructions = native('instructions', artifact, '--change', 'ownership-fixture', '--json')
            # Store is derived from native output, not assumed in the policy.
            planning = __import__('pathlib').Path(instructions['planningHome']['changesDir']).parent
            target = change_dir / relative
            if artifact != 'specs':
                self.assertEqual(str(target), instructions['resolvedOutputPath'])
            paths = [str(target)]
            self.assertTrue(self.check('ASFG-08', paths, workflow='openspec',
                                       openspec_store=str(planning), targets=paths)[0])
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content)
        result = native('validate', 'ownership-fixture', '--type', 'change', '--strict', '--json')
        self.assertTrue(result)
