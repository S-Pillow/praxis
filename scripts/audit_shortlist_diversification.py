#!/usr/bin/env python3
"""Read-only full-shortlist diversification trial; no runtime changes."""
import argparse
import json
import subprocess
from pathlib import Path

from audit_complementary_selection import capture, load
from search_catalog import ROOT, load_catalog, rank_entries
import recommend_design as runtime


def experiment(query, rows, decision, platform=None, limit=3):
    result = runtime.recommend(query, rows, decision=decision, platform=platform, limit=limit)
    selected = [r["catalog_id"] for r in result["references"]]
    out = {"selected": selected, "trial": list(selected), "scope": result["selection_scope"],
           "signals": result["task_signals"], "reason": "not a full eligible compound shortlist"}
    if len(selected) != 3 or limit != 3 or result["selection_scope"] != "decision_focused":
        return out
    _, _, data = capture(query, rows, decision, platform)
    if not data:
        return out
    signals = runtime.analyse_task(query)
    words = data["query"].split()
    clauses = runtime.complementary_clauses(query, decision, signals, words, limit)
    if not clauses:
        return out
    ranked = data["ranked"]
    if not ranked:
        return out
    fields = data["fields"]
    scores = {r["catalog_id"]: s for s,r in ranked}
    if not set(selected) <= scores.keys():
        raise AssertionError("Selected reference not present in eligible pool")
    # Clause coverage is local lexical evidence, not semantic design judgment.
    coverage = {}
    clause_diagnostics = []
    for i,q in enumerate(clauses):
        local = rank_entries(" ".join(q), data["pool"], limit=len(data["pool"]), fields=fields)
        best = local[0][0] if local else 0
        qualifies = []
        for s,r in local:
            matched = set(q) & set(fields(r))
            if s >= 0.5 * best and len(matched) >= 2 and len(matched) >= 0.5 * len(q):
                cid = r["catalog_id"]
                coverage.setdefault(cid,set()).add(i)
                qualifies.append(cid)
        clause_diagnostics.append({"terms":q,"best_score":best,"qualified":qualifies[:12],
                                   "qualified_count":len(qualifies)})
    def covered(ids):
        return set().union(*(coverage.get(x,set()) for x in ids))
    baseline = covered(selected)
    out.update(reason="no safe coverage-improving swap", clauses=clause_diagnostics,
               covered_before=sorted(baseline), covered_after=sorted(baseline),
               selected_scores={x:scores[x] for x in selected}, options=[])
    candidates = []
    # Preserve the strongest original reference; allow a single replacement.
    # Require full-query score at least half the best and 80% of the displaced
    # item's score. A new clause must be added with no loss of prior clauses.
    for s,r in ranked:
        if s < 0.5 * ranked[0][0]:
            break
        cid = r["catalog_id"]
        if cid in selected or not (coverage.get(cid,set()) - baseline):
            continue
        for position in (1,2):
            removed = selected[position]
            if s < 0.8 * scores[removed]:
                continue
            proposed = list(selected)
            proposed[position] = cid
            after = covered(proposed)
            gain = after - baseline
            lost = baseline - after
            option = {"added":cid,"removed":removed,"score":s,"removed_score":scores[removed],
                      "gained_clauses":sorted(gain),"lost_clauses":sorted(lost)}
            out["options"].append(option)
            if gain and not lost:
                candidates.append((len(gain),s-scores[removed],s,-position,cid,proposed,after,option))
    if candidates:
        # Deterministic: prefer more new clause coverage, less relevance loss,
        # higher score, then earlier position and stable catalog ID.
        chosen = sorted(candidates,key=lambda x:(-x[0],-x[1],-x[2],-x[3],x[4]))[0]
        out.update(trial=chosen[5],covered_after=sorted(chosen[6]),reason="coverage-improving swap",
                   replacement=chosen[7])
    return out


def groups(ids, spec):
    return {k:sorted(set(ids)&set(v)) for k,v in spec.items()}


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    rows=load_catalog()
    index={r["catalog_id"] for r in rows}
    old=load("docs/V17-CREATIVE-COVERAGE-PROBES.json")
    new=load("docs/V17-DIVERSIFICATION-PROBES.json")
    originals=load("research/v17-design-vocabulary/coverage-probes-v1.json")
    refinement=load("docs/V17-CREATIVE-VOCABULARY-REFINEMENT.json")
    mixed=[]
    for case in old["mixed_cases"]:
        for decision in case["decisions"]:
            mixed.append(("existing",case["id"],case["query"],decision,case["platform"],case["relevance_groups"]))
    for case in new["cases"]:
        mixed.append(("new",case["id"],case["query"],case["decision"],case["platform"],case["groups"]))
    details=[]
    for label,cid,query,decision,platform,targets in mixed:
        if any(not set(v)<=index for v in targets.values()):
            raise ValueError("Missing target "+cid)
        r=experiment(query,rows,decision,platform)
        details.append({"set":label,"case":cid,"query":query,"decision":decision,
                        **r,"groups_before":groups(r["selected"],targets),"groups_after":groups(r["trial"],targets)})
    singles=[]
    for label,cases in (("historical",originals["cases"]),("creative",old["cases"])):
        for case in cases:
            for form in ("technical","plain"):
                singles.append((label,case["id"],case[form],case["decision"],case["target"]))
    for case in refinement["holdout"]:
        for q in case["queries"]:
            singles.append(("alternate",case["target"],q,case["decision"],case["target"]))
    single_details=[]
    for label,cid,q,decision,target in singles:
        r=experiment(q,rows,decision)
        single_details.append({"set":label,"case":cid,"query":q,"target":target,**r})
    counts={}
    for label in ("historical","creative","alternate"):
        a=[r for r in single_details if r["set"]==label]
        counts[label]={"total":len(a),"before_hits":sum(r["target"] in r["selected"] for r in a),
                       "trial_hits":sum(r["target"] in r["trial"] for r in a),
                       "changed":sum(r["selected"]!=r["trial"] for r in a),
                       "lost_targets":[r["case"] for r in a if r["target"] in r["selected"] and r["target"] not in r["trial"]]}
    summary={"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "catalog_count":len(rows),"single_counts":counts,
             "mixed":[{k:r[k] for k in ("set","case","decision","selected","trial","reason","groups_before","groups_after")} |
                      {"replacement":r.get("replacement"),"covered_before":r.get("covered_before"),"covered_after":r.get("covered_after")}
                      for r in details]}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"mixed_details":details,"single_details":single_details,
                   "limits":["Read-only trial; no runtime change.","Clause coverage and score thresholds are lexical heuristics.",
                             "New scenarios are author-generated, not independent or blinded.","Group matches do not certify design quality."]},f,indent=2)
        f.write("\n")
    print("DIVERSIFICATION_SUMMARY="+json.dumps(summary,separators=(",",":")))


if __name__=="__main__":
    main()
