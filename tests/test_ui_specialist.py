"""Small smoke checks for the optional, dependency-free UI/UX specialist."""
import json
import pathlib
import subprocess
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills" / "aipf-ui-ux" / "SKILL.md"
SEARCH = ROOT / "scripts" / "search_catalog.py"


class UISpecialistSmokeTests(unittest.TestCase):
    def search(self, *args):
        result = subprocess.run(
            [sys.executable, str(SEARCH), *args],
            cwd=ROOT, capture_output=True, text=True, check=True, timeout=45
        )
        return json.loads(result.stdout)

    def test_skill_has_discoverable_identity(self):
        content = SKILL.read_text(encoding="utf-8")
        self.assertTrue(content.startswith("---\nname: aipf-ui-ux\n"))
        self.assertIn("description:", content.split("---", 2)[1])
        self.assertIn("AIPF v8.11", content)
        self.assertIn("not another development framework", content)

    def test_build_query_preserves_provenance_and_tokens(self):
        data = self.search("financial dashboard", "--type", "palette",
                           "--limit", "4", "--include-tokens")
        self.assertTrue(data["results"])
        self.assertLessEqual(len(data["results"]), 4)
        for candidate in data["results"]:
            self.assertEqual(candidate["entry_type"], "palette")
            self.assertIn(candidate["source_ref"], candidate["source_url"])
            self.assertIn("redistribution_status", candidate)
            self.assertNotEqual(candidate["redistribution_status"], "approved_for_bundle")
        self.assertTrue(any(x.get("design_tokens") for x in data["results"]))

    def test_audit_query_does_not_select_build_only_entries(self):
        data = self.search("active state navigation", "--specialist-use", "audit", "--limit", "4")
        self.assertTrue(data["results"])
        self.assertTrue(all(x["specialist_use"] in {"audit", "multiple"} for x in data["results"]))
        self.assertTrue(all("design_tokens" not in x for x in data["results"]))


    def test_motion_reference_inventory(self):
        import re
        refs = SKILL.parent / "references"
        guides = {"motion-craft.md": range(1, 7),
                  "interactive-graphics.md": range(7, 13),
                  "motion-quality.md": range(13, 17)}
        skill = SKILL.read_text(encoding="utf-8")
        for name, expected in guides.items():
            text = (refs / name).read_text(encoding="utf-8")
            self.assertIn(f"(references/{name})", skill)
            self.assertEqual(re.findall(r"(?m)^## (UX-M\d{2}) —", text),
                             [f"UX-M{i:02d}" for i in expected])
        cap = ROOT / "knowledge/capabilities/motion-graphics.md"
        self.assertIn("(../../knowledge/capabilities/motion-graphics.md)", skill)
        text = cap.read_text(encoding="utf-8")
        self.assertEqual(re.findall(r"(?m)^## (CAP-G\d{2})$", text),
                         [f"CAP-G{i:02d}" for i in range(1, 11)])
        source_text = (cap.parent / "SOURCES.md").read_text(encoding="utf-8")
        self.assertEqual(re.findall(r"(?m)^### MOT-01 ([GP]\d{2})$", source_text),
                         [f"G{i:02d}" for i in range(1, 25)] +
                         [f"P{i:02d}" for i in range(1, 12)])
        briefs = "\n".join((refs / name).read_text(encoding="utf-8") for name in guides)
        self.assertCountEqual(re.findall(r"(?m)^\| (B\d{2}) ", briefs),
                              [f"B{i:02d}" for i in range(1, 13)])


    def test_supplementary_motion_guidance_is_original_and_conditional(self):
        refs = SKILL.parent / "references"
        craft = (refs / "motion-craft.md").read_text(encoding="utf-8")
        quality = (refs / "motion-quality.md").read_text(encoding="utf-8")
        sources = (ROOT / "knowledge/capabilities/SOURCES.md").read_text(encoding="utf-8")
        self.assertIn("## MOT-02 supplementary source", sources)
        for text, count in ((craft, 2), (quality, 1)):
            self.assertEqual(text.count("SOURCES.md#mot-02-supplementary-source"), count)
        added = [p for p in (craft + quality).split("\n\n") if "MOT-02 L01" in p or "It feels" in p]
        self.assertEqual(len(added), 4)
        for paragraph in added:
            # No imported fixed timings or absolute motion rules.
            self.assertNotRegex(paragraph, r"\d+\s*(?:ms|px|%)")
            self.assertNotRegex(paragraph, r"\bNEVER\b")
        self.assertIn("often the right one is none", craft)
        self.assertIn("Removing motion is a valid correction", quality)

if __name__ == "__main__":
    unittest.main()
