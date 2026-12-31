"""Coverage diagnostics preserve misses and separate structural from semantic reach."""
import unittest

from scripts import audit_design_coverage as coverage
from scripts.search_catalog import load_catalog


class DesignCoverageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.spec = coverage.load_json(coverage.SPEC)
        cls.baseline = coverage.load_json(coverage.BASELINE)
        cls.rows = load_catalog()
        cls.report = coverage.audit(cls.spec, cls.rows)

    def test_inventory_and_paired_probe_scope(self):
        self.assertEqual(self.report["production_count"], len(self.rows))
        self.assertEqual(sum(self.report["type_counts"].values()), len(self.rows))
        self.assertEqual(sum(self.report["evidence_counts"].values()), len(self.rows))
        self.assertEqual(len(self.spec["cases"]), 24)
        self.assertEqual(len(self.report["observations"]), 48)
        self.assertEqual(len(self.report["gap_observations"]), 4)
        self.assertEqual(len(self.report["composition_inventory"]),
                         sum(self.report["type_counts"][kind] for kind in ("template", "example")))
        for observation in self.report["observations"]:
            for prefix in ("typed", "broad"):
                ids = observation[prefix + "_top5"]
                rank = observation[prefix + "_target_rank"]
                self.assertLessEqual(len(ids), 5)
                self.assertEqual(len(ids), len(set(ids)))
                if rank is not None and rank <= 5:
                    case = next(c for c in self.spec["cases"] if c["id"] == observation["case_id"])
                    self.assertEqual(ids[rank - 1], case["target"])

    def test_independent_baseline_matches_production_python_at_same_corpus(self):
        # Future enrichment is allowed. The pinned report must remain intact;
        # exact comparison is meaningful only for the same dataset bytes.
        if self.report["dataset_blobs"] != self.baseline["dataset_blobs"]:
            self.skipTest("Catalog changed intentionally; use current audit and retain baseline")
        self.assertEqual(coverage.baseline_differences(self.report, self.baseline), [])

    def test_focused_diagnostic_is_bounded_and_does_not_change_direct_results(self):
        for cid in ("genre-soft", "hover-spotlight", "masked-word", "magnetic-motion"):
            case = next(c for c in self.spec["cases"] if c["id"] == cid)
            with self.subTest(cid=cid):
                actual = coverage.probe(case, "plain", self.rows, focused=True)
                previous = next(r for r in self.report["observations"]
                                if r["case_id"] == cid and r["form"] == "plain")
                self.assertEqual({k: actual[k] for k in previous}, previous)
                self.assertLessEqual(len(actual["focused_top3"]), 3)
                self.assertIn("focused_target_rank", actual)
        gap = coverage.gap_probe(self.spec["gap_cases"][0], self.rows, focused=True)
        self.assertLessEqual(len(gap["focused_top3"]), 3)
        self.assertNotIn("focused_target_rank", gap)


if __name__ == "__main__":
    unittest.main()
