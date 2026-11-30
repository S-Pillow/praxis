"""Candidate identity, version rejection and deterministic cross-host packaging."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from scripts import package_distributions as d
from scripts import package_plugins as core
from scripts import package_vscode as vscode

ROOT = Path(__file__).resolve().parents[1]


class ConsolidatedDistribution(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            top = Path(core.git(ROOT, 'rev-parse', '--show-toplevel').decode().strip()).resolve()
        except subprocess.CalledProcessError:
            raise unittest.SkipTest('Requires committed source checkout')
        if top != ROOT:
            raise unittest.SkipTest('Requires committed source checkout')
        cls.identity, cls.outputs = d.build(ROOT, 'HEAD')
        cls.commit, cls.tree, cls.source = core.snapshot(ROOT, 'HEAD')

    def archive(self, label):
        name = next(k for k in self.outputs if k.startswith('Praxis_' + label + '_v'))
        return core.read_zip(self.outputs[name])

    def test_six_archives_and_common_identity(self):
        self.assertEqual(sum(k.endswith(('.zip', '.plugin')) for k in self.outputs), 6)
        self.assertEqual(self.identity['source_commit'], self.commit)
        self.assertEqual(self.identity['source_git_tree_sha1'], self.tree)
        self.assertEqual(self.identity['plugin_version'], core.source_version(self.source, require_cursor=True))
        self.assertIsNone(self.identity['source_release'])
        self.assertEqual(self.identity['package_state'], 'candidate')
        self.assertEqual(self.archive('Claude'), self.source)
        self.assertEqual(self.archive('Cursor_Plugin'), self.source)
        for label, prefix in [('OpenAI_Plugin', core.PREFIX), ('Copilot_Plugin', core.PREFIX),
                              ('Agent_Skill', 'praxis/references/release/'),
                              ('Copilot_Skill', 'praxis/references/release/')]:
            files = self.archive(label)
            self.assertEqual({k[len(prefix):]: v for k, v in files.items() if k.startswith(prefix)}, self.source)
            meta = json.loads(files[prefix.removesuffix('release/') + 'PACKAGE-IDENTITY.json'])
            for key in ('source_commit', 'source_git_tree_sha1', 'source_files', 'plugin_version', 'source_release'):
                self.assertEqual(meta[key], self.identity[key])
        stage = {k.removeprefix('vscode-stage/'): v for k, v in self.outputs.items() if k.startswith('vscode-stage/')}
        vscode.validate_stage(stage, self.source, json.loads(stage[vscode.IDENTITY]))
        self.assertEqual(json.loads(stage['package.json'])['version'], self.identity['plugin_version'])

    def test_version_mismatch_rejected(self):
        for name in ('.claude-plugin/marketplace.json', '.cursor-plugin/plugin.json'):
            bad = dict(self.source)
            obj = json.loads(bad[name])
            if 'plugins' in obj:
                obj['plugins'][0]['version'] = '0.0.0'
            else:
                obj['version'] = '0.0.0'
            bad[name] = core.json_bytes(obj)
            with self.subTest(name=name), self.assertRaises(ValueError):
                core.source_version(bad, require_cursor=True)

    def test_deterministic_outputs_and_checksums(self):
        _, again = d.build(ROOT, self.commit)
        self.assertEqual(self.outputs, again)
        expected = {name: core.digest(data) for name, data in self.outputs.items() if name != 'SHA256SUMS.txt'}
        actual = dict((name, digest) for digest, name in (line.split('  ', 1) for line in self.outputs['SHA256SUMS.txt'].decode().splitlines() if not line.startswith('#')))
        self.assertEqual(expected, actual)

    def test_cursor_extracted_catalog_lookup(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, data in self.archive('Cursor_Plugin').items():
                target = root / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            result = subprocess.run([sys.executable, str(root / 'scripts/praxis_context.py'), '--task', 'ui-build', '--chapter', '14', '--request', 'Build a financial dashboard with clear data tables', '--platform', 'web'], cwd=root, capture_output=True, check=True, timeout=90)
            payload = json.loads(result.stdout)
            self.assertEqual(payload['framework_version'], '8.10.1')
            self.assertEqual(payload['specialists'][0]['lookup_status'], 'completed')
            self.assertTrue(0 < len(payload['specialists'][0]['lookup']['references']) <= 3)

    def test_ci_covers_both_distribution_suites(self):
        workflow = self.source['.github/workflows/catalog-validation.yml'].decode()
        self.assertIn('branches: [main, dev/plugin-distribution-v1.4.1]', workflow)
        self.assertEqual(workflow.count('node --test tests/cursor/validator.test.mjs'), 2)
        self.assertEqual(workflow.count('node --test tests/vscode/runtime.test.cjs'), 2)
        self.assertEqual(workflow.count('python -m unittest discover -s tests -v'), 2)
        self.assertEqual(workflow.count('contents: read'), 2)
        self.assertNotIn('contents: write', workflow)
        self.assertNotIn('continue-on-error:', workflow)
