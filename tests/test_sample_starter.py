import importlib.util
import tempfile
import threading
from unittest.mock import patch
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("sample_starter", ROOT / "catalog/examples/start.py")
starter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(starter)


class SampleStarterTests(unittest.TestCase):
    def test_lists_every_page_and_finds_by_part_of_a_name(self):
        pages = starter.pages()
        for name in ("ascent-atmosphere", "doorway-portal", "glasswork-refraction", "mengto-landscape/accessible", "section-geometric-cutaway"):
            self.assertTrue((starter.HERE / pages[name]).is_file(), name)
        self.assertEqual(starter.main(["no-such-example"]), 1)

    def test_exact_match_wins_and_ambiguity_never_launches(self):
        choices = starter.pages()
        self.assertEqual(starter.matches(choices, "MENGTO-LANDSCAPE"), ["mengto-landscape"])
        self.assertEqual(set(starter.matches(choices, "landscape")), {"mengto-landscape", "mengto-landscape/accessible"})
        with patch.object(starter, "make_server") as launch:
            self.assertEqual(starter.main(["landscape"]), 2)
            self.assertEqual(starter.main([" "]), 1)
            launch.assert_not_called()

    def test_every_full_name_and_documented_short_name_opens_one_sample(self):
        choices = starter.pages()
        for name in choices:
            self.assertEqual(starter.matches(choices, name.upper()), [name])
        for text in ("ascent", "carve", "wake", "underwater", "doorway", "glasswork", "nave", "cumulus",
                     "seachange", "meld", "tare", "adit", "outbound", "beacon", "orion", "accessible"):
            self.assertEqual(len(starter.matches(choices, text)), 1, text)

    def test_every_file_a_sample_loads_is_served(self):
        # A new file type must be added to the launcher, or that sample breaks only there.
        unserved = {path.suffix for path in starter.HERE.rglob("*") if path.is_file() and path.parent != starter.HERE
                    and "__pycache__" not in path.parts} - starter.Handler.public_suffixes
        self.assertLessEqual(unserved, {".md", ".sh", ".py"})

    def test_server_rejects_directory_listing_private_files_and_external_symlink(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "samples"
            root.mkdir()
            (root / "index.html").write_text("sample")
            (root / ".secret.txt").write_text("secret")
            (root / "private.py").write_text("private")
            outside = Path(tmp) / "outside.txt"
            outside.write_text("outside")
            linked = False
            try:
                (root / "linked.txt").symlink_to(outside)
                linked = True
            except OSError:
                pass  # Windows runners may not grant symlink creation.
            with patch.object(starter, "HERE", root):
                server = starter.make_server()
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    base = f"http://127.0.0.1:{server.server_port}/"
                    with urllib.request.urlopen(base + "index.html") as reply:
                        self.assertEqual(reply.read(), b"sample")
                    for path in ["", ".secret.txt", "private.py"] + (["linked.txt"] if linked else []):
                        with self.assertRaises(urllib.error.HTTPError) as denied:
                            urllib.request.urlopen(base + path)
                        self.assertEqual(denied.exception.code, 404)
                finally:
                    server.shutdown()
                    server.server_close()
                    thread.join()

    def test_serves_only_the_examples_to_this_computer_with_runnable_types(self):
        server = starter.make_server()
        self.assertEqual(server.server_address[0], "127.0.0.1")
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base = f"http://127.0.0.1:{server.server_port}/"
            for path in ("doorway-portal/scene.mjs", "shared-three-r182/three.module.min.js"):
                with urllib.request.urlopen(base + path) as reply:
                    self.assertEqual(reply.headers.get_content_type(), "text/javascript")
            with self.assertRaises(urllib.error.HTTPError) as outside:
                urllib.request.urlopen(base + "../../README.md")
            self.assertEqual(outside.exception.code, 404)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    unittest.main()
