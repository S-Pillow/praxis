"""Bounded complementary retrieval; not design approval or a new lookup."""
import unittest

from scripts.recommend_design import recommend
from scripts.search_catalog import load_catalog


class ComplementaryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()

    def lookup(self, query, decision="composition", limit=3):
        result = recommend(query, self.rows, decision=decision, platform="web", limit=limit)
        refs = result["references"]
        self.assertLessEqual(len(refs), limit)
        self.assertEqual(len({r["catalog_id"] for r in refs}), len(refs))
        return refs

    def test_product_complements_and_limit(self):
        q = "Build a premium product showcase where visitors rotate a three-dimensional object and change its reflective metallic finish."
        expected = ["praxis:examples:forma-geometry-of-light",
                    "praxis:examples:mercury-liquid-surface",
                    "praxis:examples:lumen-product-showcase"]
        refs = self.lookup(q)
        self.assertEqual([r["catalog_id"] for r in refs], expected)
        self.assertEqual([r["catalog_id"] for r in self.lookup(q, limit=1)], expected[:1])
        self.assertTrue(all(r["evidence_status"] == "source_inspected" for r in refs))
        self.assertGreater(refs[0]["relevance_score"], refs[1]["relevance_score"])

    def test_explicit_prohibitions_and_nonvisual(self):
        q = "Make the headline shimmer with flowing colors using native CSS, no WebGL; keep the existing font and palette."
        refs = self.lookup(q, "motion")
        native = next(r for r in refs if r["catalog_id"] == "praxis:examples:aurora-kinetic-typography")
        self.assertEqual(native["implementation_path"]["path_id"], "native-css")
        self.assertEqual(native["source_path_or_key"], "catalog/examples/aurora-native.html")
        self.assertNotIn("webgl", native["description"].lower())
        self.assertEqual(self.lookup("Optimize a SQL migration and database indexes for the backend.", "graphics"), [])

    def test_no_forced_fill(self):
        self.assertEqual(self.lookup("zzzzunmatched", "graphics"), [])
        refs = self.lookup("FORMA the geometry of light", "composition")
        self.assertIn("praxis:examples:forma-geometry-of-light", [r["catalog_id"] for r in refs])


if __name__ == "__main__":
    unittest.main()
