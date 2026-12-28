"""Focused accessibility repair must not treat preservation as redesign intent."""
import json
import unittest
from scripts.recommend_design import recommend
from scripts.search_catalog import ROOT, load_catalog

class AccessibilityPreservationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=load_catalog()
        cls.cases=json.loads((ROOT/"docs/V17-ACCESSIBILITY-PRESERVATION-PROBES.json").read_text(encoding="utf-8"))["cases"]

    def test_focused_repair_and_new_design_controls(self):
        for case in self.cases:
            with self.subTest(case=case["id"]):
                p=recommend(case["query"],self.rows,decision=case["decision"],platform="web")
                self.assertEqual(p["selection_scope"]=="focused_accessibility_correction",case["focused"])
                if case["focused"]:
                    self.assertTrue(p["references"])
                    self.assertTrue(all(r["entry_type"]=="guideline" for r in p["references"]))
                    self.assertLessEqual(len(p["references"]),3)

    def test_ordinary_preservation_route_unchanged(self):
        p=recommend(self.cases[0]["query"],self.rows,platform="web")
        self.assertEqual(p["selection_scope"],"preserve_identity")
        self.assertTrue(all(r["entry_type"]=="guideline" for r in p["references"]))

if __name__=="__main__":
    unittest.main()
