"""v8.12 projection integrity and static rule/guidance compatibility.

These tests check source and delivered contract; they do not simulate an
executing agent or grant authority from a successful transport.
"""
import copy
import json
from pathlib import Path
import tempfile
import unittest

from scripts import audit_framework_projection as audit
from scripts import framework_delivery as d

ROOT=Path(__file__).resolve().parents[1]
FRAMEWORK=ROOT/"framework"


class AdoptionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw=(FRAMEWORK/"references/canonical.md").read_bytes()
        cls.lines=cls.raw.decode("utf-8").splitlines()
        cls.index=json.loads((FRAMEWORK/"references/manifest.json").read_bytes())
        cls.dist=json.loads((FRAMEWORK/"projection-manifest.json").read_bytes())

    def test_exact_source_and_all_addressable_ranges(self):
        result=audit.audit(FRAMEWORK)
        self.assertEqual(result["framework_version"],"8.12")
        self.assertEqual(result["source_sha256"],"ab0254a51dac238adc9c0fb567e21828afd0be8e20f0b76d1af334b9ae4567bf")
        self.assertEqual(result["projection_sha256"],"ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56")
        self.assertEqual(result["index_sha256"],"cadb99f8ad1e5ee0726696d89bf4c8f9096e697a0d81b193877b467a8072cbe9")
        self.assertEqual(result["distribution_manifest_sha256"],"7635696e0dadd3379e513dbbd0f8fd8366c628bac89f044d87b28bfccfb6466f")
        self.assertEqual((result["partitions"],result["views"],result["line_count"]),(22,109,1455))
        self.assertFalse(result["docx_verified_here"])
        self.assertFalse(result["semantic_or_agent_qualification"])
        with tempfile.TemporaryDirectory() as temp:
            wrong=Path(temp)/"source.docx"
            wrong.write_bytes(b"not the approved source")
            with self.assertRaisesRegex(ValueError,"DOCX hash mismatch"):
                audit.audit(FRAMEWORK,docx=wrong)

    def test_changed_range_and_unknown_navigation_rejected(self):
        for mutation in ("range","label","navigation","gap"):
            i=copy.deepcopy(self.index)
            if mutation=="range":
                i["views"]["s5.3-discretion"]["last_line"]-=1
            elif mutation=="label":
                i["views"]["s2/row/Invented rule"]=i["views"].pop("s2/row/Discovery before design")
            elif mutation=="navigation":
                i["entry_navigation_links"]["step2"].append("unknown")
            else:
                i["partitions"]["maintenance"]["first_line"]+=1
            with self.subTest(mutation=mutation),self.assertRaises(ValueError):
                audit.verify_index(self.raw,i,self.dist)

    def test_discretion_and_boundary_rules_are_both_available(self):
        def contains(n,fragment):
            self.assertIn(fragment,self.lines[n-1])
        contains(93,"explicitly authorized delegate")
        contains(287,"Existing usage alone does not make it binding")
        contains(289,"Delegated implementation choices that do not depend on an unresolved prerequisite")
        contains(291,"A delegated implementation choice within the confirmed boundaries does not by itself make preflight NOT READY")
        contains(291,"Preflight is NOT READY while a governing platform")
        contains(482,"delta may span related components, files, or steps")
        contains(484,"demonstrably equivalent low-risk method")
        contains(498,"Form escalation never grants authority, permits an ineligible batch")
        contains(526,"Managed treatment does not create a third authorization shape")
        contains(432,"mixed-source evidence with a material attribution")
        contains(805,"same rejected grammar or material failure mechanism recurs")
        contains(805,"A rejection count alone does not terminate genuinely distinct")
        contains(1146,"Do not prescribe delegated methods unless an applicable material constraint requires it")
        contains(1353,"implementation discretion")
        contains(1359,"implementation discretion")
        contains(1361,"Do not issue an invalid unit")
        contains(23,"before classifying, making or delegating a material implementation selection")
        # Ensure the active helper's actual prerequisite plan carries these
        # exact rows before treatment/implementation decisions.
        p=d.make_plan(d.Projection.load(FRAMEWORK/"references"),"prerequisites",
                      baseline="12",chapter21="inactive")
        seen={n for a,b in p.ranges for n in range(a,b+1)}
        self.assertTrue(set(range(285,303)) <= seen)
        self.assertFalse(p.summary()["authority_or_read_receipt"])

    def test_operational_guidance_matches_changed_boundaries(self):
        def read(path):
            return (ROOT/path).read_text(encoding="utf-8")
        architecture=read("skills/architecture/SKILL.md")
        self.assertIn("explicitly authorized delegate",architecture)
        self.assertIn("ordinary in-boundary technical choice merely because it is significant",architecture)
        self.assertIn("Existing usage alone is not a binding pattern",architecture)
        builder=read("skills/praxis/references/builder-payload.md")
        self.assertIn("Section 9.4 eligible Compact batch",builder)
        self.assertIn("permitted methods or choices",builder)
        self.assertIn("conditions that stop or require a decision",builder)
        continuity=read("skills/praxis/references/continuity.md")
        self.assertIn("Managed cannot legalize an ineligible batch or missing authority",continuity)
        self.assertIn("One coherent objective, not a batch",continuity)
        self.assertIn("An ended, stopped or superseded unit does not restart",continuity)
        ui=read("skills/aipf-ui-ux/SKILL.md")
        self.assertIn("recurrence of the same rejected grammar or material failure mechanism triggers design reset",ui)
        self.assertIn("Rejection count alone does not stop genuinely distinct authorized exploration",ui)


if __name__=="__main__":
    unittest.main()
