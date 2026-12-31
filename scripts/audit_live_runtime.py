#!/usr/bin/env python3
"""Replay frozen requests with the full live runtime, without disabling word credit.

Historical isolation diagnostics stay intact. The exact ac5d6bc comparator is
usable only while all catalog and search dependencies match its snapshot.
"""
import argparse
import copy
import json
from pathlib import Path
import subprocess
from collections import Counter

from audit_resource_forms import baseline_module, load
from audit_mixed_intent import assess
from search_catalog import ROOT, load_catalog
import recommend_design as current

BASELINE = "ac5d6bc9cc391d8c8502487c8e430bbbfd208c3a"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def selection(payload):
    """Compare full results except the two intentionally changed disclosure fields."""
    value = copy.deepcopy(payload)
    for r in value["references"]:
        r.pop("technology_evidence", None)
        r.pop("technology_unreviewed_for", None)
    return value


def compact(p):
    return {"scope":p["selection_scope"],"ids":[r["catalog_id"] for r in p["references"]],
            "types":[r["entry_type"] for r in p["references"]],
            "signals":p["task_signals"],"references":p["references"]}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path,required=True)
    args=parser.parse_args()
    rows=load_catalog()
    comparable=(git("rev-parse",BASELINE+":catalog")==git("rev-parse","HEAD:catalog")
                and git("show",BASELINE+":scripts/search_catalog.py")==(ROOT/"scripts/search_catalog.py").read_bytes())
    old=baseline_module(BASELINE) if comparable else None
    # No weight or runtime policy is overridden. All cases use production defaults.
    if not current.WORD_FORM_WEIGHT:
        raise AssertionError("Live word-form matching is disabled")
    mixed=[]
    checks=Counter()
    issues=[]
    parity_changes=[]
    for case in load("docs/V17-MIXED-INTENT-PROBES.json")["cases"]:
        now=assess(case,current,rows,current=True)
        before=assess(case,old,rows,current=True) if old else None
        checks.update(str(v).lower() for v in now["checks"].values())
        issues.extend({"case":case["id"],"issue":x} for x in now["invariant_issues"])
        if before is not None and selection(now)!=selection(before):
            parity_changes.append("mixed:"+case["id"])
        mixed.append({"id":case["id"],"before":before,"after":now})
    focuses=[]
    for case in load("docs/V17-CREATIVE-COVERAGE-PROBES.json")["mixed_cases"]:
        for decision in case["decisions"]:
            kw=dict(decision=decision,platform=case["platform"])
            now=current.recommend(case["query"],rows,**kw)
            before=old.recommend(case["query"],rows,**kw) if old else None
            if before is not None and selection(now)!=selection(before):
                parity_changes.append("focus:"+case["id"]+":"+decision)
            ids={r["catalog_id"] for r in now["references"]}
            groups={k:sorted(ids & set(v)) for k,v in case["relevance_groups"].items()}
            focuses.append({"id":case["id"],"decision":decision,"groups":groups,
                            "before":compact(before) if before else None,"after":compact(now)})
    repairs=[]
    for case in load("docs/V17-ACCESSIBILITY-PRESERVATION-PROBES.json")["cases"]:
        kw=dict(decision=case["decision"],platform="web")
        now=current.recommend(case["query"],rows,**kw)
        before=old.recommend(case["query"],rows,**kw) if old else None
        ordinary=current.recommend(case["query"],rows,platform="web")
        if before is not None and selection(now)!=selection(before):
            parity_changes.append("repair:"+case["id"])
        if old and ordinary!=old.recommend(case["query"],rows,platform="web"):
            parity_changes.append("ordinary:"+case["id"])
        focused=now["selection_scope"]=="focused_accessibility_correction"
        ok=focused==case["focused"] and (not focused or
             (bool(now["references"]) and all(r["entry_type"]=="guideline" for r in now["references"])))
        repairs.append({"id":case["id"],"pass":ok,"before":compact(before) if before else None,
                        "after":compact(now),"ordinary":compact(ordinary)})
    form_controls=[]
    task="Correct keyboard focus without changing the typography."
    for form in ("guide","example","template","art-direction","criteria"):
        one=current.recommend(task,rows,form=form,platform="web")
        both=current.recommend(task,rows,form=form,decision="verification",platform="web")
        ok=(one["selection_scope"]==both["selection_scope"] and one["resource_form"]==both["resource_form"])
        if form=="criteria":
            ok=ok and one["resource_form"]["applied"] and all(
                r.get("resource_form",{}).get("form")=="criteria" for r in one["references"])
        else:
            ok=ok and not one["resource_form"]["applied"] and bool(one["references"]) and all(
                r["entry_type"]=="guideline" for r in one["references"])
        form_controls.append({"form":form,"pass":ok,"form_only":one,"decision_and_form":both})
    summary={"commit":git("rev-parse","HEAD").decode().strip(),"baseline":BASELINE,
             "exact_dependency_comparator":comparable,"word_form_weight":current.WORD_FORM_WEIGHT,
             "catalog_count":len(rows),"mixed_count":len(mixed),
             "mixed_group_hits":sum(sum(bool(v) for v in x["after"]["groups"].values()) for x in mixed),
             "mixed_group_total":sum(len(x["after"]["groups"]) for x in mixed),
             "mixed_controls":dict(checks),"invariant_issues":issues,
             "focus_count":len(focuses),"focus_groups":[{"id":x["id"],"decision":x["decision"],
                    "groups":x["groups"],"ids":x["after"]["ids"]} for x in focuses],
             "repair_pass":sum(x["pass"] for x in repairs),"repair_total":len(repairs),
             "form_only_pass":sum(x["pass"] for x in form_controls),"form_only_total":len(form_controls),
             "unexpected_selection_changes":parity_changes if comparable else None}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"mixed":mixed,"focuses":focuses,"repairs":repairs,
                   "form_controls":form_controls,
                   "limits":["Illustrative groups are not quality judgments.",
                             "Exact selection parity is evaluated only with unchanged catalog/search dependencies.",
                             "Prior editorial composition loss is reported, not silently reset as an acceptance target."]},f,indent=2)
        f.write("\n")
    print("LIVE_RUNTIME_SUMMARY="+json.dumps(summary,separators=(",",":")))
    if issues or checks.get("false",0) or not all(x["pass"] for x in repairs+form_controls) or parity_changes:
        raise AssertionError("Live runtime regression or unexpected selection change")

if __name__=="__main__":
    main()
