"""P3c knowledge integrity and content controls, not an agent efficacy test."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QA = ROOT / 'skills/qa-engineering-quality'
SEC = ROOT / 'skills/security-privacy'


def read(path):
    return path.read_text(encoding='utf-8')


class ReviewAssurance(unittest.TestCase):
    def test_exact_card_ids_and_conditional_navigation(self):
        ids = []
        for p in (QA / 'references').glob('*.md'):
            ids += re.findall(r'^## (QA-D\d\d) —', read(p), re.M)
        self.assertEqual(sorted(ids), [f'QA-D{i:02d}' for i in range(1, 39)])
        guide = read(QA / 'references/diagnosis-regression.md')
        anchor = '#qa-d38--how-do-i-preserve-finding-and-evidence-continuity'
        self.assertEqual(guide.count(f'[QA-D38]({anchor})'), 2)
        self.assertEqual(read(QA / 'INDEX.md').count(anchor), 1)
        self.assertNotIn('QA-D38', read(QA / 'SKILL.md'))
        self.assertNotIn('QA-D38', read(SEC / 'SKILL.md'))
        self.assertEqual(read(SEC / 'references/assessment-remediation.md').count(anchor), 1)

    def test_continuity_content(self):
        card = read(QA / 'references/diagnosis-regression.md').split('## QA-D38 —', 1)[1]
        for expectation in (
            'no extra review for a harmless unrelated edit',
            'correlate by behavior and scope, and keep uncertain matches separate',
            'Risk acceptance does not establish corrected behavior or waive a hard prerequisite',
            'carry unaffected evidence forward only with a dependency rationale and retain standing required gates',
            'Preserve actual failures even if a later run is green',
            'explicitly authorized cumulative correction ceiling',
            'Retain attempts, elapsed start and applicable measured allowance across resets and handoffs',
            'Remaining capacity is not permission to keep trying',
            'falsifiable cause and the next discriminating authorized observation rather than speculative edits',
            'Separate historical PR differences from reviewer-initiated changes; retain actual prohibited writes even if reverted',
            'read-only access does not prove confidentiality, and self-review is not independent',
            'Direct execution needs no self-handoff',
            'confirmed authority/stop violation (including reverted forbidden write) is FAIL/reconciliation',
            'unreliable or stale state is BLOCKED/reconciliation',
            'confirmed required criterion failure is FAIL/correction when applicable',
            'only an explicitly assigned named available non-agent observer remains',
            'B2 row 7 permits PASS/observer check with pending evidence retained',
            'A missing executor-owned observation is not that case; interruption alone does not imply PARTIAL',
        ):
            with self.subTest(expectation=expectation):
                self.assertIn(expectation, card)

    def test_security_review_content_and_provenance(self):
        guide = read(SEC / 'references/assessment-remediation.md')
        sections = re.split(r'^## (SD\d+)\n', guide, flags=re.M)
        cards = dict(zip(sections[1::2], sections[2::2]))
        self.assertEqual(set(cards), {'SD33', 'SD34', 'SD35', 'SD36'})
        checks = {
            'SD33': ('actual enforcement boundary and downstream effect', 'bulk/export/background paths',
                     'Separate approved policy from inferred or unresolved intent', 'independently of whether a particular finding is proven'),
            'SD34': ('Confirmed for sufficiently established concrete failure; needs validation for plausible lead; rejected for refuted concern; hardening for optional improvement',
                     'strongest applicable guard', 'refute only the bounded concern', 'real decision point',
                     'Setup errors, fake guards or denial due to an unrelated invalid prerequisite are not proof', 'Distinguish source-confirmed behavior from runtime behavior'),
            'SD35': ('original meaningful failure and corrected result on the same criterion', 'allowed behavior unchanged',
                     'skips, expected failures and quarantine visible', 'A green aggregate cannot close an unresolved criterion', 'No repair or test is authorized by consultation'),
            'SD36': ('reviewed and excluded operations', 'residual gap and risk disposition separately',
                     'accepted risk is not a correction', 'No ship verdict, certification, credentials or disclosure permission', 'Self-review is not independent'),
        }
        for key, phrases in checks.items():
            for phrase in phrases:
                with self.subTest(card=key, phrase=phrase):
                    self.assertIn(phrase, cards[key])
            self.assertIn('SR-09', cards[key])
        register = read(SEC / 'SOURCES.md')
        self.assertEqual(re.findall(r'^- \*\*SR-(\d\d) —', register, re.M), [f'{i:02d}' for i in range(1, 10)])
        self.assertIn('AGPL-3.0 root license', register)
        self.assertIn('Cloudflare adaptation lineage (SR-06)', register)
        self.assertIn('No redistribution clearance, runtime or assurance claim', register)
        self.assertNotIn('QA-S34', read(QA / 'SOURCES.md'))


if __name__ == '__main__':
    unittest.main()
