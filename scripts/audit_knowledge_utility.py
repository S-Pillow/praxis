#!/usr/bin/env python3
"""Research-only role profiles and replay of previously rejected shortlist swaps."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path
import subprocess
from search_catalog import ROOT, load_catalog
from recommend_design import recommend

def load(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8"))

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    profiles=load("docs/V17-KNOWLEDGE-UTILITY-PROFILES.json")
    spec=load("docs/V17-KNOWLEDGE-UTILITY-PROBES.json")
    rows=load_catalog()
    index={r["catalog_id"]:r for r in rows}
    reviewed=profiles["roles"]
    for cid,p in reviewed.items():
        row=index[cid]
        if (row["source_repo"],row["source_ref"],row["source_path_or_key"])!=(p["source_repo"],p["source_ref"],p["source_path"]):
            raise ValueError("Stale role profile: "+cid)
        if row["source_repo"]=="S-Pillow/praxis":
            data=(ROOT/p["source_path"].split("#",1)[0]).read_bytes()
            if hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()!=p["reviewed_blob"]:
                raise ValueError("Role source identity mismatch: "+cid)
    path=profiles["scoped_path"]
    if hashlib.sha256((ROOT/path["source_path"]).read_bytes()).hexdigest()!=path["sha256"]:
        raise ValueError("Scoped path changed")
    def role(ref):
        cid=ref["catalog_id"]
        row=index[cid]
        if ref.get("implementation_path"):
            ip=ref["implementation_path"]
            if (cid,ip.get("path_id"),ref.get("source_ref"),ref.get("source_path_or_key"))==(path["catalog_id"],path["path_id"],path["source_ref"],path["source_path"]):
                return {"id":cid,"role":path["role"],"basis":"reviewed_path"}
            return {"id":cid,"role":"unknown_scoped_path","basis":"unknown"}
        if cid in reviewed:
            p=reviewed[cid]
            if (ref.get("source_ref"),ref.get("source_path_or_key"))==(p["source_ref"],p["source_path"]):
                return {"id":cid,"role":p["role"],"basis":"reviewed_source"}
        return {"id":cid,"role":profiles["declared_type_roles"].get(row["entry_type"],"unknown"),"basis":"declared_type"}
    def roles(ids):
        return [role(index[cid]) for cid in ids]
    observations=[]
    for case in spec["cases"]:
        result=recommend(case["query"],rows,decision=case["decision"],platform=case["platform"])
        refs=[role(r) for r in result["references"]]
        verified={r["role"] for r in refs if r["basis"] in ("reviewed_path","reviewed_source")}
        declared={r["role"] for r in refs}
        missing=sorted(set(case["reviewed_roles"])-verified | (set(case["declared_roles"])-declared))
        observations.append({"case":case,"scope":result["selection_scope"],"references":refs,
                             "missing_roles":missing,"controls_pass":"empty" not in case["controls"] or not refs,
                             "full_references":result["references"]})
    historical=load("docs/V17-SHORTLIST-DIVERSIFICATION-EVIDENCE.json")["summary"]
    swaps=[]
    for item in historical["mixed"]:
        if not item.get("replacement"):
            continue
        required=set(spec["prior_swap_expectations"].get(item["case"],[]))
        before=roles(item["selected"])
        after=roles(item["trial"])
        pre={r["role"] for r in before if r["basis"]=="reviewed_source"}
        post={r["role"] for r in after if r["basis"]=="reviewed_source"}
        lost=sorted(required & (pre-post))
        swaps.append({"case":item["case"],"decision":item["decision"],"before":before,"after":after,
                      "required_roles":sorted(required),"lost_required_roles":lost,
                      "trial_review":"reject_role_loss" if lost else "no_required_role_loss_detected",
                      "replacement":item["replacement"]})
    summary={"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "catalog_count":len(rows),"declared_types":dict(Counter(r["entry_type"] for r in rows)),
             "reviewed_profiles":len(reviewed),"reviewed_scoped_paths":1,
             "fresh_count":len(observations),"role_hits":sum(not r["missing_roles"] and r["controls_pass"] for r in observations),
             "fresh":[{k:r[k] for k in ("case","scope","references","missing_roles","controls_pass")} for r in observations],
             "historical_swaps":swaps,"historical_role_loss_count":sum(bool(r["lost_required_roles"]) for r in swaps)}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"observations":observations,"limits":["Role matches are not relevance judgments, source quality scores, implementation qualification or authorization.","Unknown roles are not assumed interchangeable.","No runtime change or automatic replacement.","Probe author is not an independent evaluator."]},f,indent=2)
        f.write("\n")
    print("KNOWLEDGE_UTILITY_SUMMARY="+json.dumps(summary,separators=(",",":")))
    if any(not r["controls_pass"] for r in observations):
        raise AssertionError("Nonvisual control returned visual references")

if __name__=="__main__":
    main()
