import importlib.util
import threading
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

    def test_a_name_opens_its_own_page_before_an_extra_page_of_the_same_sample(self):
        pages = starter.pages()
        for name in pages:
            self.assertEqual(starter.find(name, pages), name)
            self.assertEqual(starter.find(name.upper(), pages), name)
        for text in ("mengto-landscape", "landscape"):
            self.assertEqual(pages[starter.find(text, pages)], "mengto-landscape/index.html")
        self.assertEqual(pages[starter.find("accessible", pages)], "mengto-landscape/accessible.html")
        for text in ("carve", "wake", "underwater", "ascent", "doorway", "glasswork"):
            self.assertIn(text, starter.find(text, pages))
        self.assertIsNone(starter.find("no-such-example", pages))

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
