#!/usr/bin/env python3
"""Replay frozen mixed-intent queries against the technology candidate.

The historical observation comes from preserved evidence, not a historical
module reading today's sidecars. Keep the original probe file unchanged.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

from audit_mixed_intent import assess
from search_catalog import ROOT,load_catalog,lookup_id
import recommend_design as rd

def load(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8"))

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    spec_path="docs/V17-MIXED-INTENT-PROBES.json"
    spec=load(spec_path)
    before=load("docs/V17-MIXED-INTENT-EVIDENCE.json")["summary"]
    if hashlib.sha256((ROOT/spec_path).read_bytes()).hexdigest()!=before["probe_sha256"]:
        raise ValueError("Frozen probe changed")
    old={r["id"]:r["stages"]["current"] for r in before["observations"]}
    rows=load_catalog()
    links=rd.load_technology_requirements()
    observations=[]
    for case in spec["cases"]:
        now=assess(case,rd,rows,current=True)
        # Exclusions are checked on the live runtime. The unchanged-baseline
        # comparison isolates later word-form credit, measured separately.
        live_weight,rd.WORD_FORM_WEIGHT=rd.WORD_FORM_WEIGHT,0
        isolated=assess(case,rd,rows,current=True)["ids"]
        rd.WORD_FORM_WEIGHT=live_weight
        observations.append({"id":case["id"],"query":case["query"],"before":old[case["id"]],"after":now,"isolated_ids":isolated})
    by_id={r["id"]:r for r in observations}
    aurora="praxis:examples:aurora-kinetic-typography"
    metal="open-design:examples:webgl-liquid-metal"
    irid="open-design:examples:webgl-liquid-iridescence"
    undertow="praxis:examples:undertow-current-field"
    def ids(cid):
        return set(by_id[cid]["after"]["ids"])
    def paths(cid):
        return [r for r in by_id[cid]["after"]["references"] if r.get("catalog_id")==aurora]
    checks={
        "known_webgl2_sources_excluded":not bool(ids("no-shader-metal") & {metal,irid}),
        "reviewed_webgl_cohort_excluded":not bool(ids("no-shader-metal") & {cid for cid,e in links.items() if set(e["technologies_present"]) & {"webgl","webgl1","webgl2"}}),
        "reviewed_css_cohort_excluded":not bool(ids("compound-exclusion") & {cid for cid,e in links.items() if "css" in e["technologies_present"]}),
        "known_css_source_excluded":undertow not in ids("compound-exclusion"),
        "no_js_native_path":len(paths("no-js-typography"))==1 and paths("no-js-typography")[0].get("implementation_path",{}).get("path_id")=="native-css",
        "no_js_native_source":len(paths("no-js-typography"))==1 and paths("no-js-typography")[0].get("source_path_or_key")=="catalog/examples/aurora-native.html",
        "original_native_path_retained":all(len(paths(c))==1 and paths(c)[0].get("implementation_path",{}).get("path_id")=="native-css" for c in ("css-only-shimmer","css-plus-webgl1-exclusion"))
    }
    # Additional precise controls over actual selected sources, rather than a
    # single excluded catalog ID. Reviewed evidence is partial, not exhaustive.
    known_conflicts=[]
    for r in observations:
        signals=rd.analyse_task(r["query"])
        for item in r["after"]["references"]:
            entry=lookup_id(item["catalog_id"],rows)
            if item.get("implementation_path"):
                entry={**entry,"description":item["description"],
                       "keywords":item["implementation_path"]["required_technologies"],
                       "source_ref":item["source_ref"],"source_path_or_key":item["source_path_or_key"]}
            if rd.technology_conflict(entry,signals,links):
                known_conflicts.append({"case":r["id"],"id":item["catalog_id"]})
    controls=[
        ("version_2_allowed_under_1",not rd.technology_overlap({"webgl1"},{"webgl2"})),
        ("version_1_allowed_under_2",not rd.technology_overlap({"webgl2"},{"webgl1"})),
        ("webgl_family_excludes_2",rd.technology_overlap({"webgl"},{"webgl2"})),
        ("webgl_family_excludes_1",rd.technology_overlap({"webgl"},{"webgl1"})),
        ("webgl_not_canvas_css",not rd.technology_overlap({"webgl"},{"canvas2d","css","javascript"}))
    ]
    checks.update(controls)
    summary={"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "assessed_before":before["assessed_runtime"],"catalog_count":len(rows),"reviewed_sources":len(links),
             "checks":checks,"known_conflicts":known_conflicts,
             "before_group_hits":sum(sum(bool(v) for v in r["before"]["groups"].values()) for r in observations),
             "after_group_hits":sum(sum(bool(v) for v in r["after"]["groups"].values()) for r in observations),
             "changed":[{"id":r["id"],"before":r["before"]["ids"],"after":r["after"]["ids"],
                         "groups":r["after"]["groups"],"checks":r["after"]["checks"],
                         "paths":[{"id":x["catalog_id"],"source":x["source_path_or_key"],"path":x["implementation_path"]}
                                  for x in r["after"]["references"] if x.get("implementation_path")]}
                        for r in observations if r["before"]["ids"]!=r["after"]["ids"] or r["id"]=="no-js-typography"],
             "invariant_issues":sum(len(r["after"]["invariant_issues"]) for r in observations),
             "intentional_accessibility_correction":by_id["accessible-console"]["after"]["scope"]=="focused_accessibility_correction" and bool(by_id["accessible-console"]["after"]["references"]) and all(x["entry_type"]=="guideline" for x in by_id["accessible-console"]["after"]["references"]),
             "unconstrained_changed":[r["id"] for r in observations if r["id"]!="accessible-console" and not r["before"]["signals"]["prohibited"] and r["before"]["ids"]!=r["isolated_ids"]]}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"observations":observations,
                   "limits":["Only reviewed requirements and explicit positive metadata are screened; unknown dependencies remain unknown.",
                             "No source execution or compatibility certification; one declared accessibility routing correction tested separately.",
                             "No independent human judgments or empirical agent sessions."]},f,indent=2)
        f.write("\n")
    print("TECHNOLOGY_CONSTRAINT_SUMMARY="+json.dumps(summary,separators=(",",":")))
    if not all(checks.values()) or known_conflicts or summary["invariant_issues"] or summary["unconstrained_changed"] or not summary["intentional_accessibility_correction"]:
        raise AssertionError("Technology candidate violated reviewed constraints or unchanged unconstrained baseline")

if __name__ == "__main__":
    main()
