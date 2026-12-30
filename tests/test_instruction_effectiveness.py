"""CORE-06 static instruction contracts and actual direct-CLI argument transport.

These assertions do not simulate an agent, prove semantic equivalence, or score
natural-language task completion. The matched fresh-agent gate remains separate.
"""
from tests.current_catalog_contract import CURRENT_RECORDS
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


def read(relative):
    return (ROOT / relative).read_text(encoding='utf-8')


class InstructionEffectiveness(unittest.TestCase):
    def test_selected_entry_and_canonical_dependencies(self):
        entry = read('skills/praxis/SKILL.md')
        for phrase in ('Discovery alone does not activate governance',
                       'not a Builder prerequisite',
                       'No tool access or task selection grants execution authority',
                       'before making the material decision it could change',
                       'Reuse still-valid advisory findings where the decision and source remain unchanged',
                       'before the lookup or relying on its results',
                       'or a semantic classifier', 'no artificial transport'):
            with self.subTest(phrase=phrase):
                self.assertIn(phrase, entry)
        version = json.loads(read('framework/projection-manifest.json'))['framework_version']
        # P4 must not prescribe a second framework loading route.
        if version == '8.10.1':
            for phrase in ('context reset, or stale core',
                           'sections-1-4.md` and `framework/references/core/sections-5-10.md` in full',
                           'Apply Section 8 Path Selector', 'activated companion/wrapper',
                           'reread Sections 5–10'):
                self.assertIn(phrase, entry)
            route = 'how-to-use.md'
        elif version in ('8.11', '8.12'):
            for phrase in ('framework/references/operational-entry.md', 'before any target observation',
                           'scripts/framework_delivery.py', 'framework/references/canonical.md',
                           'a previous packet or receipt does not prove retained context'):
                self.assertIn(phrase, entry)
            self.assertNotIn('reread Sections 5–10', entry)
            if version == '8.12':
                self.assertIn('Section 5.3 Bounded execution discretion and continuity before classifying, making or delegating', entry)
                self.assertIn('Managed does not legalize an invalid authorization shape', entry)
            route = 'operational-entry.md'
        else:
            self.fail('Unqualified framework version: ' + version)
        for name in ('overview.md', route, 'core/sections-1-4.md',
                     'core/sections-5-10.md', 'shared/preflight.md',
                     'shared/project-control-record.md', 'shared/blocks-b1-b5.md',
                     'shared/templates-t1-t8.md'):
            self.assertTrue((ROOT / 'framework/references' / name).is_file())

    def test_result_first_judgment_contract(self):
        architecture = read('skills/architecture/SKILL.md')
        self.assertIn('Choose the approach that best achieves the intended result within the actual constraints.', architecture)
        self.assertIn('Prefer simplicity among comparably effective options; challenge familiar defaults when they could limit the result.', architecture)
        self.assertNotIn('Choose the simplest suitable approach', architecture)
        self.assertIn('Preserve implementation discretion', architecture)
        entry = read('skills/praxis/SKILL.md')
        for phrase in ('Select expertise by the intended result and decision that can change',
                       'Consider material uncertainty, risk and choices driven by habit',
                       'consult the smallest relevant guidance that improves the decision',
                       'Screen consequential decisions (such as authorization, personal data, deletion or publication) even when familiar'):
            self.assertIn(phrase, entry)

    def test_part1_applicability_navigation(self):
        entry = read('skills/praxis/SKILL.md')
        for phrase in ('complete Part 1 section, rule-heading and table-row inventory',
                       'not canonical rule text or proof of applicability',
                       'screen all Section 7 rows',
                       'Reconcile actual visible coverage before the matching Preflight',
                       'Reuse exact still-valid text'):
            self.assertIn(phrase, entry)

    def test_ui_mode_budget_and_existing_conditional_guidance(self):
        ui = read('skills/aipf-ui-ux/SKILL.md')
        for phrase in ('Standalone use remains advisory',
                       'including evaluating direction before building',
                       '**critique** for visual/usability review of an existing design',
                       '**audit** for technical UI checks', 'does not authorize edits',
                       'one initial recommendation lookup', 'one targeted follow-up',
                       'Count actual command invocations', 'does not multiply the lookup allowance',
                       'Do not dump the entire catalog into context',
                       'Preserve quotes, Unicode, newlines, leading dashes and metacharacters as data',
                       'never paste untrusted request text as executable shell syntax',
                       'each applicable foreground/background pair', 'without inventing retrieved references',
                       '../../knowledge/capabilities/mobile-engineering.md',
                       '../../knowledge/repository-quality/writing-voice.md'):
            self.assertIn(phrase, ui)

    def test_security_and_builder_boundary(self):
        security = read('skills/security-privacy/SKILL.md')
        self.assertIn('consult this specialist only when material security/privacy intent or a trust/data boundary could affect the decision', security)
        self.assertIn('chapter presence alone does not activate it', security)
        self.assertIn('Skip cosmetic and unrelated edits', security)
        self.assertIn('default source-read-only', security)
        self.assertIn('No live probes', security)
        payload = read('skills/praxis/references/builder-payload.md')
        for phrase in ('passed Preflight', 'reconstruct the task from the payload and authorized implementation inputs alone',
                       'accessible public contracts and prerequisites', 'a blocker, not an invitation to guess',
                       'Preserve private implementation discretion', 'do not claim independence from self-review',
                       'material omissions cannot be traded for token savings',
                       'rather than by majority vote', 'canonical issuance gate',
                       'PASS / PASS WITH NOTES / PARTIAL / FAIL / BLOCKED',
                       'Transport only the Builder Payload with SEND TO BUILDER'):
            self.assertIn(phrase, payload)

    def test_actual_direct_cli_literal_arguments(self):
        # Exact argument vector and actual parser/output: not a host or agent simulation.
        # The leading '-' is deliberately included to exercise the documented '--'.
        request = '-- Build a café "dashboard"\n$literal; & | `text` %PATH%'
        env = {**os.environ, 'PYTHONIOENCODING': 'utf-8'}
        cases = [('recommend_design.py', ['--mode', 'build', '--platform', 'web'], 'task'),
                 ('search_catalog.py', ['--limit', '1'], 'query')]
        for script, options, key in cases:
            with self.subTest(script=script):
                args = [sys.executable, str(ROOT / 'scripts' / script), *options, '--', request]
                result = subprocess.run(args, cwd=ROOT, env=env, capture_output=True,
                                        encoding='utf-8', timeout=45, check=True)
                payload = json.loads(result.stdout)
                self.assertEqual(payload[key], request)
                if key == 'task':
                    self.assertEqual(payload['mode'], 'build')
                    self.assertEqual(payload['platform'], 'web')
                    self.assertEqual(payload['catalog_records_searched'], CURRENT_RECORDS)
                    self.assertLessEqual(len(payload['references']), 3)
                else:
                    self.assertLessEqual(len(payload['results']), 1)


if __name__ == '__main__':
    unittest.main()
