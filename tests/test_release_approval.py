"""V17-01: publication requires the owner's decision on the exact candidate.

Runs the real guard against a disposable Git repository and an in-memory
GitHub. Nothing here contacts GitHub or publishes anything.
"""
import copy
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts import release_guard as g

SOURCE = Path(__file__).resolve().parents[1]
TAG = 'v9.9.9'


class FakeGitHub:
    """Only the endpoints the guard uses; records every write."""

    def __init__(self, commit):
        self.commit, self.release, self.files, self.writes = commit, None, {}, []
        self.main = commit
        self.after_draft_download = None
        owner = {'login': 'S-Pillow', 'type': 'User'}
        self.environment = {'name': 'release', 'protection_rules': [
            {'type': 'required_reviewers', 'reviewers': [{'type': 'User', 'reviewer': owner}]}]}
        self.run = {'id': 77, 'path': '.github/workflows/release.yml', 'head_sha': commit, 'event': 'push', 'run_attempt': 1}
        self.approvals = [{'state': 'approved', 'comment': '', 'user': owner, 'environments': [{'name': 'release'}]}]

    def api(self, path, method='GET', data=None, absent_ok=False):
        if method != 'GET':
            self.writes.append((method, path))
        if path.startswith('git/ref/'):
            return {'object': {'type': 'commit', 'sha': self.main if path == 'git/ref/heads/main' else self.commit}}
        if path.startswith('releases/tags/') or path.startswith('releases?'):
            return None if 'tags' in path else []
        if path == 'environments/release':
            return copy.deepcopy(self.environment)
        if path == 'actions/runs/77':
            return dict(self.run)
        if path == 'actions/runs/77/approvals':
            return copy.deepcopy(self.approvals)
        if (method, path) == ('POST', 'releases'):
            self.release = {'id': 5, 'published_at': None, 'html_url': 'https://example.invalid/r', **data}
        elif (method, path) == ('PATCH', 'releases/5'):
            self.release.update(data, published_at='2026-01-01T00:00:00Z')
        elif path != 'releases/5':
            raise AssertionError('Unexpected API call: ' + method + ' ' + path)
        return {**self.release, 'assets': [{'id': i, 'name': n, 'size': len(b), 'browser_download_url': 'x'}
                                           for i, (n, b) in enumerate(sorted(self.files.items()))]}

    def gh(self, *args):
        if args[:2] == ('release', 'upload'):
            self.writes.append(('UPLOAD', args[2]))
            self.files = {Path(p).name: Path(p).read_bytes() for p in args[3:]}
        else:
            for name, data in self.files.items():
                (Path(args[args.index('--dir') + 1]) / name).write_bytes(data)
            if self.after_draft_download is not None and self.release['draft']:
                callback, self.after_draft_download = self.after_draft_download, None
                callback()


def run_git(root, *args):
    return subprocess.run(['git', '-C', str(root), *args], check=True, capture_output=True, text=True).stdout.strip()


@unittest.skipUnless((SOURCE / '.git').exists(), 'Requires the Praxis Git checkout')
class ReleaseApprovalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = Path(tempfile.mkdtemp(prefix='praxis-release-'))
        cls.repo = cls.temp / 'repo'
        cls.repo.mkdir()
        run_git(cls.repo, 'init', '-q')
        for key, value in (('core.autocrlf', 'false'), ('user.name', 'Fixture'), ('user.email', 'fixture@example.invalid'),
                           ('commit.gpgsign', 'false'), ('tag.gpgsign', 'false')):
            run_git(cls.repo, 'config', key, value)
        run_git(cls.repo, 'fetch', '-q', '--depth', '1', str(SOURCE), 'HEAD')
        run_git(cls.repo, 'checkout', '-q', '--detach', 'FETCH_HEAD')
        current = json.loads((cls.repo / '.claude-plugin/plugin.json').read_text(encoding='utf-8'))['version']
        for name in ('.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', '.cursor-plugin/plugin.json'):
            path = cls.repo / name
            path.write_bytes(path.read_bytes().replace(f'"version": "{current}"'.encode(), b'"version": "9.9.9"'))
        (cls.repo / 'docs/releases/9.9.9.md').write_bytes(b'# Fixture release\n')
        run_git(cls.repo, 'add', '-A')
        run_git(cls.repo, 'commit', '-q', '-m', 'fixture')
        run_git(cls.repo, 'tag', TAG)
        cls.commit = run_git(cls.repo, 'rev-parse', 'HEAD')
        cls.tree = run_git(cls.repo, 'rev-parse', 'HEAD^{tree}')

    @classmethod
    def tearDownClass(cls):
        def writable(func, path, _):
            os.chmod(path, 0o700)
            func(path)
        shutil.rmtree(cls.temp, onerror=writable)

    def setUp(self):
        self.work = Path(tempfile.mkdtemp(dir=self.temp))
        self.github = FakeGitHub(self.commit)
        self.linux, self.windows = self.work / 'linux', self.work / 'windows'
        for folder in (self.linux, self.windows):
            self.build(folder)
        for patcher in (patch.object(g, 'ROOT', self.repo), patch.object(g, 'api', self.github.api),
                        patch.object(g, 'gh', self.github.gh),
                        patch.dict(os.environ, {'GITHUB_REPOSITORY': g.REPO, 'GITHUB_RUN_ID': '77', 'GITHUB_RUN_ATTEMPT': '1'})):
            patcher.start()
            self.addCleanup(patcher.stop)
        for name in ('GITHUB_STEP_SUMMARY', 'GITHUB_OUTPUT'):
            os.environ.pop(name, None)

    def build(self, folder, payload=b'package'):
        folder.mkdir(exist_ok=True)
        identity = {'plugin_version': '9.9.9', 'source_release': TAG, 'source_commit': self.commit,
                    'source_git_tree_sha1': self.tree, 'package_state': 'tag-bound (publication not asserted)'}
        for name in g.names(TAG) - {'SHA256SUMS.txt'}:
            (folder / name).write_bytes(json.dumps(identity).encode() if name.endswith('.json') else payload + name.encode())
        rows = [g.digest(folder / n) + '  ' + n for n in sorted(g.names(TAG) - {'SHA256SUMS.txt'})]
        (folder / 'SHA256SUMS.txt').write_bytes(('\n'.join(rows) + '\n').encode())

    def publish(self, identity=None):
        identity = identity or g.candidate(TAG, self.linux, self.windows)[1]
        g.publish(TAG, self.linux, self.windows, self.work / 'receipt', identity)

    def denied(self, message, **kwargs):
        with self.assertRaisesRegex(ValueError, message):
            self.publish(**kwargs)
        self.assertEqual(self.github.writes, [], 'a denied release wrote to GitHub')
        self.assertFalse((self.work / 'receipt').exists())

    def test_approved_candidate_publishes_once_with_a_bound_receipt(self):
        summary = self.work / 'summary.md'
        with patch.dict(os.environ, {'GITHUB_STEP_SUMMARY': str(summary)}):
            identity = g.describe_candidate(TAG, self.linux, self.windows)
        self.assertEqual(self.github.writes, [], 'describing a candidate must be read-only')
        shown = summary.read_text(encoding='utf-8')
        for value in (identity, self.commit, self.tree, *g.inventory(self.linux).values()):
            self.assertIn(value, shown)
        self.publish(identity)
        self.assertEqual(self.github.writes, [('POST', 'releases'), ('UPLOAD', TAG), ('PATCH', 'releases/5')])
        self.assertFalse(self.github.release['draft'])
        receipt = json.loads((self.work / 'receipt/release-receipt.json').read_text(encoding='utf-8'))
        self.assertEqual(receipt['status'], 'published_verified')
        self.assertIs(receipt['publication_boundary_revalidated'], True)
        self.assertEqual(receipt['approval']['approved_by'], ['S-Pillow'])
        self.assertEqual((receipt['approved_candidate'], receipt['source_commit']), (identity, self.commit))

    def test_missing_or_weakened_gate_stops_before_any_write(self):
        self.github.environment = None
        self.denied('not configured')
        self.github.environment = {'name': 'release', 'protection_rules': [{'type': 'wait_timer', 'wait_timer': 5}]}
        self.denied('no required reviewer')
        self.github.environment = {'name': 'release', 'protection_rules': [{'type': 'required_reviewers', 'reviewers': [
            {'type': 'User', 'reviewer': {'login': 'S-Pillow'}}, {'type': 'User', 'reviewer': {'login': 'helper'}}]}]}
        self.denied('differ from the approved')

    def test_missing_rejected_or_foreign_approval(self):
        approved = self.github.approvals[0]
        self.github.approvals = []  # for example, an administrator bypassed the prompt
        self.denied('No recorded approval')
        self.github.approvals = [{**approved, 'environments': [{'name': 'staging'}]}]
        self.denied('No recorded approval')
        self.github.approvals = [approved, {**approved, 'state': 'rejected'}]
        self.denied('was not approved')
        self.github.approvals = [{**approved, 'user': {'login': 'helper', 'type': 'User'}}]
        self.denied('cannot approve')
        self.github.approvals = [{**approved, 'user': {'login': 'S-Pillow', 'type': 'Bot'}}]
        self.denied('cannot approve')

    def test_stale_approval_and_alternate_routes(self):
        with patch.dict(os.environ, {'GITHUB_RUN_ATTEMPT': '2'}):
            self.denied('re-run cannot reuse')
        with patch.dict(os.environ, {'GITHUB_RUN_ID': ''}):
            self.denied('inside the release workflow')
        self.github.run['run_attempt'] = 2
        self.denied('Remote run attempt changed')
        self.github.run['run_attempt'] = 1
        self.github.run['head_sha'] = '0' * 40
        self.denied('different commit')
        self.github.run.update(head_sha=self.commit, path='.github/workflows/other.yml')
        self.denied('Not the release workflow')
        self.github.run.update(path=g.WORKFLOW, event='schedule')
        self.denied('Unsupported release trigger')

    def test_changed_artifact_or_policy_after_approval(self):
        identity = g.candidate(TAG, self.linux, self.windows)[1]
        for folder in (self.linux, self.windows):
            self.build(folder, payload=b'swapped')
        self.denied('differ from the approved candidate', identity=identity)
        for folder in (self.linux, self.windows):
            self.build(folder)
        real = g.git
        with patch.object(g, 'git', lambda *a: 'f' * 40 if a[-1] == 'HEAD:' + g.WORKFLOW else real(*a)):
            self.denied('differ from the approved candidate', identity=identity)

    def test_changed_revision_after_approval(self):
        identity = g.candidate(TAG, self.linux, self.windows)[1]
        self.github.commit = '1' * 40  # tag or main moved while waiting
        self.denied('exact source commit', identity=identity)


    def blocked_after_draft(self, callback, message):
        self.github.after_draft_download = callback
        with self.assertRaisesRegex(ValueError, message):
            self.publish()
        self.assertEqual(self.github.writes, [('POST', 'releases'), ('UPLOAD', TAG)])
        self.assertTrue(self.github.release['draft'])
        receipt = json.loads((self.work / 'receipt/release-receipt.json').read_text(encoding='utf-8'))
        self.assertEqual(receipt['status'], 'publication_boundary_blocked')
        self.assertRegex(receipt['boundary_error'], message)
        self.assertNotIn('publication_boundary_revalidated', receipt)

    def test_main_moves_after_draft_readback(self):
        self.blocked_after_draft(lambda: setattr(self.github, 'main', '2'*40),
                                 'Main changed before publication')

    def test_tag_moves_after_draft_readback(self):
        self.blocked_after_draft(lambda: setattr(self.github, 'commit', '3'*40),
                                 'exact source commit')

    def test_environment_removed_after_draft_readback(self):
        self.blocked_after_draft(lambda: setattr(self.github, 'environment', None),
                                 'not configured')

    def test_approval_removed_after_draft_readback(self):
        self.blocked_after_draft(lambda: self.github.approvals.clear(),
                                 'No recorded approval')

    def test_approval_changed_after_draft_readback(self):
        self.blocked_after_draft(lambda: self.github.approvals[0].update(comment='changed'),
                                 'Recorded approval changed')

    def test_remote_attempt_changed_after_draft_readback(self):
        self.blocked_after_draft(lambda: self.github.run.update(run_attempt=2),
                                 'Remote run attempt changed')

    def test_candidate_changed_after_draft_readback(self):
        def change():
            for folder in (self.linux, self.windows):
                self.build(folder, payload=b'changed after draft')
        self.blocked_after_draft(change, 'Artifacts or release policy changed')

    def test_draft_changed_after_readback(self):
        self.blocked_after_draft(lambda: self.github.release.update(body='changed'),
                                 'Verified draft or asset identity changed')

    def test_asset_inventory_changed_after_readback(self):
        self.blocked_after_draft(lambda: self.github.files.update(extra=b'new asset'),
                                 'Verified draft or asset identity changed')


class WorkflowBoundaryTests(unittest.TestCase):
    def test_only_the_gated_publish_job_can_write(self):
        for path in sorted((SOURCE / '.github/workflows').glob('*.yml')):
            text = path.read_text(encoding='utf-8')
            writes = re.findall(r'(?m)^\s+([\w-]+): write\s*$', text)
            with self.subTest(workflow=path.name):
                self.assertNotIn('write-all', text)
                self.assertRegex(text, r'(?m)^\s*permissions:')
                self.assertEqual(writes, ['contents'] if path.name == 'release.yml' else [])
        text = (SOURCE / g.WORKFLOW).read_text(encoding='utf-8')
        jobs = dict(re.findall(r'(?ms)^  (\w+):\n(.*?)(?=^  \w+:\n|^  #|\Z)', text.split('\njobs:\n')[1]))
        self.assertEqual(set(jobs), {'validate', 'samples', 'candidate', 'publish'})
        self.assertIn('contents: write', jobs['publish'])
        self.assertIn('environment: ' + g.APPROVAL_ENVIRONMENT, jobs['publish'])
        self.assertIn('needs: [validate, candidate]', jobs['publish'])
        self.assertIn('--approved-candidate', jobs['publish'])
        self.assertIn('needs: [validate, samples]', jobs['candidate'])
        self.assertIn('uses: ./.github/workflows/sample-tests.yml', jobs['samples'])
        self.assertIn("ref: ${{ format('refs/tags/{0}'", jobs['samples'])
        for job in ('validate', 'samples', 'candidate'):
            self.assertNotIn('environment:', jobs[job])
            self.assertNotIn('release_guard.py publish', jobs[job])

    def test_every_sample_suite_runs_before_a_release(self):
        text = (SOURCE / '.github/workflows/sample-tests.yml').read_text(encoding='utf-8')
        listed = set(re.search(r'(?m)^\s+suite: \[(.+)\]$', text).group(1).split(', '))
        listed |= set(re.findall(r'tests/creative-toolbox/([\w.-]+)\.test\.mjs', text))
        suites = {p.name.removesuffix('.test.mjs') for p in (SOURCE / 'tests/creative-toolbox').glob('*.test.mjs')}
        self.assertEqual(listed, suites)
        self.assertIn('engine: [chromium, firefox]', text)


if __name__ == '__main__':
    unittest.main()
