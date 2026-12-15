"""Check the isolated continuity resource wiring; not independent agent qualification."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class EvidenceContinuity(unittest.TestCase):
    def test_continuity_cross_references(self):
        qa = (ROOT / "skills/qa-engineering-quality/references/diagnosis-regression.md").read_text(encoding="utf-8")
        idx = (ROOT / "skills/qa-engineering-quality/INDEX.md").read_text(encoding="utf-8")
        sec = (ROOT / "skills/security-privacy/references/assessment-remediation.md").read_text(encoding="utf-8")
        repo = (ROOT / "knowledge/repository-quality/repository-health.md").read_text(encoding="utf-8")
        self.assertIn("## QA-D38 — How do I preserve finding and evidence continuity?", qa)
        for text in (idx, sec, repo):
            self.assertIn("qa-d38--how-do-i-preserve-finding-and-evidence-continuity", text)
        for phrase in ("risk acceptance", "stale or unknown state", "self-review is not independent"):
            self.assertIn(phrase.lower(), qa.lower())
        for phrase in ("actual decision point", "same criterion", "accepted risk is not a correction"):
            self.assertIn(phrase, sec)
    def test_source_boundaries(self):
        sec = (ROOT / "skills/security-privacy/SOURCES.md").read_text(encoding="utf-8")
        repo = (ROOT / "knowledge/repository-quality/SOURCES.md").read_text(encoding="utf-8")
        self.assertIn("SR-09", sec)
        self.assertIn("AGPL-3.0", sec)
        self.assertIn("No redistribution clearance", sec)
        for x in ("ORC-E09", "ORC-E10", "ORC-E11"):
            self.assertIn(x, repo)
        self.assertNotIn("## Writing research (reference only)", repo)
