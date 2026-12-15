"""P3b resource checks; no inference, device or independent agent qualification."""
import re
import unittest
from pathlib import Path

from test_mobile_engineering import anchors

ROOT = Path(__file__).resolve().parents[1]
CAP = ROOT / 'knowledge/capabilities'
GUIDE = CAP / 'mobile-ai-health.md'


class MobileAIHealth(unittest.TestCase):
    def test_question_index_and_links(self):
        text = GUIDE.read_text(encoding='utf-8')
        index = (CAP / 'INDEX.md').read_text(encoding='utf-8')
        refs = re.findall(r'\(mobile-ai-health\.md#([^)]*)\)', index)
        self.assertEqual(len(refs), 3)
        self.assertEqual(set(refs), anchors(text))
        for link in re.findall(r'\]\(([^)]+)\)', text):
            path, _, fragment = link.partition('#')
            target = CAP / path
            with self.subTest(link=link):
                self.assertTrue(target.is_file())
                if fragment:
                    self.assertIn(fragment, anchors(target.read_text(encoding='utf-8')))

    def test_complete_source_register_without_duplicate_ids(self):
        sources = (CAP / 'SOURCES.md').read_text(encoding='utf-8')
        mobile = sources.split('## Mobile engineering P3a\n', 1)[1]
        a, b = mobile.split('\n## Mobile AI and health P3b\n', 1)
        ids = re.findall(r'^\| (M\d\d) \|', a + b, re.M)
        self.assertEqual(sorted(ids), [f'M{i:02}' for i in range(1, 50)])
        self.assertEqual(re.findall(r'^\| (M\d\d) \|', b, re.M),
                         [f'M{i:02}' for i in (3, 4, 5, 6, 16, *range(28, 36), 37, 38, 39)])
        m05 = next(line for line in b.splitlines() if line.startswith('| M05 |'))
        self.assertIn('UNRESOLVED exact revision/license', m05)
        self.assertIn('not proof of deletion', m05)
        self.assertNotIn('pinned license]', m05)
        self.assertIn('MIT wrapper plus bundled component notices', b)

    def test_conditional_navigation_and_authority(self):
        guide = GUIDE.read_text(encoding='utf-8')
        self.assertIn('cosmetic health-screen edit alone is not a trigger', guide)
        self.assertIn('No model, dependency, health-data access, upload, installation, build or release is authorized', guide)
        mobile = (CAP / 'mobile-engineering.md').read_text(encoding='utf-8')
        self.assertIn('For material AI inference or health-data semantics decisions, consult [mobile AI and health](mobile-ai-health.md); do not load it for an unrelated mobile change.', mobile)
        for name in ('architecture', 'devops-reliability', 'qa-engineering-quality', 'security-privacy', 'aipf-ui-ux'):
            self.assertNotIn('mobile-ai-health.md', (ROOT / 'skills' / name / 'SKILL.md').read_text(encoding='utf-8'))

    def test_material_evidence_boundaries(self):
        text = GUIDE.read_text(encoding='utf-8')
        for phrase in ('must not silently switch to a remote provider',
                       'A repository\'s license is not model clearance',
                       'M05 exact revision/license file remains unresolved',
                       'cold initialization and warm latency',
                       'word/character error rates',
                       'network and storage observer on the actual target',
                       'standard deterministic calculation must not introduce a model',
                       'HealthKit can obscure read denial',
                       'separately qualified background/history access',
                       'Never convert empty, unknown, denied or unavailable into measured zero',
                       'Avoid double-counting overlapping steps',
                       'Permission to read is not permission to export, train, advertise or retain indefinitely',
                       'no clinical, legal, regulatory or store-approval claim'):
            self.assertIn(phrase, text)
