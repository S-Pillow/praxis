"""P3e reference integrity, not independent reader/agent or rendered acceptance."""
import re
import unittest
from pathlib import Path

from test_mobile_engineering import anchors

ROOT = Path(__file__).resolve().parents[1]
RQ = ROOT / 'knowledge/repository-quality'
GUIDE = RQ / 'writing-voice.md'


class WritingQuality(unittest.TestCase):
    def test_five_questions_indexed_and_conditional(self):
        guide = GUIDE.read_text(encoding='utf-8')
        index = (RQ / 'INDEX.md').read_text(encoding='utf-8')
        refs = re.findall(r'\(writing-voice\.md#([^)]*)\)', index)
        self.assertEqual(len(refs), 5)
        self.assertEqual(set(refs), anchors(guide))
        self.assertEqual(re.findall(r'^## (WV\d\d) —', guide, re.M), [f'WV{i:02}' for i in range(1, 6)])
        ui = (ROOT / 'skills/aipf-ui-ux/SKILL.md').read_text(encoding='utf-8')
        self.assertEqual(ui.count('../../knowledge/repository-quality/writing-voice.md'), 1)
        self.assertIn('A harmless typo or unrelated UI change does not require this guide', ui)
        self.assertIn('one initial recommendation lookup', ui)
        self.assertIn('one targeted follow-up', ui)
        entry = (ROOT / 'skills/praxis/SKILL.md').read_text(encoding='utf-8')
        self.assertIn('knowledge/repository-quality/INDEX.md', entry)
        self.assertNotIn('writing-voice.md', entry)

    def test_semantic_state_and_authority_boundaries(self):
        guide = GUIDE.read_text(encoding='utf-8')
        for phrase in ('causal direction, environment and scope',
                       'conditions, exceptions, negation, permission',
                       '"Do not retry unless the operator authorizes it" cannot become "Retry if needed."',
                       'never describe an unknown value as zero or invent progress',
                       'Could not confirm the save.',
                       'accessible names', 'long translations', 'reduced-motion experience',
                       'No punctuation ban, authorship detector, word-count target',
                       'fresh reader reconstruct who acts',
                       'A guide, summary or checklist is not a substitute for required canonical reads',
                       'Direct execution needs no synthetic handoff',
                       'not presumed equivalence', 'automatic publication'):
            self.assertIn(phrase, guide)

    def test_dated_reference_ids_and_negative_control(self):
        text = (RQ / 'SOURCES.md').read_text(encoding='utf-8').split('## Writing research (reference only)', 1)[1]
        self.assertEqual(re.findall(r'^\| (W\d\d[a-d]?) \|', text, re.M),
                         ['W01a', 'W01b', 'W02', 'W03a', 'W03b', 'W03c', 'W03d', 'W04a', 'W04b', 'W04c', 'W05', 'W06'])
        for phrase in ('oldid=1388199657', 'CC BY-SA 4.0', 'Apache-2.0', 'CC BY 4.0',
                       'Search-level evidence', 'no upstream wording', 'E05 pilot reversed',
                       'E05b is a separate author-corrected, unqualified proposal'):
            self.assertIn(phrase, text)
