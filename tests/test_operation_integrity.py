"""V17-04 (#38): execute the documented failures and their containment."""
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / 'knowledge/engineering-examples/OPERATION-INTEGRITY.md'


class OperationIntegrityExamples(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = DOC.read_text(encoding='utf-8')
        cls.blocks = re.findall(r'(?s)```python\n(.*?)\n```', cls.text)

    def observe(self, index):
        with tempfile.TemporaryDirectory() as folder:
            script = Path(folder) / 'example.py'
            script.write_text(self.blocks[index] + '\n', encoding='utf-8')
            proc = subprocess.run([sys.executable, '-I', '-B', str(script)], cwd=folder,
                                  capture_output=True, encoding='utf-8', timeout=60)
            self.assertEqual(proc.returncode, 0, proc.stderr)
            self.assertEqual([p.name for p in Path(folder).iterdir()], ['example.py'], 'example left files behind')
            return json.loads(proc.stdout)

    def test_document_has_four_dependency_free_examples(self):
        self.assertEqual(len(self.blocks), 4)
        allowed = {'json', 'sqlite3', 'tempfile', 'threading', 'pathlib'}
        for block in self.blocks:
            used = set(re.findall(r'(?m)^(?:import|from) (\w+)', block))
            self.assertLessEqual(used, allowed)

    def test_operation_context(self):
        seen = self.observe(0)
        for fault in ('fault_live_target', 'fault_captured_id_only'):
            # The user approved one record and a different one disappeared.
            self.assertIn(seen[fault]['user_saw'], seen[fault]['remaining'], fault)
            self.assertEqual(len(seen[fault]['remaining']), 1)
        self.assertEqual(seen['contained_selection_moved']['outcome'], 'stopped: selection changed')
        self.assertEqual(seen['contained_selection_moved']['remaining'], ['Draft', 'Contract'])
        self.assertEqual(seen['contained_record_changed']['outcome'], 'stopped: record changed')
        self.assertEqual(seen['contained_record_changed']['remaining'], ['Signed draft', 'Contract'])
        self.assertEqual(seen['normal'], {'user_saw': 'Draft', 'outcome': 'deleted', 'remaining': ['Contract']})

    def test_failed_mutation_containment(self):
        seen = self.observe(1)
        self.assertEqual(seen['fault'], {'price_change': 'failed', 'memory_after_failure': 1,
                                         'stored': {'title': 'New title', 'price': 1}})
        self.assertEqual(seen['contained'], {'price_change': 'failed', 'memory_after_failure': 100,
                                             'stored': {'title': 'New title', 'price': 100}})

    def test_cross_boundary_concurrency(self):
        for _ in range(5):
            seen = self.observe(2)
            self.assertEqual(seen['fault'], {'outcomes': ['spent', 'spent'], 'balance': -60})
            self.assertEqual(seen['contained'], {'outcomes': ['declined', 'spent'], 'balance': 20})

    def test_multi_stage_outcome(self):
        seen = self.observe(3)
        self.assertEqual(seen['fault'], {'first': 'order failed', 'retry': 'ordered', 'orders': 2})
        good = seen['contained']
        self.assertEqual(good['first'], {'order': 'stored', 'screen': 'refresh failed'})
        self.assertEqual(good['retry'], {'order': 'stored', 'screen': 'current'})
        self.assertTrue(good['different_order_same_key']['order'].startswith('rejected'))
        self.assertEqual(good['reply_lost']['order'], 'unknown')
        self.assertEqual(good['after_lookup'], {'order': 'stored', 'screen': 'current'})
        self.assertEqual(good['orders'], 2)  # one per intended operation

    def test_cards_point_to_the_matching_example_and_back(self):
        links = {
            'skills/architecture/references/integration.md': ('A16', 'A17'),
            'skills/architecture/references/runtime-resilience.md': ('A20',),
            'skills/qa-engineering-quality/references/unit-property-state.md': ('QA-D08', 'QA-D09'),
            'skills/qa-engineering-quality/references/browser-ux.md': ('QA-D13',),
            'skills/qa-engineering-quality/references/failure-resilience.md': ('QA-D16', 'QA-D17', 'QA-D18'),
        }
        anchors = {re.sub(r'[^\w -]', '', h.lower()).replace(' ', '-') for h in re.findall(r'(?m)^## (.+)$', self.text)}
        for path, cards in links.items():
            source = ROOT / path
            sections = re.split(r'(?m)^## ', source.read_text(encoding='utf-8'))
            for card in cards:
                section, = [s for s in sections if re.match(re.escape(card) + r'\b', s)]
                found = re.findall(r'\((\.\./\.\./\.\./knowledge/engineering-examples/OPERATION-INTEGRITY\.md)#([\w-]+)\)', section)
                with self.subTest(card=card):
                    self.assertTrue(found)
                    for target, anchor in found:
                        self.assertTrue((source.parent / target).resolve().samefile(DOC))
                        self.assertIn(anchor, anchors)
                    self.assertRegex(self.text, r'\b' + re.escape(card) + r'\b')


if __name__ == '__main__':
    unittest.main()
