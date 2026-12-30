"""Source-pinned exclusion evidence and directional technology families."""
from tests.current_catalog_contract import CONTRACT
import copy
import hashlib
import unittest
from scripts import recommend_design as rd
from scripts.search_catalog import ROOT, load_catalog, lookup_id

AURORA = "praxis:examples:aurora-kinetic-typography"
UNDERTOW = "praxis:examples:undertow-current-field"
METAL = "open-design:examples:webgl-liquid-metal"
IRIDESCENCE = "open-design:examples:webgl-liquid-iridescence"

class TechnologyConstraints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.index = rd.load_technology_requirements()

    def conflicts(self, cid, q):
        return rd.technology_conflict(lookup_id(cid, self.rows), rd.analyse_task(q), self.index)

    def test_evidence_identity(self):
        self.assertEqual(len(self.index), CONTRACT['technology_records'])
        expected = {r["catalog_id"] for r in self.rows if r["catalog_id"].startswith("praxis:examples:") or r["catalog_id"].startswith("open-design:examples:webgl-")}
        self.assertEqual(len(expected), 59)
        self.assertTrue(expected <= self.index.keys())
        self.assertTrue({AURORA, UNDERTOW, METAL, IRIDESCENCE} <= self.index.keys())
        for cid, e in self.index.items():
            row = lookup_id(cid, self.rows)
            self.assertEqual((row["source_repo"],row["source_ref"],row["source_path_or_key"]),
                             (e["source_repo"],e["source_ref"],e["catalog_source_path"]))
            if e["source_repo"] == "S-Pillow/praxis":
                data = (ROOT / e["inspected_source_path"]).read_bytes()
                self.assertEqual(hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest(), e["inspected_source_blob"])

    def test_family_direction_and_non_equivalence(self):
        for cid in (METAL, IRIDESCENCE):
            self.assertTrue(self.conflicts(cid, "No WebGL."))
            self.assertTrue(self.conflicts(cid, "No WebGL 2.0."))
            self.assertFalse(self.conflicts(cid, "No WebGL1."))
        self.assertTrue(self.conflicts(AURORA, "No WebGL 1."))
        self.assertFalse(self.conflicts(AURORA, "No WebGL2."))
        self.assertFalse(self.conflicts(UNDERTOW, "No WebGL."))
        self.assertTrue(self.conflicts(UNDERTOW, "No Canvas 2D."))
        self.assertTrue(self.conflicts(UNDERTOW, "No CSS."))
        self.assertTrue(self.conflicts(AURORA, "No JS."))
        self.assertFalse(rd.technology_overlap({"webgl"},{"css","canvas2d","javascript"}))
        self.assertFalse(rd.technology_overlap({"webgl1"},{"webgl2"}))

    def test_metadata_evidence_not_attached_to_stale_source(self):
        row = copy.deepcopy(lookup_id(METAL,self.rows))
        row["source_ref"] = "0"*40
        self.assertFalse(rd.technology_conflict(row,rd.analyse_task("No WebGL."),self.index))
        self.assertTrue(rd.technology_conflict(lookup_id(IRIDESCENCE,self.rows),rd.analyse_task("No WebGL."),{}))

    def test_known_conflicts_excluded_in_real_retrieval(self):
        q = "Make a reflective liquid metal material shader. No WebGL."
        ids = {r["catalog_id"] for r in rd.recommend(q,self.rows,decision="graphics",platform="web")["references"]}
        self.assertFalse(ids & {cid for cid,e in self.index.items() if set(e["technologies_present"]) & {"webgl","webgl1","webgl2"}})
        q = "Make the headline shimmer with flowing colors. No WebGL or CSS."
        ids = {r["catalog_id"] for r in rd.recommend(q,self.rows,decision="motion",platform="web")["references"]}
        self.assertFalse(ids & {cid for cid,e in self.index.items() if "css" in e["technologies_present"]})

    def test_entire_reviewed_webgl_cohort(self):
        for cid, e in self.index.items():
            tech = set(e["technologies_present"])
            if tech & {"webgl","webgl1","webgl2"}:
                with self.subTest(cid=cid):
                    self.assertTrue(self.conflicts(cid, "No WebGL."))
                    if "webgl2" in tech and not tech & {"webgl","webgl1"}:
                        self.assertFalse(self.conflicts(cid, "No WebGL1."))

    def test_guides_built_on_webgl_are_excluded_but_optional_mentions_are_not(self):
        paper = "mengto:knowledge:3d:3d-paper-material"  # body says Three.js; its demo constructs WebGLRenderer
        story = "mengto:knowledge:web-design:scroll-world-storytelling"  # Three.js is one of three renderers
        self.assertTrue(self.conflicts(paper, "No WebGL."))
        self.assertFalse(self.conflicts(paper, "No Canvas 2D."))
        self.assertNotIn(story, self.index)
        q = "How to build paper that looks real up close, washi and kraft fibre."
        ids = lambda text: [r["catalog_id"] for r in rd.recommend(text, self.rows, form="guide", platform="web")["references"]]
        self.assertIn(paper, ids(q))
        self.assertNotIn(paper, ids(q + " No WebGL."))

    def test_partial_evidence_is_not_absence_certification(self):
        row = lookup_id("mengto:knowledge:3d:3d-paper-material", self.rows)
        for query, expected in (("No CSS.", ["css"]), ("No Canvas 2D.", ["canvas2d"]),
                                ("No CSS or Canvas 2D.", ["canvas2d", "css"])):
            with self.subTest(query=query):
                context = rd.technology_review_context(row, rd.analyse_task(query), self.index)
                self.assertEqual(context["technology_unreviewed_for"], expected)
                self.assertEqual(context["technology_evidence"]["observed_present"], ["javascript", "webgl"])
                self.assertEqual(context["technology_evidence"]["verified_path_exclusions"], [])
        stale = {**row, "source_ref": "0"*40}
        context = rd.technology_review_context(stale, rd.analyse_task("No CSS."), self.index)
        self.assertEqual(context, {"technology_unreviewed_for": ["css"]})
        # Isolate an actual eligible catalog row; no unrelated ranking assumption.
        metal = lookup_id(METAL, self.rows)
        refs = rd.recommend("Liquid metal material. No WebGL1.", [metal],
                            form="example", platform="web")["references"]
        self.assertEqual(len(refs), 1)
        self.assertEqual(refs[0]["technology_unreviewed_for"], ["webgl1"])
        self.assertIn("webgl2", refs[0]["technology_evidence"]["observed_present"])

    def test_verified_path_does_not_inherit_parent_review(self):
        query = "Give the headline a flowing gradient with no JavaScript or WebGL. Keep the current typeface."
        refs = rd.recommend(query, self.rows, decision="motion", platform="web")["references"]
        native = next(r for r in refs if r["catalog_id"] == AURORA)
        self.assertNotIn("technology_unreviewed_for", native)
        self.assertEqual(native["technology_evidence"]["observed_present"], [])
        self.assertEqual(native["technology_evidence"]["verified_path_exclusions"], ["javascript", "webgl"])
        self.assertEqual(native["source_path_or_key"], "catalog/examples/aurora-native.html")

    def test_script_free_alternative(self):
        for exclusion in ("JavaScript","JS","JavaScript or WebGL"):
            q = "Give the headline a flowing gradient with no "+exclusion+". Keep the current typeface."
            refs = rd.recommend(q,self.rows,decision="motion",platform="web")["references"]
            native = next(r for r in refs if r["catalog_id"] == AURORA)
            self.assertEqual(native["source_path_or_key"],"catalog/examples/aurora-native.html")
            self.assertEqual(native["implementation_path"]["required_technologies"],["HTML","CSS"])
            self.assertIn("javascript",native["implementation_path"]["excluded_technologies"])
        refs = rd.recommend("AURORA kinetic typography. No JavaScript or CSS.",self.rows,decision="motion",platform="web")["references"]
        self.assertNotIn(AURORA,[r["catalog_id"] for r in refs])

if __name__ == "__main__":
    unittest.main()
