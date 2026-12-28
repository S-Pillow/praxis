#!/usr/bin/env python3
"""Evaluate weak-match omission, without ranking or filling replacement slots."""
import argparse
import copy
import json
from pathlib import Path
import subprocess

from audit_resource_forms import load
from audit_word_forms import known_targets, toggle_number
from search_catalog import ROOT, load_catalog
import recommend_design as rd

SPEC="docs/V17-WEAK-MATCH-PROBES.json"

def compare(query,rows,decision,policy,platform=None,mode="build",form=None):
    baseline=rd.recommend(query,rows,decision=decision,platform=platform,mode=mode,form=form)
    signals=rd.analyse_task(query)
    families=lambda words: {rd.word_form(w) for w in words}
    words=families(baseline.get("request_terms",[]))
    enabled=(baseline["selection_scope"]=="decision_focused" and decision in policy["decisions"]
             and mode=="build" and form is None and not signals["prohibited"] and not signals["preserved"]
             and len(words)>=policy["minimum_request_families"])
    trial=copy.deepcopy(baseline)
    omitted=[]
    if enabled:
        kept=[]
        for item in baseline["references"]:
            matched=item.get("matched_terms")
            if matched and len(families(matched))<=policy["maximum_match_families"]:
                omitted.append({"id":item["catalog_id"],"matched":matched,"score":item["relevance_score"],
                                "description":item["description"],"role":item.get("practical_role")})
            else:
                kept.append(item)
        trial["references"]=kept
    ids=lambda p:[r["catalog_id"] for r in p["references"]]
    # Pure omission: preserve original order, all remaining fields, scores,
    # provenance, reference budget and explicit constraints.
    if [x for x in baseline["references"] if x["catalog_id"] in ids(trial)]!=trial["references"]:
        raise AssertionError("Omission changed retained evidence")
    return {"before":ids(baseline),"trial":ids(trial),"omitted":omitted,"eligible":enabled,
            "request_terms":baseline.get("request_terms",[]),"scope":baseline["selection_scope"],
            "references":baseline["references"],"trial_references":trial["references"]}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    spec=load(SPEC)
    rows=load_catalog()
    policy=spec["policy"]
    if rd.WORD_FORM_WEIGHT!=0.5:
        raise ValueError("Live word matching required")
    singles=[]
    for label,q,d,target in known_targets():
        for variant,text in (("original",q),("mechanical",toggle_number(rd,q))):
            singles.append({"set":label,"variant":variant,"query":text,"decision":d,"target":target,
                            **compare(text,rows,d,policy)})
    mixed=[]
    for c in load("docs/V17-MIXED-INTENT-PROBES.json")["cases"]:
        mixed.append({"id":c["id"],"decision":c["decision"],"groups":c["groups"],
                      **compare(c["query"],rows,c["decision"],policy,c["platform"],c["mode"])})
    focuses=[]
    for c in load("docs/V17-CREATIVE-COVERAGE-PROBES.json")["mixed_cases"]:
        for d in c["decisions"]:
            focuses.append({"id":c["id"],"decision":d,"groups":c["relevance_groups"],
                            **compare(c["query"],rows,d,policy,c["platform"])})
    fresh=[]
    for c in load("docs/V17-PRACTICAL-RELEVANCE-PROBES.json")["cases"]+spec["cases"]:
        fresh.append({"case":c,**compare(c["query"],rows,c["decision"],policy,"web",form=c.get("form"))})
    counts={}
    for variant in ("original","mechanical"):
        g=[x for x in singles if x["variant"]==variant]
        counts[variant]={"total":len(g),"before":sum(x["target"] in x["before"] for x in g),
                         "trial":sum(x["target"] in x["trial"] for x in g),
                         "lost":[{"query":x["query"],"target":x["target"],"omitted":x["omitted"]}
                                 for x in g if x["target"] in x["before"] and x["target"] not in x["trial"]],
                         "changed":sum(x["before"]!=x["trial"] for x in g)}
    def delta(data):
        def groups(key):
            return {(x["id"],x["decision"],g) for x in data for g,targets in x["groups"].items()
                    if set(targets)&set(x[key])}
        a,b=groups("before"),groups("trial")
        return {"before":len(a),"trial":len(b),"lost":sorted(a-b)}
    summary={"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "baseline":spec["baseline"],"catalog_count":len(rows),"word_form_weight":rd.WORD_FORM_WEIGHT,
             "single_counts":counts,"mixed":delta(mixed),"focuses":delta(focuses),
             "fresh":[{"id":x["case"]["id"],"before":x["before"],"trial":x["trial"],
                       "eligible":x["eligible"],"omitted":x["omitted"]} for x in fresh],
             "observations":len(singles)+len(mixed)+len(focuses)+len(fresh),
             "emptied":sum(bool(x["before"]) and not x["trial"] for x in singles+mixed+focuses+fresh)}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"singles":singles,"mixed":mixed,"focuses":focuses,"fresh":fresh,
                   "limitations":["Read-only trial; no automatic rejection or approval.",
                                  "One matched family is not necessarily incidental; inspect actual losses.",
                                  "Unknown practical roles and semantic usefulness are not inferred."]},f,indent=2)
        f.write("\n")
    print("WEAK_MATCH_SUMMARY="+json.dumps(summary,separators=(",",":")))

if __name__=="__main__":
    main()
