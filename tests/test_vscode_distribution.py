"""Marketplace extension candidate: static verification and real extracted lookup."""
from tests.current_catalog_contract import CURRENT_RECORDS
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from scripts import package_vscode as v
from scripts import package_plugins as core

ROOT = Path(__file__).resolve().parents[1]


class VSCodeDistribution(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            if Path(core.git(ROOT, 'rev-parse', '--show-toplevel').decode().strip()).resolve() != ROOT:
                raise unittest.SkipTest('Committed source checkout required')
        except subprocess.CalledProcessError:
            raise unittest.SkipTest('Committed source checkout required')
        cls.identity, cls.files = v.stage(ROOT, 'HEAD')
        cls.data = v.local_test_vsix(cls.files)
        cls.packaged = v.verify_vsix(cls.data, cls.files)

    def test_exact_snapshot_and_protected_core(self):
        _, _, source = core.snapshot(ROOT, 'HEAD')
        self.assertEqual({p[len(v.SOURCE):]: b for p, b in self.packaged.items() if p.startswith(v.SOURCE)}, source)
        self.assertEqual(self.identity['framework_version'], '8.12')
        self.assertEqual(len(self.identity['specialists']), 5)
        self.assertEqual(self.identity['catalog_unique_records'], CURRENT_RECORDS)
        self.assertEqual(self.identity['package_state'], 'candidate')
        self.assertIsNone(self.identity['source_release'])
        for p, sha in {'framework': '096a6a8cfb6f4bfcf554450cc1c942475ff90974',
                       'catalog': '0078d3edfe7d7a36011a46a98bc6a210816cd75b',
                       'knowledge': 'cf31815244adf39a330c4cd349bfbc9ea7f9704d',
                       'skills/specialists.json': 'd612f41ca025915060acba0aa34410288bdc01de'}.items():
            if p == 'catalog':
                from tests.test_plugin_packaging import assert_catalog_extension
                assert_catalog_extension(self, ROOT, 'HEAD')
            else:
                self.assertEqual(core.git(ROOT, 'rev-parse', 'HEAD:' + p).decode().strip(), sha)

    def test_explicit_only_manifest(self):
        manifest = json.loads(self.packaged['package.json'])
        self.assertEqual(manifest['publisher'], 'ForgeForward')
        self.assertEqual(manifest['contributes']['chatSkills'], [{'path': './skills/praxis/SKILL.md'}])
        self.assertEqual(manifest['main'], './native/extension.cjs')
        self.assertEqual(manifest['activationEvents'], ['onCommand:' + c for c in v.COMMANDS])
        self.assertNotIn('browser', manifest)
        self.assertIn(b'disable-model-invocation: true', self.packaged[v.PREFIX + 'SKILL.md'])

    def test_deterministic_rebuild(self):
        _, files = v.stage(ROOT, self.identity['source_commit'])
        self.assertEqual(v.local_test_vsix(files), self.data)

    def test_reject_missing_or_tampered_payload(self):
        entries = core.read_zip(self.data)
        path = 'extension/' + v.SOURCE + 'framework/projection-manifest.json'
        missing = dict(entries)
        del missing[path]
        with self.assertRaises(ValueError):
            v.verify_vsix(core.archive_bytes(missing), self.files)
        altered = dict(entries)
        altered[path] += b'\n'
        with self.assertRaises(ValueError):
            v.verify_vsix(core.archive_bytes(altered), self.files)
        manifest = json.loads(entries['extension/package.json'])
        manifest['main'] = './malicious.js'
        entries['extension/package.json'] = core.json_bytes(manifest)
        with self.assertRaises(ValueError):
            v.verify_vsix(core.archive_bytes(entries), self.files)

    def test_native_payload_negative_controls(self):
        for path in ('native/extension.cjs', 'native/runtime.cjs', 'native/snapshot-anchor.json'):
            with self.subTest(path=path):
                entries = core.read_zip(self.data)
                del entries['extension/' + path]
                with self.assertRaises(ValueError):
                    v.verify_vsix(core.archive_bytes(entries), self.files)
                entries = core.read_zip(self.data)
                entries['extension/' + path] += b' '
                with self.assertRaises(ValueError):
                    v.verify_vsix(core.archive_bytes(entries), self.files)

    def test_extracted_catalog_lookup(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for p, data in self.packaged.items():
                target = root / p
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            checkout = root / v.SOURCE
            result = subprocess.run([sys.executable, str(checkout / 'scripts/praxis_context.py'),
                '--task', 'ui-build', '--chapter', '14', '--request', 'Build a financial dashboard with clear data tables',
                '--platform', 'web'], cwd=checkout, capture_output=True, check=True, timeout=90)
            obj = json.loads(result.stdout)
            self.assertEqual(obj['framework_version'], '8.12')
            specialist = obj['specialists'][0]
            self.assertEqual(specialist['lookup_status'], 'completed')
            ids = [r['catalog_id'] for r in specialist['lookup']['references']]
            self.assertTrue(0 < len(ids) <= 3)
            print('VSIX extracted catalog lookup:', ids)


if __name__ == '__main__':
    unittest.main()
