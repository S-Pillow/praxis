"""P3d advisory resource integrity; not an agent behavior simulator."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCH = ROOT / 'skills/architecture'
RQ = ROOT / 'knowledge/repository-quality'


def read(path):
    return path.read_text(encoding='utf-8')


class DependencyContracts(unittest.TestCase):
    def test_architecture_cards_and_material_boundaries(self):
        ids = []
        for path in (ARCH / 'references').glob('*.md'):
            ids.extend(re.findall(r'^## (A\d\d)$', read(path), re.M))
        self.assertEqual(sorted(ids), [f'A{i:02}' for i in range(1, 34)])
        sections = re.split(r'^## (A\d\d)$', read(ARCH / 'references/modules-interfaces.md'), flags=re.M)
        cards = dict(zip(sections[1::2], sections[2::2]))
        self.assertEqual(set(cards), {'A07', 'A08', 'A09'})
        checks = {
            'A07': ('each approved requirement to the unit(s) implementing and verifying it', 'each proposed unit back to its authority', 'explicitly deferred and unresolved', 'unapproved work such as optional telemetry', 'no separate graph or handoff'),
            'A08': ('producer, actual consumer(s), public shape and behavior', 'exact version or compatible accepted baseline', 'when and where the consumer can access it', 'positive, negative and compatibility evidence', 'A proposed interface or a mock alone is not evidence', 'private implementation choices', 'current authorized payload', 'direct execution needs no synthetic handoff'),
            'A09': ('functional prerequisite from shared-file or shared-state write coordination', 'even if files differ', 'safe serial integration but have no functional dependency', 'dependency cycle or incompatible producers', 'stop the affected work', 'separate isolated component passes from combined acceptance', 'No mandatory parallelism, worktree, review panel or automatic merge'),
        }
        for card, phrases in checks.items():
            for field in ('Use when', 'Disqualifiers / stop', 'Alternatives and consequences', 'Implementation implications', 'Verification / revisit', 'Provenance', 'Maintenance'):
                self.assertIn(field, cards[card])
            for phrase in phrases:
                self.assertIn(phrase, cards[card], (card, phrase))
        self.assertNotIn('ORC-E', read(ARCH / 'SKILL.md'))

    def test_stale_current_and_historical_distinctions(self):
        ids = []
        for path in RQ.glob('*.md'):
            ids.extend(re.findall(r'^## (RQ-D\d\d) —', read(path), re.M))
        self.assertEqual(sorted(ids), [f'RQ-D{i:02}' for i in range(1, 10)])
        a = read(RQ / 'verification.md')
        b = read(RQ / 'repository-health.md')
        for phrase in ('Age alone is not evidence of staleness', 'accurate at its historical tag remains history', 'current implementation and applicable acceptance evidence establish closure', 'report uncertainty rather than infer closure', 'delete history automatically'):
            self.assertIn(phrase, a)
        for phrase in ('Superseding a document does not prove its dependent implementation has migrated', 'unresolved consumer still depends on it', 'stop affected work for reconciliation', 'correct only within current authority', 'No scheduled sweep, new status or automatic deletion'):
            self.assertIn(phrase, b)
        self.assertTrue((ROOT / 'skills/qa-engineering-quality/references/diagnosis-regression.md').is_file())
        self.assertIn('## QA-D38 — How do I preserve finding and evidence continuity?', read(ROOT / 'skills/qa-engineering-quality/references/diagnosis-regression.md'))

    def test_exact_dated_provenance(self):
        for path, expected in ((ARCH / 'SOURCES.md', ['02', '06', '07', '13']), (RQ / 'SOURCES.md', ['09', '10', '11'])):
            source = read(path)
            self.assertEqual(re.findall(r'^\| ORC-E(\d\d) \|', source, re.M), expected)
            self.assertEqual(source.count('fd5f1133e1f962c60483c53dd1470dfc71bd19ca'), len(expected) + 1)
            self.assertIn('No upstream code, text, schema, agent, runtime or dependency redistributed', source)
            self.assertIn('not independent evidence of isolation', source)


if __name__ == '__main__':
    unittest.main()
