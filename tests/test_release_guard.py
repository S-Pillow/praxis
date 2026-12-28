"""Offline checks for release guard. No GitHub writes or network."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import release_guard as g


class ReleaseGuardTests(unittest.TestCase):
    def test_stable_version_only(self):
        self.assertEqual(g.tag_version("v1.7.0"), "1.7.0")
        for tag in ("1.7.0", "v1.7", "v1.7.0-rc1", "v01.7.0", "v1.7.0/../x", "v1.7.0\n"):
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                g.tag_version(tag)

    def test_exact_inventory(self):
        self.assertEqual(len(g.names("v1.7.0")), 9)
        self.assertIn("Praxis_ForgeForward_v1.7.0.vsix", g.names("v1.7.0"))
        self.assertIn("Praxis_OpenAI_Plugin_v1.7.0.zip", g.names("v1.7.0"))

    def test_checksums_and_rebuild(self):
        with tempfile.TemporaryDirectory() as td:
            a, b = Path(td) / "a", Path(td) / "b"
            for d in (a, b):
                d.mkdir()
                (d / "x").write_bytes(b"data")
                (d / "SHA256SUMS.txt").write_text(g.digest(d / "x") + "  x\n", encoding="ascii")
            g.compare(a, b)
            (b / "x").write_bytes(b"changed")
            with self.assertRaises(ValueError):
                g.compare(a, b)

    def test_duplicate_and_unindexed_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            d = Path(td)
            (d / "x").write_bytes(b"x")
            row = g.digest(d / "x") + "  x\n"
            (d / "SHA256SUMS.txt").write_text(row * 2, encoding="ascii")
            with self.assertRaises(ValueError):
                g.checksums(d)
            (d / "SHA256SUMS.txt").write_text(row, encoding="ascii")
            (d / "extra").write_bytes(b"extra")
            with self.assertRaises(ValueError):
                g.checksums(d)

    def test_tag_drift_rejected(self):
        with patch.object(g, "api", return_value={"object": {"type": "commit", "sha": "b"}}):
            with self.assertRaises(ValueError):
                g.ensure_tag("v1.7.0", "a")

    def test_failed_preflight_prevents_publication(self):
        with patch.object(g, "preflight", side_effect=ValueError("existing release")), patch.object(g, "api") as api:
            with self.assertRaises(ValueError):
                g.publish("v1.7.0", Path("a"), Path("b"), Path("receipt"), "candidate")
            api.assert_not_called()


if __name__ == "__main__":
    unittest.main()
