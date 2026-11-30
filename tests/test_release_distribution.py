"""Exact-tag distribution checks using tags only in a disposable local clone."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from scripts import package_distributions as dist
from scripts import package_agent_skills as agents
from scripts import package_plugins as core
from scripts import package_vscode as vscode

ROOT = Path(__file__).resolve().parents[1]


class ReleaseDistribution(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name) / 'repo'
        subprocess.run(['git', 'clone', '--shared', '--no-checkout', '--quiet',
                        str(ROOT), str(cls.root)], check=True, capture_output=True)
        cls.commit, cls.tree, cls.source = core.snapshot(cls.root, 'HEAD')
        cls.tag = 'v' + core.source_version(cls.source, require_cursor=True)
        core.git(cls.root, 'tag', '-f', cls.tag, cls.commit)
        cls.identity, cls.outputs = dist.build(cls.root, cls.tag, release=True)
        cls.stage = {p.removeprefix('vscode-stage/'): b for p, b in cls.outputs.items()
                     if p.startswith('vscode-stage/')}

    def test_release_identity_names_and_payloads(self):
        self.assertEqual(self.identity['source_commit'], self.commit)
        self.assertEqual(self.identity['source_git_tree_sha1'], self.tree)
        self.assertEqual(self.identity['source_release'], self.tag)
        self.assertEqual(self.identity['package_state'], 'tag-bound (publication not asserted)')
        for label, suffix, prefix in [('Claude', '.plugin', ''), ('Cursor_Plugin', '.zip', ''),
                                      ('OpenAI_Plugin', '.zip', core.PREFIX), ('Copilot_Plugin', '.zip', core.PREFIX),
                                      ('Agent_Skill', '.zip', 'praxis/references/release/'),
                                      ('Copilot_Skill', '.zip', 'praxis/references/release/')]:
            with self.subTest(label=label):
                files = core.read_zip(self.outputs['Praxis_' + label + '_' + self.tag + suffix])
                self.assertEqual({p[len(prefix):]: b for p, b in files.items() if p.startswith(prefix)}, self.source)
                if prefix:
                    meta = json.loads(files[prefix.removesuffix('release/') + 'PACKAGE-IDENTITY.json'])
                    for key in ('source_commit', 'source_git_tree_sha1', 'source_files',
                                'plugin_version', 'source_release', 'package_state'):
                        self.assertEqual(meta[key], self.identity[key])
        meta = json.loads(self.stage[vscode.IDENTITY])
        self.assertEqual(meta['source_release'], self.tag)
        self.assertEqual(meta['package_state'], self.identity['package_state'])
        vscode.validate_stage(self.stage, self.source, meta)
        self.assertIn(self.identity['package_state'].encode(), self.stage['README.md'])

    def test_repeat_build(self):
        self.assertEqual(dist.build(self.root, 'refs/tags/' + self.tag, release=True), (self.identity, self.outputs))

    def test_invalid_refs_and_candidate_default(self):
        core.git(self.root, 'tag', '-f', 'v0.0.0', self.commit)
        for builder in (dist.build, agents.build, vscode.stage):
            for ref in (self.commit, 'HEAD', 'v0.0.0'):
                with self.subTest(builder=builder.__module__, ref=ref), self.assertRaisesRegex(ValueError, 'exact matching version tag'):
                    builder(self.root, ref, release=True)
            with self.assertRaises(subprocess.CalledProcessError):
                builder(self.root, 'refs/tags/missing-praxis-tag', release=True)
        candidate, _ = dist.build(self.root, self.tag)
        self.assertEqual(candidate['package_state'], 'candidate')
        self.assertIsNone(candidate['source_release'])

    def test_final_asset_index_and_wrong_vsix(self):
        # Synthetic VSIX exercises payload validation, not official VSCE provenance.
        trial = vscode.local_test_vsix(self.stage)
        identity, final = dist.build(self.root, self.tag, release=True, vsix=trial)
        self.assertEqual(identity, self.identity)
        self.assertEqual(final['Praxis_ForgeForward_' + self.tag + '.vsix'], trial)
        self.assertEqual(len(final), 9)
        self.assertFalse(any(p.startswith('vscode-stage/') for p in final))
        rows = dict((p, h) for h, p in (line.split('  ', 1) for line in
                    final['SHA256SUMS.txt'].decode().splitlines() if not line.startswith('#')))
        self.assertEqual(rows, {p: core.digest(b) for p, b in final.items() if p != 'SHA256SUMS.txt'})
        _, candidate = vscode.stage(self.root, self.commit)
        with self.assertRaises(ValueError):
            dist.build(self.root, self.tag, release=True, vsix=vscode.local_test_vsix(candidate))
        with self.assertRaisesRegex(ValueError, 'release mode'):
            dist.build(self.root, self.tag, vsix=trial)

    @unittest.skipUnless(shutil.which('node'), 'Node required for tag-bound runtime regression')
    def test_tag_bound_native_runtime(self):
        stage = Path(self.temp.name) / 'stage'
        for p, b in self.stage.items():
            target = stage / p
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(b)
        result = subprocess.run(['node', '--test', str(ROOT / 'tests/vscode/runtime.test.cjs')],
                                env=dict(os.environ, PRAXIS_TEST_STAGE=str(stage)),
                                capture_output=True, text=True, timeout=90)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        print('Tag-bound VS Code runtime suite:', result.stdout.split('# pass ')[-1].splitlines()[0], 'passed')
