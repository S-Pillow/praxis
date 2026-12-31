#!/usr/bin/env python3
"""Read-only replay of the frozen resource-form probes and a no-form parity check.

Parity executes the recommender from the declared baseline commit against the
same corpus. Target hits are illustrative; they are not relevance judgments.
"""
import argparse
import json
from pathlib import Path
import subprocess
import types
from collections import Counter

from search_catalog import ROOT, load_catalog
import recommend_design as current

FROZEN = {
    "docs/V17-MIXED-INTENT-PROBES.json": "cases",
    "docs/V17-KNOWLEDGE-UTILITY-PROBES.json": "cases",
    "docs/V17-ACCESSIBILITY-PRESERVATION-PROBES.json": "cases",
}


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def baseline_module(commit):
    source = subprocess.check_output(["git", "show", commit + ":scripts/recommend_design.py"], cwd=ROOT).decode("utf-8")
    module = types.ModuleType("baseline_recommender")
    module.__file__ = str(ROOT / "scripts/recommend_design.py")
    exec(compile(source, "baseline_recommender", "exec"), module.__dict__)
    return module


def check(case, result):
    refs = result["references"]
    expect = case.get("expect")
    problems = []
    if len(refs) > 3:
        problems.append("budget")
    if expect == "focused_guideline":
        if result["resource_form"]["applied"] or not refs or any(r["entry_type"] != "guideline" for r in refs):
            problems.append(expect)
        return problems
    if any(r["resource_form"]["form"] != case["form"] for r in refs):
        problems.append("wrong_form")
    if expect == "empty" and refs:
        problems.append("expected_empty")
    if expect is None and not refs:
        problems.append("unexpected_empty")
    if expect == "no_identity_replacement" and any(r["entry_type"] in current.IDENTITY_TYPES for r in refs):
        problems.append(expect)
    if expect == "no_webgl" and any("webgl" in json.dumps(r["description"]).lower() for r in refs):
        problems.append(expect)
    if case["targets"] and not set(case["targets"]) & {r["catalog_id"] for r in refs}:
        problems.append("target_missed")
    if case.get("required_path") and case["required_path"] not in {
            r.get("implementation_path", {}).get("path_id") for r in refs}:
        problems.append("required_path_missed")
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    spec = load("docs/V17-RESOURCE-FORM-PROBES.json")
    rows = load_catalog()
    observations = []
    for case in spec["cases"]:
        result = current.recommend(case["query"], rows, decision=case["decision"], platform=case["platform"], form=case["form"])
        plain = current.recommend(case["query"], rows, decision=case["decision"], platform=case["platform"])
        observations.append({"case": case, "problems": check(case, result), "scope": result["selection_scope"],
                             "references": [{k: r.get(k) for k in ("catalog_id", "entry_type", "relevance_score", "resource_form", "matched_terms")}
                                            for r in result["references"]],
                             "without_form": [r["catalog_id"] for r in plain["references"]]})
    parser = []
    for case in spec["parser_cases"]:
        signals = current.analyse_task(case["text"])
        words = current.query_terms(case["text"], signals)
        got = [" ".join(p) for p in signals["prohibited"]]
        parser.append({"case": case, "prohibited": got, "query_terms": words,
                       "pass": got == case["prohibited"] and not set(case["absent"]) & set(words)})
    old = baseline_module(spec["baseline"])
    changed, compared = [], 0
    transfer = []
    for path, key in FROZEN.items():
        for case in load(path)[key]:
            for decision in (None, case["decision"]):
                call = dict(decision=decision, platform=case.get("platform", "web"))
                a = old.recommend(case["query"], rows, **call)
                b = current.recommend(case["query"], rows, **call)
                compared += 1
                shortlist = lambda r: (r["selection_scope"], r["task_signals"], [x["catalog_id"] for x in r["references"]])
                if shortlist(a) != shortlist(b):
                    changed.append({"case": case["id"], "decision": decision,
                                    "before": [r["catalog_id"] for r in a["references"]],
                                    "after": [r["catalog_id"] for r in b["references"]],
                                    "signals_before": a["task_signals"]["prohibited"], "signals_after": b["task_signals"]["prohibited"]})
        if path == "docs/V17-MIXED-INTENT-PROBES.json":
            # Requests written earlier for another purpose, crossed with every form.
            for case in load(path)[key]:
                for form in current.RESOURCE_FORMS:
                    result = current.recommend(case["query"], rows, decision=case["decision"], platform=case.get("platform", "web"), form=form)
                    transfer.append({"case": case["id"], "form": form, "scope": result["selection_scope"],
                                     "references": [(r["catalog_id"], r.get("matched_terms")) for r in result["references"]]})
    inventory = Counter(str((current.resource_form(r) or ("none",))[0]) for r in rows if r.get("evidence_status") == "source_inspected")
    summary = {"commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
               "baseline": spec["baseline"], "catalog_count": len(rows), "source_inspected_by_form": dict(inventory),
               "cases": len(observations), "cases_clean": sum(not o["problems"] for o in observations),
               "case_problems": {o["case"]["id"]: o["problems"] for o in observations if o["problems"]},
               "targeted": sum(bool(o["case"]["targets"]) for o in observations),
               "target_hits_with_form": sum(bool(o["case"]["targets"]) and "target_missed" not in o["problems"] for o in observations),
               "target_hits_without_form": sum(bool(set(o["case"]["targets"]) & set(o["without_form"])) for o in observations),
               "parser_cases": len(parser), "parser_pass": sum(p["pass"] for p in parser),
               "no_form_comparisons": compared, "no_form_changes": changed,
               "transfer_requests": len(transfer), "transfer_empty": dict(Counter(t["form"] for t in transfer if not t["references"]))}
    with args.out.open("x", encoding="utf-8") as f:
        json.dump({"summary": summary, "observations": observations, "parser": parser, "transfer": transfer,
                   "limits": ["Form matches are not relevance, quality, licensing or readiness judgments.",
                              "Probe author is also the implementer.", "No agent session was run."]}, f, indent=2)
        f.write("\n")
    print("RESOURCE_FORM_SUMMARY=" + json.dumps(summary, separators=(",", ":")))


if __name__ == "__main__":
    main()
