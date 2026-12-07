"""P3a: advisory resource integrity and conditional discovery, not agent/device proof."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAP = ROOT / 'knowledge/capabilities'
GUIDE = CAP / 'mobile-engineering.md'


def anchors(text):
    return {re.sub(r'[^\w\- ]', '', line[3:].lower()).replace(' ', '-')
            for line in text.splitlines() if line.startswith('## ')}


class MobileEngineering(unittest.TestCase):
    def test_question_index_and_links(self):
        text = GUIDE.read_text(encoding='utf-8')
        index = (CAP / 'INDEX.md').read_text(encoding='utf-8')
        refs = re.findall(r'\(mobile-engineering\.md#([^)]*)\)', index)
        self.assertEqual(len(refs), 6)
        self.assertEqual(set(refs), anchors(text))
        for link in re.findall(r'\]\(([^)]+)\)', text):
            path, _, fragment = link.partition('#')
            target = GUIDE.parent / path
            with self.subTest(link=link):
                self.assertTrue(target.is_file())
                if fragment:
                    target_text = target.read_text(encoding='utf-8')
                    # Existing card headings include explicit HTML anchors.
                    self.assertTrue(fragment in anchors(target_text) or
                                    f'id="{fragment}"' in target_text or
                                    f'name="{fragment}"' in target_text)

    def test_source_subset_preserves_original_ids(self):
        sources = (CAP / 'SOURCES.md').read_text(encoding='utf-8')
        section = sources.split('## Mobile engineering P3a\n', 1)[1].split('\n## Mobile AI and health P3b\n', 1)[0]
        actual = re.findall(r'^\| (M\d\d) \|', section, re.M)
        expected = [f'M{i:02}' for i in (1, 2, 7, 8, 9, 10, 11, 12, 13, 14, 15,
                    17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 36, 40, 41, 42,
                    43, 44, 45, 46, 47, 48, 49)]
        self.assertEqual(actual, expected)
        self.assertIn('not clearance of a selected package', section)
        self.assertIn('https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/', section)
        self.assertIn('https://docs.expo.dev/versions/v58.0.0/sdk/notifications/', section)

    def test_existing_discovery_routes_and_conditional_ui_pointer(self):
        for name in ('architecture', 'devops-reliability', 'qa-engineering-quality', 'security-privacy'):
            text = (ROOT / 'skills' / name / 'SKILL.md').read_text(encoding='utf-8')
            self.assertIn('../../knowledge/capabilities/INDEX.md', text)
            self.assertNotIn('mobile-engineering.md', text)
        ui = (ROOT / 'skills/aipf-ui-ux/SKILL.md').read_text(encoding='utf-8')
        self.assertEqual(ui.count('../../knowledge/capabilities/mobile-engineering.md'), 1)
        self.assertIn('For material native mobile interaction', ui)
        self.assertIn('A mobile viewport or unrelated cosmetic edit alone does not require this guide.', ui)
        self.assertIn('one initial recommendation lookup', ui)
        self.assertIn('one targeted follow-up', ui)

    def test_version_specific_and_evidence_boundaries(self):
        text = GUIDE.read_text(encoding='utf-8')
        for phrase in ('separate connection without inherited PRAGMA settings',
                       'Android remote push as unavailable in Expo Go from SDK 53',
                       'acknowledgement before deleting an outbox entry',
                       'must not resurrect a deleted record',
                       'do not replace application-level',
                       'A browser screenshot or passing automated accessibility audit does not prove',
                       'For unrelated backend or copy work, no mobile consultation by default.',
                       'no hidden references'):
            self.assertIn(phrase, text)


if __name__ == '__main__':
    unittest.main()
