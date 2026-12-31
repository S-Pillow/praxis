#!/usr/bin/env python3
"""Replay original mixed cases and fresh preservation repair controls."""
import argparse
import json
import subprocess
import types
from pathlib import Path

from audit_mixed_intent import assess
from search_catalog import ROOT,load_catalog
import recommend_design as rd

def load(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8"))

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    spec=load("docs/V17-ACCESSIBILITY-PRESERVATION-PROBES.json")
    parent=spec["baseline"]
    git=lambda *args:subprocess.check_output(["git",*args],cwd=ROOT)
    if git("rev-parse",parent+":catalog")!=git("rev-parse","HEAD:catalog"):
        raise ValueError("Catalog changed")
    if git("show",parent+":scripts/search_catalog.py")!=(ROOT/"scripts/search_catalog.py").read_bytes():
        raise ValueError("Search dependency changed")
    old=types.ModuleType("preservation_baseline")
    old.__file__=rd.__file__
    exec(compile(git("show",parent+":scripts/recommend_design.py"),old.__file__,"exec"),old.__dict__)
    rows=load_catalog()
    def query(case,module):
        return module.recommend(case["query"],rows,decision=case["decision"],platform="web")
    def compact(p):
        return {"scope":p["selection_scope"],"ids":[r["catalog_id"] for r in p["references"]],
                "types":[r["entry_type"] for r in p["references"]],"signals":p["task_signals"]}
    fresh=[]
    for case in spec["cases"]:
        before=query(case,old)
        after=query(case,rd)
        scope=after["selection_scope"]=="focused_accessibility_correction"
        ok=scope==case["focused"] and (not scope or (bool(after["references"]) and all(r["entry_type"]=="guideline" for r in after["references"])))
        fresh.append({"case":case,"before":compact(before),"after":compact(after),"pass":ok,
                      "ordinary_unchanged":old.recommend(case["query"],rows,platform="web")==rd.recommend(case["query"],rows,platform="web")})
    # This diagnostic isolates its own policy against an earlier snapshot. Later
    # word-form credit is measured separately by audit_word_forms.py.
    live_weight=rd.WORD_FORM_WEIGHT
    rd.WORD_FORM_WEIGHT=0
    frozen=[]
    for case in load("docs/V17-MIXED-INTENT-PROBES.json")["cases"]:
        before=assess(case,old,rows,current=True)
        after=assess(case,rd,rows,current=True)
        changed=before!=after
        frozen.append({"id":case["id"],"changed":changed,"before":before,"after":after})
    rd.WORD_FORM_WEIGHT=live_weight
    changed=[r["id"] for r in frozen if r["changed"]]
    target=next(r for r in frozen if r["id"]=="accessible-console")
    summary={"commit":git("rev-parse","HEAD").decode().strip(),"baseline":parent,
             "fresh_total":len(fresh),"fresh_pass":sum(x["pass"] for x in fresh),
             "ordinary_unchanged":sum(x["ordinary_unchanged"] for x in fresh),
             "frozen_total":len(frozen),"frozen_changed":changed,
             "target_checks":target["after"]["checks"],"target_before":target["before"]["ids"],
             "target_after":target["after"]["ids"],
             "fresh":[{k:r[k] for k in ("case","before","after","pass","ordinary_unchanged")} for r in fresh]}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"frozen":frozen,"fresh":fresh},f,indent=2)
        f.write("\n")
    print("ACCESSIBILITY_PRESERVATION_SUMMARY="+json.dumps(summary,separators=(",",":")))
    if (summary["fresh_pass"]!=summary["fresh_total"] or summary["ordinary_unchanged"]!=summary["fresh_total"]
            or changed!=["accessible-console"] or not all(target["after"]["checks"].values())):
        raise AssertionError("Preservation-aware focused repair regression")

if __name__=="__main__":
    main()
