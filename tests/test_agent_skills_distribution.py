"""Qualification for standalone Agent Skills and Copilot plugin archives."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from scripts import package_agent_skills as p

ROOT = Path(__file__).resolve().parents[1]


class AgentSkillsDistribution(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            top = Path(p.core.git(ROOT, 'rev-parse', '--show-toplevel').decode().strip()).resolve()
        except subprocess.CalledProcessError:
            raise unittest.SkipTest('Requires committed Praxis source')
        if top != ROOT:
            raise unittest.SkipTest('Requires committed Praxis source')
        cls.identity, cls.assets = p.build(ROOT, 'HEAD')
        _, _, cls.source = p.core.snapshot(ROOT, 'HEAD')

    def layouts(self):
        for name, data in self.assets.items():
            if name.endswith('.zip'):
                prefix = 'praxis/skills/praxis/' if 'Plugin' in name else 'praxis/'
                yield name, p.core.read_zip(data), prefix

    def test_complete_source_and_single_entry(self):
        for name, files, prefix in self.layouts():
            with self.subTest(name=name):
                source = prefix + 'references/release/'
                self.assertEqual({k[len(source):]: v for k, v in files.items() if k.startswith(source)}, self.source)
                self.assertEqual(json.loads(files[prefix + 'references/PACKAGE-IDENTITY.json']), self.identity)
                self.assertEqual({k for k in files if k.endswith('/SKILL.md') and not k.startswith(source)}, {prefix + 'SKILL.md'})
                self.assertIn(b'Discovery, installation or automatic loading is not activation', files[prefix + 'SKILL.md'])
                self.assertNotIn(b'@COMMIT@', files[prefix + 'SKILL.md'])
                self.assertEqual(b'disable-model-invocation: true' in files[prefix + 'SKILL.md'], 'Copilot' in name)
                if 'Plugin' in name:
                    manifest = json.loads(files['praxis/plugin.json'])
                    self.assertEqual(manifest['$schema'], 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json')
                    self.assertEqual(manifest['name'], 'praxis')
                    self.assertEqual(manifest['version'], self.identity['plugin_version'])
                    self.assertNotIn('praxis/mcp.json', files)
                    self.assertNotIn('praxis/hooks.json', files)

    def test_nested_skills_do_not_start_unasked(self):
        """Codex also finds the bundled source skills, so each needs its own explicit-only policy."""
        for name, files, prefix in self.layouts():
            nested = [k for k in files if k.startswith(prefix + 'references/release/skills/') and k.endswith('/SKILL.md')]
            self.assertEqual(len(nested), 6)
            for skill in nested + [prefix + 'SKILL.md']:
                with self.subTest(name=name, skill=skill):
                    policy = files[skill.removesuffix('SKILL.md') + 'agents/openai.yaml']
                    self.assertIn(b'allow_implicit_invocation: false', policy)

    def test_reproducible_and_candidate_labeled(self):
        _, again = p.build(ROOT, self.identity['source_commit'])
        self.assertEqual(self.assets, again)
        for name, data in self.assets.items():
            if name.endswith('.zip'):
                self.assertIn('-candidate-' + self.identity['source_commit'][:12], name)
                self.assertIn(p.core.digest(data) + '  ' + name, self.assets['SHA256SUMS.txt'].decode())

    def test_actual_lookup_from_all_extracted_roots(self):
        results = []
        for name, files, prefix in self.layouts():
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                for path, data in files.items():
                    target = root / path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(data)
                checkout = root / prefix / 'references/release'
                result = subprocess.run([sys.executable, str(checkout / 'scripts/praxis_context.py'), '--task', 'ui-build', '--chapter', '14', '--request', 'Build a financial dashboard with clear data tables', '--platform', 'web'], cwd=checkout, capture_output=True, check=True, timeout=90)
                payload = json.loads(result.stdout)
                self.assertEqual(payload['framework_version'], '8.12')
                specialist = payload['specialists'][0]
                self.assertEqual(specialist['lookup_status'], 'completed')
                ids = [x['catalog_id'] for x in specialist['lookup']['references']]
                self.assertTrue(0 < len(ids) <= 3)
                results.append(ids)
        self.assertEqual(len(results), 3)
        self.assertTrue(all(r == results[0] for r in results))
        print('Packaged lookup (all Agent Skill roots):', results[0])


if __name__ == '__main__':
    unittest.main()
