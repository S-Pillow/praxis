"""Evidence-bound alternative implementation paths, not technology approval."""
from tests.current_catalog_contract import CURRENT_RECORDS
import copy
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from scripts import recommend_design as rd
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries

CID = "praxis:examples:aurora-kinetic-typography"
NATIVE = "catalog/examples/aurora-native.html"
ORIGINAL = "catalog/examples/aurora-kinetic-typography.html"
QUERY = "Make the headline shimmer with flowing colors using native CSS, no WebGL; keep the existing font and palette."


class OptionalTechnologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.entry = lookup_id(CID, cls.rows)
        cls.links = rd.load_implementation_paths(ROOT)

    def test_source_identity_and_standalone_boundary(self):
        parent = self.links[CID]
        variant = parent["paths"][0]
        self.assertEqual(parent["parent_source_ref"], self.entry["source_ref"])
        self.assertEqual(variant["source_path"], NATIVE)
        self.assertEqual(hashlib.sha256((ROOT / ORIGINAL).read_bytes()).hexdigest(), parent["parent_sha256"])
        source = (ROOT / NATIVE).read_bytes()
        self.assertEqual(hashlib.sha256(source).hexdigest(), variant["sha256"])
        text = source.decode().lower()
        for forbidden in ("<script", "<canvas", "webgl", "<link", "@import", "url(", "getcontext("):
            self.assertNotIn(forbidden, text)
        for expected in ("background-clip:text", "@keyframes flow", "prefers-reduced-motion", "forced-colors", "type=\"checkbox\""):
            self.assertIn(expected, text)
        self.assertEqual(len(self.rows), CURRENT_RECORDS)

    def test_constrained_retrieval_uses_only_pinned_derivative(self):
        for decision in ("motion", "implementation"):
            with self.subTest(decision=decision):
                result = rd.recommend(QUERY, self.rows, decision=decision, platform="web")
                self.assertIn("webgl", result["task_signals"]["prohibited"])
                self.assertIn("typography", result["task_signals"]["preserved_identity"])
                refs = result["references"]
                self.assertLessEqual(len(refs), 3)
                selected = [r for r in refs if r["catalog_id"] == CID]
                self.assertEqual(len(selected), 1)
                native = selected[0]
                self.assertEqual(native["source_path_or_key"], NATIVE)
                self.assertEqual(native["preview_reference"], NATIVE)
                self.assertIn(native["source_ref"], native["source_url"])
                self.assertNotEqual(native["source_ref"], self.entry["source_ref"])
                self.assertEqual(native["implementation_path"]["parent_source_ref"], self.entry["source_ref"])
                self.assertEqual(native["implementation_path"]["required_technologies"], ["HTML", "CSS"])
                self.assertEqual(native["implementation_path"]["excluded_technologies"], ["webgl"])
                self.assertNotIn("webgl", native["description"].lower())
                self.assertEqual(native["redistribution_status"], "reference_only")
                self.assertNotIn("advisory_context", native)
                self.assertNotIn("related_entry_ids", native)
        # Explicitly constrained lookup is optional; no mutation of the catalog.
        self.assertEqual(self.entry["source_path_or_key"], ORIGINAL)
        self.assertEqual(lookup_id(CID, self.rows), self.entry)

    def test_unconstrained_lookup_retains_original(self):
        refs = rd.recommend("AURORA kinetic typography", self.rows, decision="motion", platform="web")["references"]
        original = next(r for r in refs if r["catalog_id"] == CID)
        self.assertEqual(original["source_path_or_key"], ORIGINAL)
        self.assertNotIn("implementation_path", original)
        self.assertEqual(rank_entries("AURORA kinetic typography", self.rows, entry_type="example")[0][1]["source_path_or_key"], ORIGINAL)

    def test_no_relaxation_of_other_constraints(self):
        for query, decision, platform in (
            ("Make the headline shimmer with flowing colors, no WebGL or CSS.", "motion", "web"),
            ("Make the headline shimmer with flowing colors, no WebGL or decorative animation.", "motion", "web"),
            (QUERY, "graphics", "web"),
            (QUERY, "motion", "desktop"),
        ):
            with self.subTest(query=query, decision=decision, platform=platform):
                refs = rd.recommend(query, self.rows, decision=decision, platform=platform)["references"]
                self.assertNotIn(CID, [r["catalog_id"] for r in refs])
        q = "Create a reflective liquid metal shader, no WebGL."
        refs = rd.recommend(q, self.rows, decision="graphics", platform="web")["references"]
        self.assertNotIn("praxis:examples:mercury-liquid-surface", [r["catalog_id"] for r in refs])

    def test_missing_or_tampered_path_fails_closed(self):
        signals = rd.analyse_task(QUERY)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for path in (ORIGINAL, NATIVE):
                dst = root / path
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / path, dst)
            self.assertIsNotNone(rd.scoped_implementation(self.entry, signals, "motion", "build", self.links, root))
            (root / NATIVE).write_bytes(b"changed")
            self.assertIsNone(rd.scoped_implementation(self.entry, signals, "motion", "build", self.links, root))
            shutil.copyfile(ROOT / NATIVE, root / NATIVE)
            (root / ORIGINAL).unlink()
            self.assertIsNone(rd.scoped_implementation(self.entry, signals, "motion", "build", self.links, root))
            self.assertEqual(rd.load_implementation_paths(root), {})
        with patch.object(rd, "load_implementation_paths", return_value={}):
            refs = rd.recommend(QUERY, self.rows, decision="motion", platform="web")["references"]
            self.assertNotIn(CID, [r["catalog_id"] for r in refs])
        modified = copy.deepcopy(self.links)
        modified[CID]["parent_source_ref"] = "0" * 40
        self.assertIsNone(rd.scoped_implementation(self.entry, signals, "motion", "build", modified))
        modified = copy.deepcopy(self.links)
        modified[CID]["paths"][0]["required_technologies"].append("WebGL")
        self.assertIsNone(rd.scoped_implementation(self.entry, signals, "motion", "build", modified))


if __name__ == "__main__":
    unittest.main()
