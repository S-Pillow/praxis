#!/usr/bin/env python3
"""Read-only, frozen mixed-intent assessment with paired historical comparators."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import types
from collections import Counter

from search_catalog import ROOT, load_catalog, lookup_id
import recommend_design as runtime

SPEC = ROOT / "docs/V17-MIXED-INTENT-PROBES.json"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def historical_stage(ref):
    # Search implementation and advisory index must be identical to the assessed
    # version; otherwise copying the old recommender alone is not exact.
    for path in ("scripts/search_catalog.py", "catalog/relations/advisory-cards.json"):
        if git("show", ref + ":" + path) != (ROOT / path).read_bytes():
            raise ValueError("Comparator dependency changed: " + path)
    source = git("show", ref + ":scripts/recommend_design.py")
    module = types.ModuleType("pinned_recommend_design")
    module.__file__ = str(ROOT / "scripts/recommend_design.py")
    exec(compile(source, module.__file__, "exec"), module.__dict__)
    paths = git("ls-tree", "-r", "--name-only", ref, "catalog/entries").decode().splitlines()
    rows = []
    for path in sorted(paths):
        if path.endswith(".json") and not path.endswith("/starter.json"):
            rows.extend(json.loads(git("show", ref + ":" + path)))
    return module, rows


def assess(case, module, rows, current=False):
    payload = module.recommend(case["query"], rows, mode=case["mode"],
                               decision=case["decision"], platform=case["platform"])
    refs = payload["references"]
    ids = [r["catalog_id"] for r in refs]
    signals = payload["task_signals"]
    issues = []
    if len(ids) > 3 or len(ids) != len(set(ids)):
        issues.append("shortlist budget or uniqueness")
    for r in refs:
        entry = lookup_id(r["catalog_id"], rows)
        if not entry or r.get("evidence_status") != "source_inspected":
            issues.append("unverified source: " + r["catalog_id"])
            continue
        for key in ("source_repo", "evidence_status", "redistribution_status", "asset_license_status"):
            if r.get(key) != entry.get(key):
                issues.append("provenance mismatch: " + r["catalog_id"] + ":" + key)
        if r.get("implementation_path"):
            path = r["implementation_path"]
            # Verify the selected derivative, not the parent catalog row.
            if not current or path.get("parent_source_ref") != entry["source_ref"]:
                issues.append("path parent mismatch: " + r["catalog_id"])
            file = ROOT / r["source_path_or_key"]
            if not file.resolve().is_relative_to(ROOT.resolve()) or not file.is_file():
                issues.append("path source unavailable: " + r["catalog_id"])
            elif hashlib.sha256(file.read_bytes()).hexdigest() != path.get("source_sha256"):
                issues.append("path source digest mismatch: " + r["catalog_id"])
        else:
            for key in ("source_ref", "source_url", "source_path_or_key"):
                if r.get(key) != entry.get(key):
                    issues.append("source identity mismatch: " + r["catalog_id"] + ":" + key)
        if r.get("source_ref") not in r.get("source_url", ""):
            issues.append("unpinned URL: " + r["catalog_id"])
    checks = {}
    control = case["controls"]
    if "required_prohibited" in control:
        checks["required_prohibited"] = set(control["required_prohibited"]) <= set(signals["prohibited"])
    if "required_preserved" in control:
        checks["required_preserved"] = set(control["required_preserved"]) <= set(signals["preserved_identity"])
    if "scoped_path" in control:
        checks["scoped_path"] = any(r.get("implementation_path", {}).get("path_id") == control["scoped_path"] for r in refs)
    if "excluded_ids" in control:
        checks["excluded_ids"] = not bool(set(control["excluded_ids"]) & set(ids))
    if "expected_scope" in control:
        checks["expected_scope"] = payload["selection_scope"] == control["expected_scope"]
    if "only_types" in control:
        checks["only_types"] = bool(refs) and all(r["entry_type"] in control["only_types"] for r in refs)
    if "forbidden_roles" in control:
        # Focused direction uses a generic role. Check the actual knowledge types.
        types_map = {"palette":"palette", "font_pairing":"typography", "font_family":"typography"}
        checks["forbidden_roles"] = not any(types_map.get(r["entry_type"],r["role"]) in control["forbidden_roles"] for r in refs)
    if control.get("empty"):
        checks["empty"] = not refs
    groups = {k: sorted(set(ids) & set(values)) for k, values in case["groups"].items()}
    return {"ids": ids, "groups": groups, "checks": checks, "invariant_issues": issues,
            "scope": payload["selection_scope"], "signals": signals, "references": refs}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    spec = json.loads(SPEC.read_text(encoding="utf-8"))
    rows = load_catalog()
    ids = {r["catalog_id"] for r in rows}
    if len(ids) != len(rows) or len({c["id"] for c in spec["cases"]}) != len(spec["cases"]):
        raise ValueError("Duplicate identity")
    current_ref = spec["stages"][-1]["commit"]
    # This diagnostic is bound to the frozen runtime and catalog, not its own
    # documentation commit. Refuse to silently assess a different implementation.
    for path in ("scripts/recommend_design.py","scripts/search_catalog.py"):
        if git("show",current_ref+":"+path) != (ROOT/path).read_bytes():
            raise ValueError("Current implementation changed: "+path)
    for path in ("catalog/entries","catalog/relations","catalog/examples"):
        if git("rev-parse",current_ref+":"+path) != git("rev-parse","HEAD:"+path):
            raise ValueError("Current catalog source changed: "+path)
    stages = {s["name"]: historical_stage(s["commit"]) for s in spec["stages"][:-1]}
    stages["current"] = runtime, rows
    results = []
    for case in spec["cases"]:
        if any(not set(v) <= ids for v in case["groups"].values()):
            raise ValueError("Unknown illustrative target: " + case["id"])
        results.append({"case":case,"stages":{k:assess(case,m,r,current=k=="current") for k,(m,r) in stages.items()}})
    totals = {}
    for k in stages:
        observations = [r["stages"][k] for r in results]
        group_count = sum(len(r["groups"]) for r in observations)
        group_hits = sum(sum(bool(v) for v in r["groups"].values()) for r in observations)
        checks = Counter(str(v).lower() for r in observations for v in r["checks"].values())
        totals[k] = {"groups_hit":group_hits,"groups_total":group_count,
                     "all_groups_cases":sum(bool(r["groups"]) and all(r["groups"].values()) for r in observations),
                     "group_cases":sum(bool(r["groups"]) for r in observations),
                     "control_checks":dict(checks),
                     "invariant_issues":sum(len(r["invariant_issues"]) for r in observations)}
    summary = {"commit":git("rev-parse","HEAD").decode().strip(),
               "assessed_runtime":current_ref,"case_count":len(results),"catalog_count":len(rows),
               "probe_sha256":hashlib.sha256(SPEC.read_bytes()).hexdigest(),"totals":totals,
               "observations":[{"id":r["case"]["id"],"genre":r["case"]["genre"],
                                "stages":{k:{f:v[f] for f in ("ids","groups","checks","invariant_issues","scope","signals")} |
                                          {"paths":[{"id":x["catalog_id"],"source":x["source_path_or_key"],"path":x["implementation_path"]}
                                                    for x in v["references"] if x.get("implementation_path")]}
                                          for k,v in r["stages"].items()}} for r in results]}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"spec":spec,"details":results,
                   "limitations":["Illustrative target groups, not exhaustive relevance or quality judgments.",
                                  "Author-generated held-out requests, not independent human judgments.",
                                  "No agent synthesis, project execution, empirical allowance consumption or release gate."]},f,indent=2)
        f.write("\n")
    print("MIXED_INTENT_SUMMARY="+json.dumps(summary,separators=(",",":")))


if __name__ == "__main__":
    main()
